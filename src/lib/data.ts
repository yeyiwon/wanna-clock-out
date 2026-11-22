// 데이터 접근 계층 + 비교 엔진.
// 수집(live/fetchers) → 보관(이 모듈의 메모리 캐시, 30분) → 표시(각 화면).
// 가상 데이터는 쓰지 않는다. 받지 못한 값은 비워 두고 '확인 불가'·'지연'으로 표시한다.
import "server-only";
import { addDays, addMonths, daysBetween, fmtShort, isBusinessDay, prevBusinessDay, todayKST } from "./calendar";
import { ECOS_SERIES, SourceError, fetchEcos, fetchFredDGS10 } from "./live/fetchers";
import { INDICATORS, SOURCES, findIndicator } from "./registry";
import type { Settings } from "./settings";
import type { Indicator, Issue, IssueState, Observation, Period, RunStatus, SourceId } from "./types";

const TTL_MS = 30 * 60 * 1000;
const HISTORY_DAYS = 80; // 전월 비교 + 30영업일 추세

export interface SeriesMeta {
  fetchedAt: string | null; // 마지막으로 성공한 수집 시각 (ISO, UTC)
  error: string | null; // 이번 수집 실패 사유 (원문)
  attemptedAt: string;
}

export interface SourceState {
  sourceId: SourceId;
  status: RunStatus;
  fetchedAt: string | null;
  attemptedAt: string | null;
  latestDate: string | null;
  message: string;
}

interface Dataset {
  series: Record<string, Observation[]>;
  meta: Record<string, SeriesMeta>;
  issues: Issue[];
  loadedAt: number;
  today: string;
}

let current: Dataset = { series: {}, meta: {}, issues: [], loadedAt: 0, today: todayKST() };
let inflight: Promise<void> | null = null;

async function collect(): Promise<void> {
  const today = todayKST();
  const start = addDays(today, -HISTORY_DAYS);
  const attemptedAt = new Date().toISOString();
  const jobs: [string, () => Promise<Observation[]>][] = [
    ...Object.keys(ECOS_SERIES).map((id) => [id, () => fetchEcos(id, start, today)] as [string, () => Promise<Observation[]>]),
    ["ust10", () => fetchFredDGS10(start)],
  ];
  const results = await Promise.allSettled(jobs.map(([, fn]) => fn()));
  const series = { ...current.series };
  const meta = { ...current.meta };
  results.forEach((r, i) => {
    const id = jobs[i][0];
    if (r.status === "fulfilled") {
      series[id] = r.value;
      meta[id] = { fetchedAt: attemptedAt, error: null, attemptedAt };
    } else {
      const e = r.reason;
      // 실패하면 직전 정상 수집분은 남겨 두되, 실패 사실과 수집 시각을 함께 보관한다
      meta[id] = { fetchedAt: current.meta[id]?.fetchedAt ?? null, error: e instanceof SourceError ? e.message : String(e), attemptedAt };
    }
  });
  current = { series, meta, issues: [], loadedAt: Date.now(), today };
}

/** 각 화면이 그리기 전에 호출. 캐시가 30분 이내면 그대로 쓴다 */
export async function ensureData(): Promise<void> {
  if (Date.now() - current.loadedAt < TTL_MS && current.today === todayKST()) return;
  if (!inflight) inflight = collect().finally(() => (inflight = null));
  await inflight;
}

export function refDate(): string {
  return current.today;
}

export function earliestDate(): string {
  return addDays(current.today, -(HISTORY_DAYS - 35));
}

export function resolveViewDate(param: string | undefined): string {
  const ref = refDate();
  if (!param || !/^\d{4}-\d{2}-\d{2}$/.test(param)) return ref;
  if (param > ref) return ref;
  if (param < earliestDate()) return earliestDate();
  return param;
}

// ── 수집 상태 ────────────────────────────────────────────────
export interface Availability {
  sourceId: SourceId;
  status: RunStatus;
  display: RunStatus;
  /** 화면에 표시하는 값의 기준일 */
  dataDate: string | null;
  /** 공표 시차를 감안해 이 날짜보다 오래되면 '지연' */
  expectedDate: string;
  stale: boolean;
  fetchedAt: string | null;
  message: string;
}

/** 한국 시장 데이터: 직전 영업일의 하루 전까지는 정상 공표 시차로 본다 */
function krExpected(view: string) {
  return prevBusinessDay(prevBusinessDay(view));
}
/** 미국 국채: 미국 평일 기준 3일 전까지는 정상 시차 (미국 공휴일은 반영하지 않음) */
function usExpected(view: string) {
  let d = view;
  let n = 0;
  while (n < 3) {
    d = addDays(d, -1);
    const w = new Date(d + "T00:00:00Z").getUTCDay();
    if (w !== 0 && w !== 6) n++;
  }
  return d;
}

