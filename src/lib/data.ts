// 데이터 접근 계층 + 비교 엔진.
// 수집(live/fetchers) → 보관(이 모듈의 메모리 캐시, 30분) → 표시(각 화면).
// 가상 데이터는 쓰지 않는다. 받지 못한 값은 비워 두고 '확인 불가'·'지연'으로 표시한다.
import "server-only";
import { addDays, addMonths, daysBetween, fmtShort, isBusinessDay, prevBusinessDay, todayKST } from "./calendar";
import { ECOS_SERIES, SourceError, fetchEcos, fetchNaverDaily } from "./live/fetchers";
import { NEWS_FEEDS, fetchFeed, type FeedId, type NewsItem } from "./live/news";
import { liveSnapshot } from "./live/realtime";
import { INDICATORS, SOURCES, findIndicator } from "./registry";
import type { Indicator, Issue, Observation, Period, RunStatus, SourceId } from "./types";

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

export interface NewsState {
  items: NewsItem[];
  fetchedAt: string | null;
  attemptedAt: string;
  error: string | null;
}

interface Dataset {
  news: Partial<Record<FeedId, NewsState>>;
  series: Record<string, Observation[]>;
  meta: Record<string, SeriesMeta>;
  issues: Issue[];
  loadedAt: number;
  today: string;
}

let current: Dataset = { news: {}, series: {}, meta: {}, issues: [], loadedAt: 0, today: todayKST() };
let inflight: Promise<void> | null = null;

async function collect(): Promise<void> {
  const today = todayKST();
  const start = addDays(today, -HISTORY_DAYS);
  const attemptedAt = new Date().toISOString();
  const jobs: [string, () => Promise<Observation[]>][] = [
    ...Object.keys(ECOS_SERIES).map((id) => [id, () => fetchEcos(id, start, today)] as [string, () => Promise<Observation[]>]),
    ["ust10", () => fetchNaverDaily("bond", "US10YT=RR", start)],
    ["nasdaq", () => fetchNaverDaily("index", ".IXIC", start)],
    ["sp500", () => fetchNaverDaily("index", ".INX", start)],
  ];
  const feedIds = Object.keys(NEWS_FEEDS) as FeedId[];
  const [results, feeds, live] = await Promise.all([
    Promise.allSettled(jobs.map(([, fn]) => fn())),
    Promise.allSettled(feedIds.map((f) => fetchFeed(f))),
    liveSnapshot().catch(() => null),
  ]);
  const news = { ...current.news };
  feeds.forEach((r, i) => {
    const f = feedIds[i];
    if (r.status === "fulfilled") news[f] = { items: r.value, fetchedAt: attemptedAt, attemptedAt, error: null };
    // 실패하면 직전 수집분은 남기되 실패 사실을 함께 보관
    else news[f] = { items: current.news[f]?.items ?? [], fetchedAt: current.news[f]?.fetchedAt ?? null, attemptedAt, error: r.reason instanceof SourceError ? r.reason.message : String(r.reason) };
  });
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
  // 한국은행 일별 통계는 하루 이상 늦게 올라온다. 장이 끝난 지수는 그날 종가(네이버 금융)를
  // 일별 자료 끝에 붙여, '크게 움직인 것'·비교표·추세가 오늘 마감까지 반영되게 한다. 장중 값은 붙이지 않는다.
  for (const q of live?.quotes ?? []) {
    if (q.open || !["kospi", "kosdaq", "nasdaq", "sp500"].includes(q.id)) continue;
    const date = q.tradedAt.slice(0, 10);
    const obs = series[q.id];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !obs?.length || date <= obs[obs.length - 1].date || date > today) continue;
    series[q.id] = [...obs, { date, value: q.price, asOf: q.tradedAt }];
  }
  current = { news, series, meta, issues: [], loadedAt: Date.now(), today };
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
  const expectedDate = sourceId === "world" ? usExpected(view) : krExpected(view);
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

export function allIndicators(): Indicator[] {
  return INDICATORS;
}

/** 직전 관측일 대비 변동이 평소 기준치를 넘은 지표 (최신 값만, 큰 순서) */
export function topMoves(view: string, n = 3): Comparison[] {
  return INDICATORS.map((i) => compare(i, view, "D"))
    .filter((c) => c.current && !c.avail.stale && c.ratio >= 1)
    .sort((a, b) => b.ratio - a.ratio)
    .slice(0, n);
}

export function isTradingDay(d: string) {
  return isBusinessDay(d);
}

export { findIndicator };

export function importanceOfRatio(r: number): 0 | 1 | 2 | 3 {
  if (r >= 2) return 3;
  if (r >= 1.3) return 2;
  if (r >= 1) return 1;
  return 0;
}

export function newsOf(id: FeedId): NewsState | null {
  return current.news[id] ?? null;
}
