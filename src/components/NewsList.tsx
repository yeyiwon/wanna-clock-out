import { fmtKST } from "@/lib/calendar";
import { newsOf } from "@/lib/data";
import { NEWS_FEEDS, type FeedId } from "@/lib/live/news";
import { Icon } from "./Icon";
import { NewMark } from "./SeenNews";

function when(iso: string) {
  return fmtKST(iso);
}

/** 한 피드의 최신 제목 목록. 실패하면 숫자·제목을 지어내지 않고 상태만 보여준다 */
export function NewsList({ feed, limit = 8 }: { feed: FeedId; limit?: number }) {
  const f = NEWS_FEEDS[feed];
  const st = newsOf(feed);
  return (
    <section className="news" aria-label={f.name}>
      <header className="news-head">
        <h3>
          {f.name} <span className={`tag ${f.kind === "공식" ? "tool-chatgpt" : ""}`}>{f.kind}</span>
        </h3>
        <a href={f.home} target="_blank" rel="noreferrer" className="btn-link">
          원문 목록 <Icon name="external" size={12} />
        </a>
      </header>
      {!st || (st.items.length === 0 && st.error) ? (
        <p className="news-na">확인 불가 — {st?.error ?? "아직 수집하지 않음"}</p>
      ) : (
        <>
          {st.error && <p className="news-warn">이번 수집 실패({st.error}) · {when(st.fetchedAt!)} 수집분 표시 중</p>}
          <ul className="news-list">
            {st.items.slice(0, limit).map((n) => (
              <li key={n.link}>
                <a href={n.link} target="_blank" rel="noreferrer">
                  <NewMark at={n.publishedAt} />
                  {n.title}
                </a>
                <span className="num">{when(n.publishedAt)}</span>
              </li>
            ))}
          </ul>
          <p className="news-src">RSS · 마지막 수집 {when(st.fetchedAt ?? st.attemptedAt)} · 제목·링크만 표시</p>
        </>
      )}
    </section>
  );
}
