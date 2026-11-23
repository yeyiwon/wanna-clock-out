// 실시간 지수 — 네이버 금융 공개 시세(polling.finance.naver.com). 키·계좌 불필요.
// 공식 API가 아니어서 예고 없이 바뀌거나 막힐 수 있다 → 실패하면 화면은 한국은행·FRED 일별 확정치로 돌아간다.
// 서버에서만 호출하고 10초 동안 보관한다 (사용자 입력은 보내지 않음).
import "server-only";

export interface LiveQuote {
  id: "kospi" | "kosdaq" | "nasdaq" | "sp500";
  name: string;
  price: number;
  change: number;
  pct: number;
  open: boolean; // 장중이면 true
  tradedAt: string; // ISO (현지 시각대 포함)
}

export interface LiveSnapshot {
  quotes: LiveQuote[];
  fetchedAt: string;
  error: string | null;
}

const DOMESTIC: [LiveQuote["id"], string][] = [
  ["kospi", "KOSPI"],
  ["kosdaq", "KOSDAQ"],
];
const WORLD: [LiveQuote["id"], string, string][] = [
  ["nasdaq", ".IXIC", "NASDAQ"],
  ["sp500", ".INX", "S&P 500"],
];

const num = (s: unknown) => Number(String(s ?? "").replace(/,/g, ""));

async function get(url: string): Promise<Record<string, unknown>[]> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 6000);
  try {
    const res = await fetch(url, { cache: "no-store", signal: ctrl.signal, headers: { "User-Agent": "Mozilla/5.0" } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const j = (await res.json()) as { datas?: Record<string, unknown>[] };
    if (!Array.isArray(j.datas)) throw new Error("응답 형식이 예상과 다름");
    return j.datas;
  } finally {
    clearTimeout(t);
  }
}

function toQuote(id: LiveQuote["id"], name: string, d: Record<string, unknown>): LiveQuote | null {
  const price = num(d.closePrice);
  const change = num(d.compareToPreviousClosePrice);
  const pct = num(d.fluctuationsRatio);
  if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(change)) return null;
  return { id, name, price, change, pct: Number.isFinite(pct) ? pct : 0, open: d.marketStatus === "OPEN", tradedAt: String(d.localTradedAt ?? "") };
}

let cache: { at: number; snap: LiveSnapshot } | null = null;
let inflight: Promise<LiveSnapshot> | null = null;

async function collect(): Promise<LiveSnapshot> {
  const quotes: LiveQuote[] = [];
  const errors: string[] = [];
  const [dom, ...world] = await Promise.allSettled([
    get(`https://polling.finance.naver.com/api/realtime/domestic/index/${DOMESTIC.map(([, c]) => c).join(",")}`),
    ...WORLD.map(([, code]) => get(`https://polling.finance.naver.com/api/realtime/worldstock/index/${code}`)),
  ]);
  if (dom.status === "fulfilled") {
    for (const [id, code] of DOMESTIC) {
      const d = dom.value.find((x) => x.itemCode === code);
      const q = d && toQuote(id, code, d);
      if (q) quotes.push(q);
      else errors.push(`${code} 값 없음`);
    }
  } else errors.push(`국내 지수: ${(dom.reason as Error).message}`);
  world.forEach((r, i) => {
    const [id, , name] = WORLD[i];
    const q = r.status === "fulfilled" && r.value[0] ? toQuote(id, name, r.value[0]) : null;
    if (q) quotes.push(q);
    else errors.push(`${name}: ${r.status === "rejected" ? (r.reason as Error).message : "값 없음"}`);
  });
  return { quotes, fetchedAt: new Date().toISOString(), error: errors.length ? errors.join(" · ") : null };
}

export async function liveSnapshot(): Promise<LiveSnapshot> {
  if (cache && Date.now() - cache.at < 10_000) return cache.snap;
  if (!inflight)
    inflight = collect()
      .then((snap) => {
        // 이번에 못 받은 지수는 직전 값을 유지 (표시에는 수집 시각이 함께 나감)
        if (cache && snap.quotes.length < cache.snap.quotes.length) {
          const have = new Set(snap.quotes.map((q) => q.id));
          snap.quotes.push(...cache.snap.quotes.filter((q) => !have.has(q.id)));
        }
        cache = { at: Date.now(), snap };
        return snap;
      })
      .finally(() => (inflight = null));
  return inflight;
}
