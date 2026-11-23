import Link from "next/link";
import { Icon } from "@/components/Icon";
import { NewsList } from "@/components/NewsList";
import { TodoPanel } from "@/components/TodoPanel";
import { TASKS } from "@/lib/builder";
import { fmtShort, weekday } from "@/lib/calendar";
import { compare, ensureData, findIndicator, refDate } from "@/lib/data";
import { fmtDelta, fmtValue, signClass, unitLabel } from "@/lib/format";
import { todayKST } from "@/lib/todo";
import { LiveMarket, type DailyFallback } from "@/components/LiveMarket";
import { liveSnapshot } from "@/lib/live/realtime";

const GUIDE = [
  { href: "/setup", title: "처음 설정", sub: "ChatGPT·Claude 지침 복사" },
  { href: "/prompts", title: "프롬프트 모음", sub: "Notion 문장 검색·복사" },
  { href: "/automation", title: "자동화 가이드", sub: "정기 알림 · 추천 도구" },
];

export default async function Home() {
  await ensureData();
  const view = refDate();
  const econ = ["kospi", "kosdaq", "nasdaq", "sp500"].map((id) => compare(findIndicator(id)!, view, "D"));
  const live = await liveSnapshot().catch(() => null);
  const daily: DailyFallback[] = econ.map((c) => ({ id: c.indicator.id as DailyFallback["id"], name: c.indicator.short, price: c.current?.value ?? null, change: c.delta, pct: c.pct, date: c.current?.date ?? null }));
  const [usd, ktb] = ["usdkrw", "ktb3"].map((id) => compare(findIndicator(id)!, view, "D"));
  const ktbD = fmtDelta(ktb.indicator, ktb.delta, ktb.pct);
  const today = todayKST();
  const [, m, d] = today.split("-").map(Number);

  return (
    <div className="home">
      <section className="home-head rise" aria-label="오늘과 검색">
        <p className="home-date">
          <span className="num">
            {m}월 {d}일
          </span>{" "}
          {weekday(today)}요일
        </p>
        <div className="home-actions">
          <form action="/prompts" role="search" className="hh-search">
            <label className="search">
              <span className="sr-only">가이드 검색</span>
              <Icon name="search" size={18} />
              <input type="search" name="q" placeholder="Notion 가이드에서 찾기 (예: 결산, 엑셀)" />
            </label>
          </form>
          <Link href="/builder" className="btn primary">
            <Icon name="spark" size={16} /> 프롬프트 만들기
          </Link>
        </div>
      </section>

      <div className="bento">
        <section className="panel b-todo rise" style={{ "--i": 1 } as React.CSSProperties} aria-labelledby="todo-h">
          <h2 id="todo-h" className="panel-h">
            오늘 할 일
          </h2>
          <TodoPanel />
        </section>

        <section className="panel b-econ rise" style={{ "--i": 2 } as React.CSSProperties} aria-labelledby="ec-h">
          <h2 id="ec-h" className="panel-h with-link">
            시장 한눈에
            <Link href="/briefing" className="btn-link">
              자세히 <Icon name="arrow" size={13} />
            </Link>
          </h2>
          <LiveMarket
            initial={live}
            fallback={daily}
            rowsFallback={[
              { id: "nq_fut", name: "나스닥100 선물", price: null, change: null, pct: null, date: null },
              { id: "es_fut", name: "S&P500 선물", price: null, change: null, pct: null, date: null },
              { id: "usdkrw", name: "원/달러", price: usd.current?.value ?? null, change: usd.delta, pct: usd.pct, date: usd.current?.date ?? null },
            ]}
          >
            <li>
              <span className="ec-name">{ktb.indicator.short}</span>
              {ktb.current ? (
                <>
                  <span className="num">
                    {fmtValue(ktb.indicator, ktb.current.value)}
                    <span className="unit">{unitLabel(ktb.indicator)}</span>
                  </span>
                  <span className={`num ${signClass(ktbD.sign)}`}>{ktbD.main}</span>
                </>
              ) : (
                <span className="ec-na">확인 불가</span>
              )}
            </li>
          </LiveMarket>
          <p className="ec-src">
            지수·선물·환율: 네이버 금융 공개 시세(비공식) · 국고채: 한국은행{ktb.current ? ` ${fmtShort(ktb.current.date)} 기준` : ""}
          </p>
        </section>

        <section className="b-tasks rise" style={{ "--i": 3 } as React.CSSProperties} aria-labelledby="mk-h">
          <h2 id="mk-h" className="section-h">
            바로 만들기 <span>업무를 고르면 빈칸만 채우면 돼요</span>
          </h2>
          <ul className="task-tiles">
            {TASKS.map((t, i) => (
              <li key={t.id} style={{ "--j": i } as React.CSSProperties}>
                <Link href={`/builder?task=${t.id}`} className="tile">
                  <b>{t.name}</b>
                  <span>{t.blurb}</span>
                  <Icon name="arrow" size={15} className="tile-go" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel b-news rise" style={{ "--i": 4 } as React.CSSProperties}>
          <NewsList feed="yna" limit={5} />
        </section>

        <section className="panel b-guide rise" style={{ "--i": 5 } as React.CSSProperties} aria-labelledby="gd-h">
          <h2 id="gd-h" className="panel-h">
            가이드
          </h2>
          <ul className="guide-links">
            {GUIDE.map((g) => (
              <li key={g.href}>
                <Link href={g.href}>
                  <span>
                    <b>{g.title}</b>
                    <span>{g.sub}</span>
                  </span>
                  <Icon name="arrow" size={15} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