export function seriesAvailability(id: string, sourceId: SourceId, view: string): Availability {
  const src = SOURCES[sourceId];
  const expectedDate = sourceId === "fred" ? usExpected(view) : krExpected(view);
  if (src.connection !== "live") {
    return { sourceId, status: "unavailable", display: "unavailable", dataDate: null, expectedDate, stale: false, fetchedAt: null, message: src.unavailableReason ?? "연결되지 않음" };
  }
  const m = current.meta[id];
  const obs = lastOnOrBefore(current.series[id] ?? [], view);
  if (!m || (!obs && m.error)) {
    return { sourceId, status: "unavailable", display: "unavailable", dataDate: null, expectedDate, stale: false, fetchedAt: null, message: m?.error ?? "아직 수집하지 않음" };
  }
  if (!obs) return { sourceId, status: "unavailable", display: "unavailable", dataDate: null, expectedDate, stale: false, fetchedAt: m.fetchedAt, message: "해당 날짜 이전 자료 없음" };
  const isToday = view === current.today;
  if (m.error) {
    // 직전 수집분을 보여주지만 최신이 아님을 표시
    return { sourceId, status: "failed", display: "failed", dataDate: obs.date, expectedDate, stale: true, fetchedAt: m.fetchedAt, message: m.error };
  }
  if (isToday && obs.date < expectedDate) {
    return { sourceId, status: "delayed", display: "delayed", dataDate: obs.date, expectedDate, stale: true, fetchedAt: m.fetchedAt, message: `최신 값이 ${fmtShort(obs.date)} 기준 — 공표 지연` };
  }
  return { sourceId, status: "ok", display: "ok", dataDate: obs.date, expectedDate, stale: false, fetchedAt: m.fetchedAt, message: `${fmtShort(obs.date)} 기준` };
}

/** 소스 단위 상태 (상단 바·운영 화면용) */
export function sourceState(sourceId: SourceId): SourceState {
  const src = SOURCES[sourceId];
  if (src.connection !== "live") {
    return { sourceId, status: "unavailable", fetchedAt: null, attemptedAt: null, latestDate: null, message: src.unavailableReason ?? "연결되지 않음" };
  }
  const ids = [...INDICATORS.filter((i) => i.sourceId === sourceId).map((i) => i.id)];
  const avs = ids.map((id) => seriesAvailability(id, sourceId, current.today));
  const order: RunStatus[] = ["unavailable", "failed", "delayed", "ok"];
  const worst = order.find((s) => avs.some((a) => a.status === s)) ?? "ok";
  const metas = ids.map((id) => current.meta[id]).filter(Boolean);
  const fetchedAt = metas.map((m) => m.fetchedAt).filter(Boolean).sort().at(-1) ?? null;
  const attemptedAt = metas.map((m) => m.attemptedAt).sort().at(-1) ?? null;
  const latestDate = avs.map((a) => a.dataDate).filter(Boolean).sort().at(-1) ?? null;
  const bad = avs.filter((a) => a.status !== "ok");
  const message = bad.length ? bad.map((a) => a.message).filter((v, i, arr) => arr.indexOf(v) === i).join(" / ") : `${ids.length}개 계열 정상`;
  return { sourceId, status: worst, fetchedAt, attemptedAt, latestDate, message };
}

// ── 지표 비교 ────────────────────────────────────────────────
export interface Comparison {
  indicator: Indicator;
  current: Observation | null;
  prior: Observation | null;
  delta: number | null;
  pct: number | null;
  ratio: number;
  avail: Availability;
  extreme: string | null;
  spark: number[];
}

