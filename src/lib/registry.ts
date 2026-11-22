import type { Indicator, Source, SourceId } from "./types";

// 공식·안정적 데이터 소스 목록. connection 이 "mock" 인 동안 화면의 값은 모두 가상이다.
export const SOURCES: Record<SourceId, Source> = {
  ecos: {
    id: "ecos",
    name: "한국은행",
    dataset: "ECOS 경제통계 Open API — 기준금리·시장금리",
    homepage: "https://ecos.bok.or.kr",
    schedule: "평일 07:30",
    publishLag: "시장금리는 당일 저녁 공표 → 아침에는 직전 영업일 기준",
    connection: "mock",
    fields: ["rates", "macro"],
  },
  koreaexim: {
    id: "koreaexim",
    name: "한국수출입은행",
    dataset: "현재환율 Open API — 매매기준율",
    homepage: "https://www.koreaexim.go.kr",
    schedule: "평일 07:30",
    publishLag: "영업일 오전 11시경 고시 → 아침에는 직전 영업일 기준",
    connection: "mock",
    fields: ["fx"],
  },
  krx: {
    id: "krx",
    name: "한국거래소",
    dataset: "KRX Open API — 지수·종목 일별 시세",
    homepage: "https://openapi.krx.co.kr",
    schedule: "평일 08:10 · 18:10",
    publishLag: "일별 시세는 익영업일 제공 (제공 시각은 연결 시 확인 필요)",
    connection: "mock",
    fields: ["equity"],
  },
  dart: {
    id: "dart",
    name: "금융감독원",
    dataset: "DART Open API — 공시검색",
    homepage: "https://opendart.fss.or.kr",
    schedule: "평일 07:40 · 18:10",
    publishLag: "공시 접수 즉시",
    connection: "mock",
    fields: ["disclosure"],
  },
  fred: {
    id: "fred",
    name: "미 세인트루이스 연준",
    dataset: "FRED API — 미 국채 10년 (DGS10)",
    homepage: "https://fred.stlouisfed.org",
    schedule: "평일 07:30",
    publishLag: "미국 영업일 다음 날 반영, 수일 지연될 수 있음",
    connection: "mock",
    fields: ["rates"],
  },
  fsc: {
    id: "fsc",
    name: "금융위·금감원·국세청·회계기준원",
    dataset: "기관 보도자료 RSS (기관별 제공 여부 연결 시 확인)",
    homepage: "https://www.fsc.go.kr",
    schedule: "평일 07:45",
    publishLag: "보도 시점",
    connection: "mock",
    fields: ["regulation"],
  },
};

export const INDICATORS: Indicator[] = [
  { id: "usdkrw", name: "원/달러 환율", short: "USD/KRW", field: "fx", unit: "원", decimals: 1, sourceId: "koreaexim", threshold: 7, tradingDayOnly: true },
  { id: "jpykrw", name: "원/100엔 환율", short: "JPY100/KRW", field: "fx", unit: "원", decimals: 2, sourceId: "koreaexim", threshold: 6, tradingDayOnly: true },
  { id: "eurkrw", name: "원/유로 환율", short: "EUR/KRW", field: "fx", unit: "원", decimals: 1, sourceId: "koreaexim", threshold: 8, tradingDayOnly: true },
  { id: "cnykrw", name: "원/위안 환율", short: "CNY/KRW", field: "fx", unit: "원", decimals: 2, sourceId: "koreaexim", threshold: 1, tradingDayOnly: true },
  { id: "base", name: "한국은행 기준금리", short: "기준금리", field: "rates", unit: "%", decimals: 2, sourceId: "ecos", threshold: 0.01, tradingDayOnly: true },
  { id: "ktb3", name: "국고채 3년", short: "국고 3Y", field: "rates", unit: "%", decimals: 3, sourceId: "ecos", threshold: 0.05, tradingDayOnly: true },
  { id: "ktb10", name: "국고채 10년", short: "국고 10Y", field: "rates", unit: "%", decimals: 3, sourceId: "ecos", threshold: 0.05, tradingDayOnly: true },
  { id: "cd91", name: "CD 91일물", short: "CD 91일", field: "rates", unit: "%", decimals: 2, sourceId: "ecos", threshold: 0.03, tradingDayOnly: true },
  { id: "corpaa", name: "회사채 AA- 3년", short: "회사채 AA-", field: "rates", unit: "%", decimals: 3, sourceId: "ecos", threshold: 0.05, tradingDayOnly: true },
  { id: "ust10", name: "미 국채 10년", short: "UST 10Y", field: "rates", unit: "%", decimals: 2, sourceId: "fred", threshold: 0.07, tradingDayOnly: true },
  { id: "kospi", name: "코스피", short: "KOSPI", field: "equity", unit: "pt", decimals: 2, sourceId: "krx", thresholdPct: 1.2, tradingDayOnly: true },
  { id: "kosdaq", name: "코스닥", short: "KOSDAQ", field: "equity", unit: "pt", decimals: 2, sourceId: "krx", thresholdPct: 1.5, tradingDayOnly: true },
];

/**
 * 가상 종목. 실존 기업에 대해 지어낸 시세·공시를 보여주지 않으려고
 * 'M'으로 시작하는 가상 코드를 쓴다 (실제 KRX 종목코드는 6자리 숫자).
 */
export const MOCK_STOCKS: { code: string; name: string; base: number; vol: number }[] = [
  { code: "M00101", name: "한빛반도체", base: 84200, vol: 0.021 },
  { code: "M00202", name: "서진모빌리티", base: 231500, vol: 0.017 },
  { code: "M00303", name: "누리플랫폼", base: 186900, vol: 0.019 },
  { code: "M00404", name: "동해금융지주", base: 72300, vol: 0.012 },
  { code: "M00505", name: "청람바이오", base: 39650, vol: 0.031 },
];

export const STOCK_INDICATORS: Indicator[] = MOCK_STOCKS.map((s) => ({
  id: `stk_${s.code}`,
  name: s.name,
  short: s.code,
  field: "equity",
  unit: "원/주",
  decimals: 0,
  sourceId: "krx",
  thresholdPct: 3,
  tradingDayOnly: true,
  stockCode: s.code,
}));

export function findIndicator(id: string): Indicator | undefined {
  return INDICATORS.find((i) => i.id === id) ?? STOCK_INDICATORS.find((i) => i.id === id);
}

export function stockName(code: string): string | undefined {
  return MOCK_STOCKS.find((s) => s.code === code)?.name;
}
