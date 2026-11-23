import type { Indicator, Source, SourceId } from "./types";

// 데이터 소스. connection 이 "live" 인 것만 실제로 수집한다.
export const SOURCES: Record<SourceId, Source> = {
  ecos: {
    id: "ecos",
    name: "한국은행",
    dataset: "ECOS Open API — 환율(731Y001)·시장금리(817Y002)·기준금리(722Y001)·주가지수(802Y001)",
    homepage: "https://ecos.bok.or.kr",
    schedule: "화면 요청 시 수집, 30분 보관",
    publishLag: "일별 확정치. 실시간 아님 — 보통 직전 영업일 값까지 제공",
    freshness: "일별 확정치 (실시간 아님)",
    connection: "live",
    fields: ["fx", "rates", "equity"],
  },
  world: {
    id: "world",
    name: "네이버 금융",
    dataset: "공개 시세 — 나스닥 종합·S&P 500·미 국채 10년 일별 종가 (키 불필요, 비공식)",
    homepage: "https://m.stock.naver.com",
    schedule: "화면 요청 시 수집, 30분 보관",
    publishLag: "미국 장 마감 후 반영 (한국시간 다음 날 아침)",
    freshness: "일별 종가 (실시간 지수는 위 '지수 실시간')",
    connection: "live",
    fields: ["rates", "equity"],
  },
  krx: {
    id: "krx",
    name: "한국거래소",
    dataset: "KRX Open API — 개별 종목 일별 시세",
    homepage: "https://openapi.krx.co.kr",
    schedule: "—",
    publishLag: "—",
    freshness: "—",
    connection: "unavailable",
    unavailableReason: "KRX Open API 인증키 필요 (무료 신청). 관심 종목 시세는 표시하지 않음",
    fields: ["equity"],
  },
  dart: {
    id: "dart",
    name: "금융감독원 DART",
    dataset: "OpenDART — 공시검색",
    homepage: "https://opendart.fss.or.kr",
    schedule: "—",
    publishLag: "공시 접수 즉시",
    freshness: "—",
    connection: "unavailable",
    unavailableReason: "OpenDART 인증키 필요 (무료 발급). 키 없이 호출하면 빈 응답",
    fields: ["disclosure"],
  },
  fsc: {
    id: "fsc",
    name: "금융위·금감원·국세청",
    dataset: "기관 보도자료",
    homepage: "https://www.fsc.go.kr",
    schedule: "—",
    publishLag: "—",
    freshness: "—",
    connection: "unavailable",
    unavailableReason: "금융위원회 보도자료는 아래 ‘경제 소식’의 공식 RSS로 수집 (현재 기관 측 점검 중이면 그대로 표시). 금감원·국세청은 RSS 미확인",
    fields: ["regulation", "macro"],
  },
};

export const INDICATORS: Indicator[] = [
  // 증시를 맨 앞에
  { id: "kospi", name: "코스피", short: "KOSPI", field: "equity", unit: "pt", decimals: 2, sourceId: "ecos", thresholdPct: 1.2, tradingDayOnly: true },
  { id: "kosdaq", name: "코스닥", short: "KOSDAQ", field: "equity", unit: "pt", decimals: 2, sourceId: "ecos", thresholdPct: 1.5, tradingDayOnly: true },
  { id: "nasdaq", name: "나스닥 종합", short: "NASDAQ", field: "equity", unit: "pt", decimals: 2, sourceId: "world", thresholdPct: 1.5, tradingDayOnly: true },
  { id: "sp500", name: "S&P 500", short: "S&P 500", field: "equity", unit: "pt", decimals: 2, sourceId: "world", thresholdPct: 1.2, tradingDayOnly: true },
  { id: "usdkrw", name: "원/달러 환율", short: "USD/KRW", field: "fx", unit: "원", decimals: 1, sourceId: "ecos", threshold: 7, tradingDayOnly: true },
  { id: "jpykrw", name: "원/100엔 환율", short: "JPY100/KRW", field: "fx", unit: "원", decimals: 2, sourceId: "ecos", threshold: 6, tradingDayOnly: true },
  { id: "eurkrw", name: "원/유로 환율", short: "EUR/KRW", field: "fx", unit: "원", decimals: 2, sourceId: "ecos", threshold: 8, tradingDayOnly: true },
  { id: "cnykrw", name: "원/위안 환율", short: "CNY/KRW", field: "fx", unit: "원", decimals: 2, sourceId: "ecos", threshold: 1, tradingDayOnly: true },
  { id: "base", name: "한국은행 기준금리", short: "기준금리", field: "rates", unit: "%", decimals: 2, sourceId: "ecos", threshold: 0.01, tradingDayOnly: true },
  { id: "ktb3", name: "국고채 3년", short: "국고 3Y", field: "rates", unit: "%", decimals: 3, sourceId: "ecos", threshold: 0.05, tradingDayOnly: true },
  { id: "ktb10", name: "국고채 10년", short: "국고 10Y", field: "rates", unit: "%", decimals: 3, sourceId: "ecos", threshold: 0.05, tradingDayOnly: true },
  { id: "cd91", name: "CD 91일물", short: "CD 91일", field: "rates", unit: "%", decimals: 2, sourceId: "ecos", threshold: 0.03, tradingDayOnly: true },
  { id: "corpaa", name: "회사채 AA− 3년", short: "회사채 AA−", field: "rates", unit: "%", decimals: 3, sourceId: "ecos", threshold: 0.05, tradingDayOnly: true },
  { id: "ust10", name: "미 국채 10년", short: "UST 10Y", field: "rates", unit: "%", decimals: 2, sourceId: "world", threshold: 0.07, tradingDayOnly: true },
];

export function findIndicator(id: string): Indicator | undefined {
  return INDICATORS.find((i) => i.id === id);
}
