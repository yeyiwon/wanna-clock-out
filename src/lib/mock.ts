// ─────────────────────────────────────────────────────────────
// 가상 데이터 생성기. 실제 시세·발표가 아니다.
// 같은 날짜에는 항상 같은 값이 나오도록 시드 고정 난수를 쓴다.
// 기관명은 '어디서 받아올 데이터인지' 보여주려는 용도이며,
// 아래 이슈 문구는 모두 화면 시험용으로 지어낸 것이다.
// ─────────────────────────────────────────────────────────────
import { addDays, isBusinessDay, prevBusinessDay, rangeDays } from "./calendar";
import { INDICATORS, MOCK_STOCKS, STOCK_INDICATORS, SOURCES } from "./registry";
import type { Indicator, Issue, Observation, SourceId, SourceRun } from "./types";

/** 가상 데이터의 기준일: 2026-11-23(월) 오전 08:30 브리핑 시점 */
export const MOCK_REF_DATE = "2026-11-23";
export const MOCK_START = "2026-06-01";

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function gauss(rnd: () => number): number {
  const u = Math.max(rnd(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd());
}

interface Spec {
  start: number;
  vol: number; // 1일 변동 (절대값, 주가·지수는 비율)
  pct?: boolean;
  /** 특정 날짜의 고정 변동 — 화면 시험용 '중요한 변화'를 만든다 */
  shocks?: Record<string, number>;
  /** 계단식 값 (기준금리) */
  steps?: [string, number][];
  meanTo?: number;
}

const SPECS: Record<string, Spec> = {
  usdkrw: { start: 1371.5, vol: 3.1, meanTo: 1385, shocks: { "2026-11-18": 6.2, "2026-11-19": 7.4, "2026-11-20": 9.8 } },
  jpykrw: { start: 902.4, vol: 2.6, meanTo: 905, shocks: { "2026-11-20": 4.1 } },
  eurkrw: { start: 1508.0, vol: 3.4, meanTo: 1515 },
  cnykrw: { start: 191.8, vol: 0.32, meanTo: 193 },
  base: { start: 2.75, vol: 0, steps: [["2026-08-27", 2.5]] },
  ktb3: { start: 2.612, vol: 0.014, meanTo: 2.58, shocks: { "2026-11-20": 0.071 } },
  ktb10: { start: 2.904, vol: 0.016, meanTo: 2.92, shocks: { "2026-11-20": 0.052 } },
  cd91: { start: 2.71, vol: 0.004, meanTo: 2.64 },
  corpaa: { start: 3.142, vol: 0.012, meanTo: 3.1, shocks: { "2026-11-20": 0.048 } },
  ust10: { start: 4.21, vol: 0.035, meanTo: 4.1 },
  kospi: { start: 2884.3, vol: 0.0085, pct: true, shocks: { "2026-11-20": -0.0193 } },
  kosdaq: { start: 842.1, vol: 0.011, pct: true, shocks: { "2026-11-20": -0.0124 } },
};

for (const s of MOCK_STOCKS) {
  SPECS[`stk_${s.code}`] = {
    start: s.base,
    vol: s.vol,
    pct: true,
    shocks: s.code === "M00505" ? { "2026-11-20": 0.084 } : s.code === "M00202" ? { "2026-11-19": 0.032 } : undefined,
  };
}

const ASOF_TIME: Record<SourceId, string> = {
  koreaexim: "T11:00:00+09:00",
  ecos: "T17:00:00+09:00",
  krx: "T15:30:00+09:00",
  fred: "T16:00:00-05:00",
  dart: "T18:00:00+09:00",
  fsc: "T09:00:00+09:00",
};

function roundTo(v: number, d: number) {
  const f = 10 ** d;
  return Math.round(v * f) / f;
}

function generateSeries(ind: Indicator): Observation[] {
  const spec = SPECS[ind.id];
  const rnd = mulberry32(hash(ind.id));
  const out: Observation[] = [];
  let v = spec.start;
  for (const d of rangeDays(MOCK_START, MOCK_REF_DATE)) {
    if (!isBusinessDay(d)) continue;
    if (spec.steps) {
      for (const [sd, sv] of spec.steps) if (d >= sd) v = sv;
    } else {
      const shock = spec.shocks?.[d];
      if (spec.pct) {
        v *= 1 + (shock ?? gauss(rnd) * spec.vol);
      } else {
        const pull = spec.meanTo !== undefined ? (spec.meanTo - v) * 0.03 : 0;
        v += shock ?? gauss(rnd) * spec.vol + pull;
      }
      if (shock !== undefined) gauss(rnd); // 시드 순서를 유지
    }
    out.push({ date: d, value: roundTo(v, ind.decimals), asOf: `${d}${ASOF_TIME[ind.sourceId]}` });
  }
  return out;
}

// ── 수집 실행 기록 ──────────────────────────────────────────
// 실행일 d 아침에는 직전 영업일 데이터를 수집한다.

/** 기준일에 일부러 넣은 장애·지연 (실패 처리 화면 시험용) */
const SCRIPTED_RUNS: Partial<Record<string, Partial<Record<SourceId, Omit<SourceRun, "sourceId" | "date" | "scheduledAt">>>>> = {
  "2026-11-23": {
    dart: {
      finishedAt: "2026-11-23T07:41:52+09:00",
      status: "failed",
      rows: 0,
      message: "HTTP 503 Service Unavailable — 3회 재시도 후 중단 (opendart list.json)",
      fallbackDate: "2026-11-20",
    },
    fred: {
      finishedAt: "2026-11-23T07:30:20+09:00",
      status: "delayed",
      rows: 0,
      message: "DGS10 11/19·11/20 값 미게시 — 원천 공표 지연, 직전 값 유지",
      fallbackDate: "2026-11-18",
    },
  },
  "2026-11-12": {
    koreaexim: {
      finishedAt: "2026-11-12T07:31:04+09:00",
      status: "failed",
      rows: 0,
      message: "RESULT=3 인증키 오류 응답 — 07:50 재시도에서 정상 수집",
    },
  },
  "2026-10-28": {
    krx: {
      finishedAt: "2026-10-28T08:12:40+09:00",
      status: "delayed",
      rows: 2,
      message: "종목 시세 일부 미제공 (5건 중 3건 누락) — 13:10 재수집 완료",
    },
  },
};

const SCHEDULE_TIME: Record<SourceId, string> = {
  ecos: "07:30",
  koreaexim: "07:30",
  fred: "07:30",
  dart: "07:40",
  fsc: "07:45",
  krx: "08:10",
};

function generateRuns(): SourceRun[] {
  const runs: SourceRun[] = [];
  const ids = Object.keys(SOURCES) as SourceId[];
  for (const d of rangeDays(addDays(MOCK_REF_DATE, -41), MOCK_REF_DATE)) {
    for (const id of ids) {
      const scheduledAt = `${d}T${SCHEDULE_TIME[id]}:00+09:00`;
      if (!isBusinessDay(d)) {
        runs.push({ sourceId: id, date: d, scheduledAt, finishedAt: null, status: "holiday", rows: 0, message: "휴장일 — 수집 안 함" });
        continue;
      }
      const scripted = SCRIPTED_RUNS[d]?.[id];
      if (scripted) {
        runs.push({ sourceId: id, date: d, scheduledAt, ...scripted });
        continue;
      }
      const rows = id === "krx" ? 7 : id === "koreaexim" ? 4 : id === "ecos" ? 5 : id === "dart" ? 3 : id === "fsc" ? 2 : 1;
      const sec = 10 + (hash(d + id) % 50);
      runs.push({
        sourceId: id,
        date: d,
        scheduledAt,
        finishedAt: `${d}T${SCHEDULE_TIME[id]}:${String(sec).padStart(2, "0")}+09:00`,
        status: "ok",
        rows,
        message: `${prevBusinessDay(d)} 기준 ${rows}건 수집`,
      });
    }
  }
  return runs;
}

// ── 이슈 (공시·제도·경제) ───────────────────────────────────
const ISSUES: Issue[] = [
  {
    id: "i-icfr-guide",
    field: "regulation",
    title: "내부회계관리제도 평가·보고 가이드라인 개정안 입법예고",
    summary: "연결 내부회계 평가 범위와 경영진 보고서 서식 변경안. 의견 제출 기한 12/18.",
    kind: "예고",
    importance: 3,
    sourceName: "금융위원회",
    sourceUrl: "https://www.fsc.go.kr",
    publishedAt: "2026-11-20T10:00:00+09:00",
    effectiveDate: "2027-01-01",
    firstSeen: "2026-11-20",
    updates: [{ date: "2026-11-20", note: "개정안 입법예고 (의견 제출 12/18까지)" }],
    todo: "연결 범위 변경이 우리 평가 일정에 주는 영향 확인, 의견 제출 기한 메모",
  },
  {
    id: "i-mpc-nov",
    field: "macro",
    title: "11월 통화정책방향 결정회의 (11/26 예정)",
    summary: "직전 회의 동결(2.50%). 환율 상승세가 결정에 변수로 거론됨.",
    kind: "예고",
    importance: 3,
    sourceName: "한국은행",
    sourceUrl: "https://www.bok.or.kr",
    publishedAt: "2026-11-13T09:00:00+09:00",
    effectiveDate: "2026-11-26",
    firstSeen: "2026-11-13",
    updates: [
      { date: "2026-11-13", note: "회의 일정 공지" },
      { date: "2026-11-20", note: "원/달러 1,410원대 진입 — 시장 관심 확대" },
    ],
    todo: "결정 직후 변동금리 차입 이자 재산정 시점 확인",
  },
  {
    id: "i-fomc-minutes",
    field: "macro",
    title: "미 연준 FOMC 의사록 공개 — 추가 인하 신중론",
    summary: "다수 위원이 인하 속도 조절 필요성 언급. 미 금리·달러 강세 요인.",
    kind: "발표",
    importance: 2,
    sourceName: "미 연방준비제도",
    sourceUrl: "https://www.federalreserve.gov",
    publishedAt: "2026-11-19T14:00:00-05:00",
    firstSeen: "2026-11-20",
    updates: [{ date: "2026-11-20", note: "의사록 공개 (미 현지 11/19)" }],
    todo: "외화 부채 환산 영향 점검 시 참고",
  },
  {
    id: "i-kifrs1118-edu",
    field: "regulation",
    title: "K-IFRS 제1118호(재무제표 표시와 공시) 도입 교육자료·질의회신",
    summary: "영업손익 정의와 경영진 성과측정치 공시 관련 질의회신 3건 추가.",
    kind: "발표",
    importance: 2,
    sourceName: "한국회계기준원",
    sourceUrl: "https://www.kasb.or.kr",
    publishedAt: "2026-11-06T15:00:00+09:00",
    effectiveDate: "2027-01-01",
    firstSeen: "2026-11-06",
    updates: [
      { date: "2026-11-06", note: "교육자료 공개" },
      { date: "2026-11-19", note: "질의회신 3건 추가" },
    ],
    todo: "손익계산서 표시 구분 변경 영향 메모, 내년 1분기 보고 일정 반영",
  },
  {
    id: "i-yearend-tax",
    field: "regulation",
    title: "2026년 귀속 연말정산 주요 개정사항 사전 안내",
    summary: "공제 한도·서류 제출 일정 일부 변경. 간소화 서비스는 1월 15일 개통 예정.",
    kind: "발표",
    importance: 1,
    sourceName: "국세청",
    sourceUrl: "https://www.nts.go.kr",
    publishedAt: "2026-11-17T12:00:00+09:00",
    firstSeen: "2026-11-17",
    updates: [{ date: "2026-11-17", note: "사전 안내 자료 공개" }],
    todo: "급여 담당자와 일정 공유 (자료 자체는 회사 환경에서 확인)",
  },
  {
    id: "i-krx-yearend",
    field: "regulation",
    title: "연말 증시 휴장일 안내 (12/31)",
    summary: "12/31 휴장. 12/30 종가가 연말 평가 기준 시세가 됨.",
    kind: "발표",
    importance: 1,
    sourceName: "한국거래소",
    sourceUrl: "https://www.krx.co.kr",
    publishedAt: "2026-11-16T10:00:00+09:00",
    effectiveDate: "2026-12-31",
    firstSeen: "2026-11-16",
    updates: [{ date: "2026-11-16", note: "휴장일 공지" }],
    todo: "연말 결산 시세 기준일 12/30로 일정표 반영",
  },
  {
    id: "i-cpi-oct",
    field: "macro",
    title: "10월 소비자물가 전년동월비 2.4% 상승",
    summary: "석유류 상승 폭 확대. 근원물가는 2.0%로 둔화.",
    kind: "발표",
    importance: 2,
    sourceName: "통계청",
    sourceUrl: "https://kostat.go.kr",
    publishedAt: "2026-11-04T08:00:00+09:00",
    firstSeen: "2026-11-04",
    closedAt: "2026-11-18",
    updates: [
      { date: "2026-11-04", note: "10월 지표 발표" },
      { date: "2026-11-18", note: "후속 일정 없음 — 12월 초 11월 지표로 대체 예정" },
    ],
    todo: "없음",
  },
  {
    id: "i-auditor-designation",
    field: "regulation",
    title: "상장법인 감사인 지정제도 개선 방안",
    summary: "지정 기준 일부 완화. 최종안 확정으로 이슈 종료.",
    kind: "확정",
    importance: 2,
    sourceName: "금융위원회",
    sourceUrl: "https://www.fsc.go.kr",
    publishedAt: "2026-10-22T10:00:00+09:00",
    effectiveDate: "2027-01-01",
    firstSeen: "2026-10-22",
    closedAt: "2026-11-12",
    updates: [
      { date: "2026-10-22", note: "개선 방안 발표" },
      { date: "2026-11-12", note: "최종안 확정" },
    ],
    todo: "차기 감사계약 일정 검토",
  },
  {
    id: "i-fss-focus",
    field: "regulation",
    title: "2026년 재무제표 심사 중점 점검 회계이슈 사전예고",
    summary: "수익인식·특수관계자 거래·재고자산 평가 등 4개 이슈.",
    kind: "예고",
    importance: 2,
    sourceName: "금융감독원",
    sourceUrl: "https://www.fss.or.kr",
    publishedAt: "2026-09-15T14:00:00+09:00",
    firstSeen: "2026-09-15",
    closedAt: "2026-11-16",
    updates: [
      { date: "2026-09-15", note: "중점 이슈 사전예고" },
      { date: "2026-11-16", note: "후속 일정 없음 — 종료 처리" },
    ],
    todo: "결산 체크리스트에 4개 이슈 반영 여부 확인",
  },
  {
    id: "i-bok-aug-cut",
    field: "macro",
    title: "기준금리 0.25%p 인하 (2.75% → 2.50%)",
    summary: "8월 통화정책방향 결정. 변동금리 차입 이자 하락 요인.",
    kind: "확정",
    importance: 3,
    sourceName: "한국은행",
    sourceUrl: "https://www.bok.or.kr",
    publishedAt: "2026-08-27T10:10:00+09:00",
    firstSeen: "2026-08-27",
    closedAt: "2026-09-10",
    updates: [{ date: "2026-08-27", note: "인하 결정" }],
    todo: "변동금리 차입 이자 재산정 반영",
  },
  {
    id: "i-nts-prepay",
    field: "regulation",
    title: "법인세 중간예납 신고·납부 기한 안내 (8/31)",
    summary: "12월 결산법인 대상.",
    kind: "발표",
    importance: 1,
    sourceName: "국세청",
    sourceUrl: "https://www.nts.go.kr",
    publishedAt: "2026-08-03T09:00:00+09:00",
    firstSeen: "2026-08-03",
    closedAt: "2026-09-01",
    updates: [{ date: "2026-08-03", note: "안내" }],
    todo: "없음",
  },
  // 관심 종목 공시 (가상 종목)
  {
    id: "d-m505-license",
    field: "disclosure",
    title: "청람바이오 — 기술이전 계약 체결",
    summary: "계약금 및 단계별 기술료 조건. 종가 +8.4%.",
    kind: "공시",
    importance: 3,
    sourceName: "DART",
    sourceUrl: "https://dart.fss.or.kr",
    publishedAt: "2026-11-20T17:32:00+09:00",
    firstSeen: "2026-11-20",
    updates: [{ date: "2026-11-20", note: "주요사항 공시" }],
    todo: "원문에서 계약 상대방·조건 확인",
    stockCode: "M00505",
  },
  {
    id: "d-m202-dividend",
    field: "disclosure",
    title: "서진모빌리티 — 현금·현물배당 결정 (분기배당)",
    summary: "주당 1,000원, 배당기준일 12/1.",
    kind: "공시",
    importance: 2,
    sourceName: "DART",
    sourceUrl: "https://dart.fss.or.kr",
    publishedAt: "2026-11-19T16:05:00+09:00",
    firstSeen: "2026-11-19",
    updates: [{ date: "2026-11-19", note: "배당 결정 공시" }],
    todo: "배당기준일 확인",
    stockCode: "M00202",
  },
  {
    id: "d-m404-buyback",
    field: "disclosure",
    title: "동해금융지주 — 자기주식 취득 신탁계약 체결",
    summary: "계약금액 1,000억원, 계약기간 6개월.",
    kind: "공시",
    importance: 2,
    sourceName: "DART",
    sourceUrl: "https://dart.fss.or.kr",
    publishedAt: "2026-11-10T16:30:00+09:00",
    firstSeen: "2026-11-10",
    updates: [
      { date: "2026-11-10", note: "신탁계약 체결 결정" },
      { date: "2026-11-17", note: "취득 상황 보고 (진행률 31%)" },
    ],
    todo: "없음",
    stockCode: "M00404",
  },
  {
    id: "d-m101-q3",
    field: "disclosure",
    title: "한빛반도체 — 분기보고서 (2026.09)",
    summary: "정기공시.",
    kind: "공시",
    importance: 1,
    sourceName: "DART",
    sourceUrl: "https://dart.fss.or.kr",
    publishedAt: "2026-11-13T15:20:00+09:00",
    firstSeen: "2026-11-13",
    closedAt: "2026-11-13",
    updates: [{ date: "2026-11-13", note: "제출" }],
    todo: "없음",
    stockCode: "M00101",
  },
  {
    id: "d-m101-contract",
    field: "disclosure",
    title: "한빛반도체 — 단일판매·공급계약 체결",
    summary: "최근 매출액 대비 12.3% 규모.",
    kind: "공시",
    importance: 2,
    sourceName: "DART",
    sourceUrl: "https://dart.fss.or.kr",
    publishedAt: "2026-10-14T16:00:00+09:00",
    firstSeen: "2026-10-14",
    closedAt: "2026-10-21",
    updates: [{ date: "2026-10-14", note: "공시" }],
    todo: "없음",
    stockCode: "M00101",
  },
];

// ── 메모이즈된 데이터 세트 ──────────────────────────────────
let cache: { series: Record<string, Observation[]>; runs: SourceRun[]; issues: Issue[] } | null = null;

export function mockDataset() {
  if (cache) return cache;
  const series: Record<string, Observation[]> = {};
  for (const ind of [...INDICATORS, ...STOCK_INDICATORS]) series[ind.id] = generateSeries(ind);
  cache = { series, runs: generateRuns(), issues: ISSUES };
  return cache;
}
