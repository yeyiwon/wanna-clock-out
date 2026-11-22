// 데이터 접근 계층 + 비교 엔진.
// 지금은 mockDataset() 만 사용한다. 실데이터 연결 시 같은 모양을 돌려주는
// 수집 저장소(예: 수집 결과 JSON/DB)로 dataset() 만 교체한다.
import { addDays, addMonths, daysBetween, fmtShort, isBusinessDay, onOrBeforeBusinessDay, prevBusinessDay } from "./calendar";
import { MOCK_REF_DATE, MOCK_START, mockDataset } from "./mock";
import { INDICATORS, SOURCES, STOCK_INDICATORS, findIndicator, stockName } from "./registry";
import type { Settings } from "./settings";
import type { Indicator, Issue, IssueState, Observation, Period, RunStatus, SourceId, SourceRun } from "./types";

export const DATA_MODE: "mock" | "live" = "mock";

function dataset() {
  return mockDataset();
}

export function refDate(): string {
  return MOCK_REF_DATE;
}

export function earliestDate(): string {
  return MOCK_START;
}

/** ?date= 파라미터를 검증해 볼 수 있는 날짜로 맞춘다 */
export function resolveViewDate(param: string | undefined): string {
  const ref = refDate();
  if (!param || !/^\d{4}-\d{2}-\d{2}$/.test(param)) return ref;
  if (param > ref) return ref;
  if (param < addDays(earliestDate(), 35)) return addDays(earliestDate(), 35);
  return param;
}

// ── 수집 상태 ────────────────────────────────────────────────
export interface Availability {
  sourceId: SourceId;
  run: SourceRun | null;
  status: RunStatus;
  /** 화면에 표시하는 데이터의 기준일 (실패·지연이면 직전 정상분) */
  dataDate: string;
  /** 정상이었다면 받았을 기준일 */
  expectedDate: string;
  stale: boolean;
  /** 화면 틱마크: 과거 실패라도 재수집으로 메워졌으면 정상으로 본다 */
  display: RunStatus;
}

export function runsFor(date: string): SourceRun[] {
  return dataset().runs.filter((r) => r.date === date);
}

export function allRuns(): SourceRun[] {
  return dataset().runs;
}

export function availability(sourceId: SourceId, view: string): Availability {
  const run = dataset().runs.find((r) => r.sourceId === sourceId && r.date === view) ?? null;
  const expectedDate = isBusinessDay(view) ? prevBusinessDay(view) : onOrBeforeBusinessDay(view);
  if (!run || run.status === "ok") {
    return { sourceId, run, status: run?.status ?? "ok", dataDate: expectedDate, expectedDate, stale: false, display: "ok" };
  }
  if (run.status === "holiday") {
    return { sourceId, run, status: "holiday", dataDate: onOrBeforeBusinessDay(view), expectedDate, stale: false, display: "holiday" };
  }
  // 과거 날짜의 일시 실패는 같은 날 재수집되었다고 가정 (메시지에 기록). 기준일 당일은 fallbackDate 사용
  const dataDate = run.fallbackDate ?? expectedDate;
  // fallbackDate 가 있으면 오늘 수집이 끝나지 않은 것 (기준일이 같아도 이후 접수분이 빠져 있을 수 있음).
  // 과거 날짜의 일시 실패는 재수집으로 메워졌다고 기록되어 fallbackDate 가 없다.
  const stale = run.fallbackDate !== undefined;
  return { sourceId, run, status: run.status, dataDate, expectedDate, stale, display: stale ? run.status : "ok" };
}

// ── 지표 비교 ────────────────────────────────────────────────
export interface Comparison {
  indicator: Indicator;
  current: Observation | null;
  prior: Observation | null;
  delta: number | null;
  pct: number | null;
  /** 중요도 판단용: 변동 / 기준치 */
  ratio: number;
  avail: Availability;
  extreme: string | null; // 'N일 만의 최고' 등
  spark: number[];
}

function lastOnOrBefore(series: Observation[], date: string): Observation | null {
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
  return dataset().series[id] ?? [];
}

const PERIOD_SCALE: Record<Period, number> = { D: 1, W: 2.2, M: 4.5 };

export function priorDate(current: string, period: Period): string {
  if (period === "D") return prevBusinessDay(current);
  if (period === "W") return addDays(current, -7);
  return addMonths(current, -1);
}

