import Link from "next/link";
import { HomeMemo } from "@/components/HomeMemo";
import { Icon } from "@/components/Icon";
import { IntroStrip } from "@/components/IntroStrip";
import { TodoPanel } from "@/components/TodoPanel";
import { TASKS } from "@/lib/builder";
import { weekday } from "@/lib/calendar";
import { todayKST } from "@/lib/todo";

export default function Home() {
  const today = todayKST();
  const [, m, d] = today.split("-").map(Number);

  return (
    <div className="home">
      <header className="home-head">
        <h1 className="home-date">
          <span className="num">
            {m}월 {d}일
          </span>{" "}
          {weekday(today)}요일
        </h1>
      </header>

      <IntroStrip />

      <div className="today-grid">
        <section className="panel b-todo" aria-labelledby="todo-h">
          <h2 id="todo-h" className="panel-h">
            할 일
          </h2>
          <TodoPanel />
        </section>

        <div className="today-side">
          <section aria-labelledby="memo-h">
            <h2 id="memo-h" className="side-title">
              메모
            </h2>
            <HomeMemo />
          </section>

          <section aria-labelledby="ai-h">
            <h2 id="ai-h" className="side-title">
              AI에게 요청하기
            </h2>
            <ul className="ask-list">
              {TASKS.map((t) => (
                <li key={t.id}>
                  <Link href={`/builder?task=${t.id}`}>
                    <b>{t.name}</b>
                    <span>{t.blurb}</span>
                    <Icon name="arrow" size={14} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
