import Link from "next/link";
import { Icon } from "@/components/Icon";
import { NewsList } from "@/components/NewsList";
import { TodoPanel } from "@/components/TodoPanel";
import { TASKS } from "@/lib/builder";
import { fmtShort } from "@/lib/calendar";
import { compare, ensureData, findIndicator, refDate } from "@/lib/data";
import { fmtDelta, fmtValue, signClass, unitLabel } from "@/lib/format";

export default async function Home() {
  await ensureData();
  const view = refDate();
  const econ = ["usdkrw", "kospi", "ktb3"].map((id) => compare(findIndicator(id)!, view, "D"));

  return (
    <>
      <section className="home-top" aria-label="바로가기">
        <Link href="/builder" className="btn primary">
          프롬프트 만들기
        </Link>
        <form action="/prompts" role="search" className="hh-search">
          <label className="search">
            <span className="sr-only">가이드 검색</span>
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
              <circle cx="7" cy="7" r="4.5" />
              <path d="M10.5 10.5L14 14" />
            </svg>
            <input type="search" name="q" placeholder="Notion 가이드에서 찾기 (예: 결산, 엑셀)" />
          </label>
        </form>
      </section>

      <div className="home-grid">
        <section className="panel todo-panel" aria-labelledby="todo-h">
          <h2 id="todo-h" className="panel-h">오늘 할 일</h2>
          <TodoPanel />
        </section>

        <aside className="home-side">
          <section aria-labelledby="mk-h">
            <h2 id="mk-h" className="side-h">바로 만들기</h2>
            <ul className="quick-tasks">
              {TASKS.map((t) => (
                <li key={t.id}>
                  <Link href={`/builder?task=${t.id}`}>
                    <span>
                      <b>{t.name}</b>
                      <span>{t.blurb}</span>
                    </span>
                    <Icon name="arrow" size={15} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="gd-h">
            <h2 id="gd-h" className="side-h">가이드</h2>
            <ul className="quick-tasks">
              <li>
                <Link href="/setup">
                  <span>
                    <b>처음 설정</b>
                    <span>ChatGPT·Claude 지침 복사</span>
                  </span>
                  <Icon name="arrow" size={15} />
                </Link>
              </li>
              <li>
                <Link href="/prompts">
                  <span>
                    <b>프롬프트 모음</b>
                    <span>Notion 문장 검색·복사</span>
                  </span>
                  <Icon name="arrow" size={15} />
                </Link>
              </li>
              <li>
                <Link href="/automation">
                  <span>
                    <b>자동화 가이드</b>
                    <span>정기 알림 · 추천 도구</span>
                  </span>
                  <Icon name="arrow" size={15} />
                </Link>
              </li>
            </ul>
          </section>

          <section className="news-side">
            <NewsList feed="yna" limit={4} />
          </section>

          <section aria-labelledby="ec-h" className="econ-side">
            <h2 id="ec-h" className="side-h">
              경제 한 줄 <Link href="/briefing">자세히</Link>
            </h2>
            <ul>
              {econ.map((c) => {
                const d = fmtDelta(c.indicator, c.delta, c.pct);
                return (
                  <li key={c.indicator.id}>
                    <span className="ec-name">{c.indicator.short}</span>
                    {c.current ? (
                      <>
                        <span className="ec-val num">
                          {fmtValue(c.indicator, c.current.value)}
                          <span className="unit">{unitLabel(c.indicator)}</span>
                        </span>
                        <span className={`ec-d num ${signClass(d.sign)}`}>{d.main}</span>
                      </>
                    ) : (
                      <span className="ec-na">확인 불가</span>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className="ec-src">
              {econ[0].current ? `${fmtShort(econ[0].current.date)} 기준 · ` : ""}한국은행 일별 확정치 · 실시간 아님
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