export function lastOnOrBefore(series: Observation[], date: string): Observation | null {
  let lo = 0;
  let hi = series.length - 1;
  let ans: Observation | null = null;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (series[mid].date <= date) {
      ans = series[mid];
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return ans;
}

export function seriesOf(id: string): Observation[] {
  return current.series[id] ?? [];
}

const PERIOD_SCALE: Record<Period, number> = { D: 1, W: 2.2, M: 4.5 };

/**
 * 비교 기준일. 전일은 '직전 관측일'(실제 거래·고시일)을 쓴다 —
 * 시계열 자체가 휴장일을 건너뛰므로 휴장일 목록이 틀려도 비교는 틀리지 않는다.
 * 전주·전월은 달력 기준 7일·1개월 전 또는 그 이전의 가장 가까운 관측일.
 */
export function priorTarget(currentDate: string, period: Period): string {
  if (period === "W") return addDays(currentDate, -7);
  if (period === "M") return addMonths(currentDate, -1);
  return addDays(currentDate, -1);
}

export function priorDate(view: string, period: Period): string {
  if (period === "D") return prevBusinessDay(view);
  return priorTarget(view, period);
}

export function compare(ind: Indicator, view: string, period: Period): Comparison {
  const series = seriesOf(ind.id);
  const avail = seriesAvailability(ind.id, ind.sourceId, view);
  const cur = avail.dataDate ? lastOnOrBefore(series, avail.dataDate) : null;
  const prior = cur ? lastOnOrBefore(series, priorTarget(cur.date, period)) : null;
  const delta = cur && prior ? cur.value - prior.value : null;
  const pct = cur && prior && prior.value !== 0 ? (delta! / prior.value) * 100 : null;
  let ratio = 0;
  if (delta !== null) {
    const scale = PERIOD_SCALE[period];
    if (ind.thresholdPct && pct !== null) ratio = Math.abs(pct) / (ind.thresholdPct * scale);
    else if (ind.threshold) ratio = Math.abs(delta) / (ind.threshold * scale);
  }
  let extreme: string | null = null;
  let spark: number[] = [];
  if (cur) {
    const idx = series.indexOf(cur);
    spark = series.slice(Math.max(0, idx - 29), idx + 1).map((o) => o.value);
    if (delta !== null && delta !== 0 && idx > 5) {
      const up = delta > 0;
      let j = idx - 1;
      while (j >= 0 && (up ? series[j].value < cur.value : series[j].value > cur.value)) j--;
      if (j < 0) extreme = `${fmtShort(series[0].date)} 이후 ${up ? "최고" : "최저"}`;
      else {
        const span = daysBetween(series[j].date, cur.date);
        if (span >= 14) extreme = span >= 56 ? `${Math.round(span / 30)}개월 만의 ${up ? "최고" : "최저"}` : `${Math.round(span / 7)}주 만의 ${up ? "최고" : "최저"}`;
      }
    }
  }
  return { indicator: ind, current: cur, prior, delta, pct, ratio, avail, extreme, spark };
}

export function indicatorsFor(settings: Settings): Indicator[] {
  return INDICATORS.filter((i) => settings.fields[i.field]);
}

/** 관심 종목은 시세 소스(KRX) 연결 전이라 모두 확인 불가 */
export function unknownWatch(settings: Settings): string[] {
  return settings.fields.equity ? settings.watchlist : [];
}

// ── 이슈 (공시·제도) — 공식 출처 연결 전에는 비어 있다 ─────────
export function issueVisible(issue: Issue, view: string): boolean {
  return issue.firstSeen <= view;
}

export function issueState(issue: Issue, view: string, windowStart: string): IssueState {
  if (issue.closedAt && issue.closedAt <= view) return "closed";
  if (issue.firstSeen >= windowStart) return "new";
  return "ongoing";
}

export function allIssues(): Issue[] {
  return current.issues;
}

export function issuesFor(settings: Settings, view: string): Issue[] {
  return allIssues().filter((i) => issueVisible(i, view) && settings.fields[i.field]);
}

// ── 오늘의 브리핑 ───────────────────────────────────────────
export type LeadItem =
  | { kind: "indicator"; score: number; importance: 1 | 2 | 3; cmp: Comparison }
  | { kind: "issue"; score: number; importance: 1 | 2 | 3; issue: Issue; state: IssueState; latest: string };

export function importanceOfRatio(r: number): 0 | 1 | 2 | 3 {
  if (r >= 2) return 3;
  if (r >= 1.3) return 2;
  if (r >= 1) return 1;
  return 0;
}

export function buildLead(settings: Settings, view: string): { items: LeadItem[]; considered: number; since: string } {
  const since = prevBusinessDay(view);
  const items: LeadItem[] = [];
  for (const ind of indicatorsFor(settings)) {
    const cmp = compare(ind, view, "D");
    // 최신이 아닌 값(실패·지연)은 '오늘의 변화'로 올리지 않는다
    if (cmp.avail.stale || !cmp.current) continue;
    const imp = importanceOfRatio(cmp.ratio);
    if (imp === 0) continue;
    items.push({ kind: "indicator", score: imp + Math.min(cmp.ratio, 4) / 10 + (cmp.extreme ? 0.3 : 0), importance: imp, cmp });
  }
  for (const issue of issuesFor(settings, view)) {
    const latestUpdate = issue.updates.filter((u) => u.date <= view).at(-1);
    if (!latestUpdate || latestUpdate.date < since) continue;
    const state = issueState(issue, view, since);
    items.push({ kind: "issue", score: issue.importance + (state === "new" ? 0.5 : 0.2), importance: issue.importance, issue, state, latest: latestUpdate.note });
  }
  const filtered = items.filter((i) => i.importance >= settings.importanceMin).sort((a, b) => b.score - a.score);
  return { items: filtered.slice(0, settings.leadCount), considered: filtered.length, since };
}

export function isTradingDay(d: string) {
  return isBusinessDay(d);
}

export { findIndicator };
