// 날짜는 모두 KST 달력 기준 'YYYY-MM-DD' 문자열로 다룬다 (시간대 혼동 방지).

/**
 * 국내 증시 휴장일 (주말 제외). 가상 데이터용 하드코딩이며,
 * 실데이터 연결 시 공공데이터포털 '특일 정보' API와 KRX 휴장일 공지로 대체한다.
 */
export const KR_MARKET_HOLIDAYS: Record<string, string> = {
  "2026-08-17": "광복절 대체공휴일",
  "2026-09-24": "추석 연휴",
  "2026-09-25": "추석",
  "2026-10-05": "개천절 대체공휴일",
  "2026-10-09": "한글날",
  "2026-12-25": "성탄절",
  "2026-12-31": "연말 휴장",
};

const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];

function toUTC(d: string): Date {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day));
}

function fromUTC(dt: Date): string {
  return dt.toISOString().slice(0, 10);
}

export function addDays(d: string, n: number): string {
  const dt = toUTC(d);
  dt.setUTCDate(dt.getUTCDate() + n);
  return fromUTC(dt);
}

export function addMonths(d: string, n: number): string {
  const dt = toUTC(d);
  const day = dt.getUTCDate();
  dt.setUTCDate(1);
  dt.setUTCMonth(dt.getUTCMonth() + n);
  const last = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
  dt.setUTCDate(Math.min(day, last));
  return fromUTC(dt);
}

export function weekday(d: string): string {
  return WEEKDAY[toUTC(d).getUTCDay()];
}

export function isWeekend(d: string): boolean {
  const w = toUTC(d).getUTCDay();
  return w === 0 || w === 6;
}

export function holidayName(d: string): string | null {
  if (KR_MARKET_HOLIDAYS[d]) return KR_MARKET_HOLIDAYS[d];
  if (isWeekend(d)) return weekday(d) === "토" ? "토요일" : "일요일";
  return null;
}

export function isBusinessDay(d: string): boolean {
  return holidayName(d) === null;
}

export function prevBusinessDay(d: string): string {
  let x = addDays(d, -1);
  while (!isBusinessDay(x)) x = addDays(x, -1);
  return x;
}

/** d 당일 포함, d 이전의 가장 최근 영업일 */
export function onOrBeforeBusinessDay(d: string): string {
  let x = d;
  while (!isBusinessDay(x)) x = addDays(x, -1);
  return x;
}

export function daysBetween(a: string, b: string): number {
  return Math.round((toUTC(b).getTime() - toUTC(a).getTime()) / 86400000);
}

export function rangeDays(from: string, to: string): string[] {
  const out: string[] = [];
  for (let x = from; x <= to; x = addDays(x, 1)) out.push(x);
  return out;
}

export function fmtDate(d: string, withWeekday = true): string {
  const [y, m, day] = d.split("-");
  return `${y}.${m}.${day}${withWeekday ? ` (${weekday(d)})` : ""}`;
}

export function fmtShort(d: string): string {
  const [, m, day] = d.split("-");
  return `${Number(m)}/${Number(day)}`;
}

/** ISO 시각 → 'MM/DD HH:mm' (KST 표기) */
export function fmtStamp(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!m) return iso;
  return `${Number(m[2])}/${Number(m[3])} ${m[4]}:${m[5]}`;
}

/** 현재 KST 날짜 */
export function todayKST(): string {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

/** UTC ISO 시각 → 한국시간 'M/D HH:mm' */
export function fmtKST(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(new Date(iso).getTime() + 9 * 3600 * 1000).toISOString();
  return `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))} ${d.slice(11, 16)}`;
}
