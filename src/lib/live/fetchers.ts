// 공식 데이터 수집기. 서버에서만 실행된다 (API 키는 서버 환경변수).
//   ECOS  : 한국은행 경제통계 Open API — 환율(731Y001)·시장금리(817Y002)·기준금리(722Y001)·주가지수(802Y001)
//   FRED  : 미 세인트루이스 연준 — DGS10·NASDAQCOM·SP500 공개 CSV (키 불필요)
// 수집 결과는 인스턴스 메모리에 30분 보관하고, 실제로 받아 온 시각(fetchedAt)을 함께 기록한다.
import "server-only";
import type { Observation } from "../types";

export class SourceError extends Error {
  constructor(
    public kind: "no-key" | "http" | "api" | "empty" | "parse" | "timeout",
    message: string,
  ) {
    super(message);
  }
}

export const ECOS_SERIES: Record<string, { table: string; item: string; label: string }> = {
  usdkrw: { table: "731Y001", item: "0000001", label: "원/미국달러(매매기준율)" },
  jpykrw: { table: "731Y001", item: "0000002", label: "원/일본엔(100엔)" },
  eurkrw: { table: "731Y001", item: "0000003", label: "원/유로" },
  cnykrw: { table: "731Y001", item: "0000053", label: "원/위안(매매기준율)" },
  base: { table: "722Y001", item: "0101000", label: "한국은행 기준금리" },
  ktb3: { table: "817Y002", item: "010200000", label: "국고채(3년)" },
  ktb10: { table: "817Y002", item: "010210000", label: "국고채(10년)" },
  cd91: { table: "817Y002", item: "010502000", label: "CD(91일)" },
  corpaa: { table: "817Y002", item: "010300000", label: "회사채(3년, AA-)" },
  kospi: { table: "802Y001", item: "0001000", label: "KOSPI지수" },
  kosdaq: { table: "802Y001", item: "0089000", label: "KOSDAQ지수" },
};

const ymd = (d: string) => d.replaceAll("-", "");
const iso = (t: string) => `${t.slice(0, 4)}-${t.slice(4, 6)}-${t.slice(6, 8)}`;

async function getJSON(url: string, timeoutMs = 12000): Promise<unknown> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { cache: "no-store", signal: ctrl.signal });
    if (!res.ok) throw new SourceError("http", `HTTP ${res.status} ${res.statusText}`);
    return await res.json();
  } catch (e) {
    if (e instanceof SourceError) throw e;
    if ((e as Error).name === "AbortError") throw new SourceError("timeout", `${timeoutMs / 1000}초 응답 없음`);
    throw new SourceError("http", (e as Error).message);
  } finally {
    clearTimeout(t);
  }
}

interface EcosRow {
  TIME: string;
  DATA_VALUE: string;
}

/** ECOS 일별 시계열. 테스트용 'sample' 키는 한 번에 10건까지만 허용해 나눠 받는다 */
export async function fetchEcos(id: string, start: string, end: string): Promise<Observation[]> {
  const key = process.env.ECOS_API_KEY;
  if (!key) throw new SourceError("no-key", "ECOS_API_KEY 환경변수 없음 — 한국은행 ECOS 인증키 필요");
  const s = ECOS_SERIES[id];
  const page = key === "sample" ? 10 : 1000;
  const rows: EcosRow[] = [];
  for (let from = 1; ; from += page) {
    const url = `https://ecos.bok.or.kr/api/StatisticSearch/${encodeURIComponent(key)}/json/kr/${from}/${from + page - 1}/${s.table}/D/${ymd(start)}/${ymd(end)}/${s.item}`;
    const body = (await getJSON(url)) as { StatisticSearch?: { list_total_count: number; row: EcosRow[] }; RESULT?: { CODE: string; MESSAGE: string } };
    if (body.RESULT) {
      if (body.RESULT.CODE === "INFO-200" && rows.length === 0) throw new SourceError("empty", `${s.label}: 해당 기간 데이터 없음 (INFO-200)`);
      if (body.RESULT.CODE === "INFO-200") break;
      throw new SourceError("api", `${body.RESULT.CODE} ${body.RESULT.MESSAGE.split("\n")[0]}`);
    }
    const ss = body.StatisticSearch;
    if (!ss) throw new SourceError("parse", "응답 형식이 예상과 다름");
    rows.push(...ss.row);
    if (rows.length >= ss.list_total_count || ss.row.length < page) break;
  }
  const out: Observation[] = [];
  for (const r of rows) {
    const v = Number(r.DATA_VALUE);
    if (!/^\d{8}$/.test(r.TIME) || !Number.isFinite(v)) continue; // 빈 값·비정상 값은 버린다 (임의로 채우지 않음)
    const date = iso(r.TIME);
    out.push({ date, value: v, asOf: `${date}T00:00:00+09:00` });
  }
  if (out.length === 0) throw new SourceError("empty", `${s.label}: 유효한 값 없음`);
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** FRED 공개 CSV (키 불필요). 결측일은 '.' 으로 오며 버린다
 *  DGS10 = 미 국채 10년, NASDAQCOM = 나스닥 종합, SP500 = S&P 500 (모두 일별 종가) */
export async function fetchFred(seriesId: string, start: string): Promise<Observation[]> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 12000);
  let text: string;
  try {
    const res = await fetch(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${seriesId}&cosd=${start}`, { cache: "no-store", signal: ctrl.signal });
    if (!res.ok) throw new SourceError("http", `HTTP ${res.status}`);
    text = await res.text();
  } catch (e) {
    if (e instanceof SourceError) throw e;
    throw new SourceError((e as Error).name === "AbortError" ? "timeout" : "http", (e as Error).message);
  } finally {
    clearTimeout(t);
  }
  const lines = text.trim().split(/\r?\n/);
  if (!/DATE|observation_date/i.test(lines[0] ?? "")) throw new SourceError("parse", "CSV 머리글이 예상과 다름");
  const out: Observation[] = [];
  for (const line of lines.slice(1)) {
    const [d, v] = line.split(",");
    const n = Number(v);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || v === "." || !Number.isFinite(n)) continue;
    out.push({ date: d, value: n, asOf: `${d}T00:00:00-05:00` });
  }
  if (out.length === 0) throw new SourceError("empty", `${seriesId} 유효한 값 없음`);
  return out;
}