export function compare(ind: Indicator, view: string, period: Period): Comparison {
  const series = seriesOf(ind.id);
  const avail = availability(ind.sourceId, view);
  const current = lastOnOrBefore(series, avail.dataDate);
  const prior = current ? lastOnOrBefore(series, priorDate(current.date, period)) : null;
  const delta = current && prior ? current.value - prior.value : null;
  const pct = current && prior && prior.value !== 0 ? (delta! / prior.value) * 100 : null;
  let ratio = 0;
  if (delta !== null) {
    const scale = PERIOD_SCALE[period];
    if (ind.thresholdPct && pct !== null) ratio = Math.abs(pct) / (ind.thresholdPct * scale);
    else if (ind.threshold) ratio = Math.abs(delta) / (ind.threshold * scale);
  }
  let extreme: string | null = null;
  let spark: number[] = [];
  if (current) {
    const idx = series.indexOf(current);
    spark = series.slice(Math.max(0, idx - 29), idx + 1).map((o) => o.value);
    if (delta !== null && delta !== 0 && idx > 5) {
      const up = delta > 0;
      let j = idx - 1;
      while (j >= 0 && (up ? series[j].value < current.value : series[j].value > current.value)) j--;
      const span = j < 0 ? null : daysBetween(series[j].date, current.date);
      if (j < 0) extreme = `${fmtShort(series[0].date)} 이후 ${up ? "최고" : "최저"}`;
      else if (span !== null && span >= 14) {
        extreme = span >= 56 ? `${Math.round(span / 30)}개월 만의 ${up ? "최고" : "최저"}` : `${Math.round(span / 7)}주 만의 ${up ? "최고" : "최저"}`;
      }
    }
  }
  return { indicator: ind, current, prior, delta, pct, ratio, avail, extreme, spark };
}

export function indicatorsFor(settings: Settings): Indicator[] {
  const base = INDICATORS.filter((i) => settings.fields[i.field]);
  const stocks = settings.fields.equity ? STOCK_INDICATORS.filter((s) => settings.watchlist.includes(s.stockCode!)) : [];
  return [...base, ...stocks];
}

/** 관심 종목 중 가상 데이터에 없는 코드 (실데이터 연결 전에는 표시 불가) */
export function unknownWatch(settings: Settings): string[] {
  return settings.watchlist.filter((c) => !stockName(c));
}

// ── 이슈 상태 ────────────────────────────────────────────────
export function issueVisible(issue: Issue, view: string): boolean {
  if (issue.field === "disclosure") {
    const a = availability("dart", view);
    return issue.firstSeen <= a.dataDate;
  }
  return issue.firstSeen <= view;
}

export function issueState(issue: Issue, view: string, windowStart: string): IssueState {
  if (issue.closedAt && issue.closedAt <= view) return "closed";
  if (issue.firstSeen >= windowStart) return "new";
  return "ongoing";
}

export function allIssues(): Issue[] {
  return dataset().issues;
}

function issueAllowed(issue: Issue, settings: Settings): boolean {
  if (!settings.fields[issue.field]) return false;
  if (issue.stockCode && !settings.watchlist.includes(issue.stockCode)) return false;
  return true;
}

export function issuesFor(settings: Settings, view: string): Issue[] {
  return allIssues().filter((i) => issueVisible(i, view) && issueAllowed(i, settings));
}

// ── 오늘의 브리핑: 중요한 변화 3~5개 ──────────────────────────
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
    // 수집 실패로 과거 값을 보여주는 지표는 '오늘의 변화'로 올리지 않는다
    if (cmp.avail.stale || !cmp.current) continue;
    const imp = importanceOfRatio(cmp.ratio);
    if (imp === 0) continue;
    // 몇 주 만의 최고·최저는 추세 전환 신호라 가산점
    items.push({ kind: "indicator", score: imp + Math.min(cmp.ratio, 4) / 10 + (cmp.extreme ? 0.3 : 0), importance: imp, cmp });
  }
  for (const issue of issuesFor(settings, view)) {
    const latestUpdate = issue.updates.filter((u) => u.date <= view).at(-1);
    if (!latestUpdate || latestUpdate.date < since) continue;
    const state = issueState(issue, view, since);
    if (state === "closed" && issue.closedAt! < since) continue;
    items.push({
      kind: "issue",
      score: issue.importance + (state === "new" ? 0.5 : 0.2),
      importance: issue.importance,
      issue,
      state,
      latest: latestUpdate.note,
    });
  }
  // 같은 종목의 공시와 주가 변동은 공시 하나로 합친다 (공시 요약에 등락이 들어 있음)
  const disclosed = new Set(items.flatMap((i) => (i.kind === "issue" && i.issue.stockCode ? [i.issue.stockCode] : [])));
  const filtered = items
    .filter((i) => !(i.kind === "indicator" && i.cmp.indicator.stockCode && disclosed.has(i.cmp.indicator.stockCode)))
    .filter((i) => i.importance >= settings.importanceMin)
    .sort((a, b) => b.score - a.score);
  // 아침 브리핑에는 시장 지표 변화를 최소 1건 둔다 (이슈만으로 채워지지 않게)
  const top = filtered.slice(0, settings.leadCount);
  const bestIndicator = filtered.find((i) => i.kind === "indicator");
  if (bestIndicator && !top.includes(bestIndicator) && top.length === settings.leadCount) top[top.length - 1] = bestIndicator;
  return { items: top, considered: filtered.length, since };
}

export function sourceOf(id: SourceId) {
  return SOURCES[id];
}

export { findIndicator };
