// 공통 데이터 구조. 가상 데이터와 실제 데이터가 같은 구조를 쓰도록 설계했다.
// 실데이터 연결 시 lib/data.ts 의 provider만 교체하면 화면은 그대로 동작한다.

export type Field = "fx" | "rates" | "equity" | "disclosure" | "regulation" | "macro";

export const FIELD_LABEL: Record<Field, string> = {
  fx: "환율",
  rates: "금리",
  equity: "증시·관심종목",
  disclosure: "공시",
  regulation: "회계·세무 제도",
  macro: "경제지표",
};

/** 감사 틱마크에서 가져온 수집 상태. 화면 전체에서 이 네 단어만 쓴다. */
export type RunStatus = "ok" | "delayed" | "failed" | "holiday" | "unavailable";

export const STATUS_LABEL: Record<RunStatus, string> = {
  ok: "정상",
  delayed: "지연",
  failed: "실패",
  holiday: "휴장",
  unavailable: "확인 불가",
};

export type SourceId = "ecos" | "world" | "krx" | "dart" | "fsc";

export interface Source {
  id: SourceId;
  name: string; // 데이터 제공 기관
  dataset: string; // 데이터셋 이름
  homepage: string; // 공식 홈페이지 (원문 확인용)
  schedule: string; // 예약 수집 시각 (KST)
  publishLag: string; // 원천 데이터의 일반적 공표 시차
  connection: "live" | "unavailable";
  /** 연결하지 못한 이유와 필요한 것 */
  unavailableReason?: string;
  /** 실시간 여부 */
  freshness: string;
  fields: Field[];
}

export interface Indicator {
  id: string;
  name: string;
  short: string;
  field: Field;
  unit: "원" | "%" | "pt" | "원/주";
  decimals: number;
  sourceId: SourceId;
  /** 이 정도 움직이면 '중요한 변화'로 본다 (1일 기준). 금리는 %p 단위 */
  threshold?: number;
  /** 주가·지수처럼 비율로 판단하는 경우 (1일 기준, %) */
  thresholdPct?: number;
  /** 시장 휴장일 영향을 받는지 */
  tradingDayOnly: boolean;
  stockCode?: string;
}

export interface Observation {
  date: string; // 기준일 YYYY-MM-DD
  value: number;
  asOf: string; // 기준시점 ISO (KST offset)
}

export interface SourceRun {
  sourceId: SourceId;
  date: string; // 수집 대상 영업일
  scheduledAt: string;
  finishedAt: string | null;
  status: RunStatus;
  rows: number;
  message: string; // 오류 원문 포함
  /** 실패·지연 시 화면에 대신 보여주는 직전 정상 수집분의 기준일 */
  fallbackDate?: string;
}

export type IssueKind = "확정" | "시행" | "예고" | "검토" | "발표" | "공시";

export interface IssueUpdate {
  date: string;
  note: string;
}

export interface Issue {
  id: string;
  field: Field;
  title: string;
  summary: string;
  kind: IssueKind;
  importance: 1 | 2 | 3; // 3이 가장 중요
  sourceName: string;
  sourceUrl: string; // 기관 홈페이지. 가상 데이터는 개별 기사 URL을 만들지 않는다
  publishedAt: string; // 발표일·시각
  effectiveDate?: string; // 시행일
  firstSeen: string;
  closedAt?: string;
  updates: IssueUpdate[];
  todo: string; // 확인할 일
  /** 재무 실무에서 왜 중요한지 (한두 문장) */
  why: string;
  stockCode?: string;
}

export type IssueState = "new" | "ongoing" | "closed";

export const ISSUE_STATE_LABEL: Record<IssueState, string> = {
  new: "새 이슈",
  ongoing: "진행 중",
  closed: "종료",
};

export type Period = "D" | "W" | "M";

export const PERIOD_LABEL: Record<Period, string> = {
  D: "전일",
  W: "전주",
  M: "전월",
};
