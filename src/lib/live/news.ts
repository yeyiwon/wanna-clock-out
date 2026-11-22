// 경제 소식 RSS 수집 (키 불필요). 제목·시각·원문 링크만 쓰고 기사 본문은 가져오지 않는다.
import "server-only";
import { SourceError } from "./fetchers";

export interface NewsItem {
  title: string;
  link: string;
  publishedAt: string; // ISO
}

export const NEWS_FEEDS = {
  bok: {
    name: "한국은행 보도자료",
    kind: "공식" as const,
    url: "https://www.bok.or.kr/portal/bbs/B0000501/news.rss?menuNo=201263",
    home: "https://www.bok.or.kr/portal/bbs/B0000501/list.do?menuNo=201263",
  },
  fsc: {
    name: "금융위원회 보도자료",
    kind: "공식" as const,
    url: "https://www.fsc.go.kr/about/fsc_bbs_rss/?fid=0111",
    home: "https://www.fsc.go.kr/no010101",
  },
  yna: {
    name: "연합뉴스 경제",
    kind: "언론" as const,
    url: "https://www.yna.co.kr/rss/economy.xml",
    home: "https://www.yna.co.kr/economy/all",
  },
  ynaMarket: {
    name: "연합뉴스 마켓+",
    kind: "언론" as const,
    url: "https://www.yna.co.kr/rss/market.xml",
    home: "https://www.yna.co.kr/market-plus/all",
  },
};
export type FeedId = keyof typeof NEWS_FEEDS;

function decode(s: string) {
  return s
    .replace(/^<!\[CDATA\[/, "")
    .replace(/\]\]>$/, "")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim();
}

export function parseRss(xml: string, limit = 12): NewsItem[] {
  const out: NewsItem[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const block = m[1];
    const pick = (tag: string) => {
      const r = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
      return r ? decode(r[1]) : "";
    };
    const title = pick("title");
    const link = pick("link");
    const date = Date.parse(pick("pubDate"));
    if (!title || !/^https:\/\//.test(link) || Number.isNaN(date)) continue; // 형식이 이상한 항목은 버린다
    out.push({ title, link, publishedAt: new Date(date).toISOString() });
  }
  return out.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, limit);
}

export async function fetchFeed(id: FeedId): Promise<NewsItem[]> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(NEWS_FEEDS[id].url, { cache: "no-store", signal: ctrl.signal, headers: { "User-Agent": "Mozilla/5.0 (personal dashboard)" } });
    if (!res.ok) {
      // 기관이 짧은 안내문(예: '현재 RSS 서비스 점검 중입니다.')을 주면 그대로 보여준다
      const note = (await res.text().catch(() => "")).trim().slice(0, 60);
      throw new SourceError("http", `HTTP ${res.status}${note && !note.startsWith("<") ? ` · ${note}` : ""}`);
    }
    const items = parseRss(await res.text());
    if (!items.length) throw new SourceError("empty", "피드에 항목 없음");
    return items;
  } catch (e) {
    if (e instanceof SourceError) throw e;
    throw new SourceError((e as Error).name === "AbortError" ? "timeout" : "http", (e as Error).message);
  } finally {
    clearTimeout(t);
  }
}
