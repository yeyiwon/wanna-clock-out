import Link from "next/link";
import { CopyBlock } from "@/components/CopyBlock";
import { Icon } from "@/components/Icon";
import { fmtShort } from "@/lib/calendar";
import { compare, ensureData, findIndicator, refDate } from "@/lib/data";
import { fmtDelta, fmtValue, signClass, unitLabel } from "@/lib/format";
import { FLOW, SECURITY, START_STEPS, THREE_TOOLS, WANT_TO } from "@/lib/guide";
import { PROMPTS } from "@/lib/prompts";

const QUICK = ["전표", "엑셀 취합", "결산", "현금흐름", "공시", "알림"];

export default async function Home() {
  await ensureData();
  const view = refDate();
  const econ = ["usdkrw", "kospi", "ktb3"].map((id) => compare(findIndicator(id)!, view, "D"));
  const featured = ["b1-merge", "b4-voucher", "b3-issues"].map((id) => PROMPTS.find((p) => p.id === id)!);

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>
            AI 업무 수첩에
            <br />
            오신 걸 환영해요
          </h1>
          <p className="lede">회계·재무 일에 바로 쓰도록 Notion에 정리해 둔 AI 활용법이에요. 찾고, 복사하고, ChatGPT·Claude에 붙여넣기만 하면 돼요.</p>
          <form action="/prompts" className="hero-search" role="search">
            <label className="search big">
              <span className="sr-only">프롬프트 검색</span>
              <svg width="20" height="20" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
                <circle cx="7" cy="7" r="4.5" />
                <path d="M10.5 10.5L14 14" />
              </svg>
              <input type="search" name="q" placeholder="어떤 일을 도와줄까요? 예: 엑셀 취합" />
            </label>
            <button className="btn primary big" type="submit">
              찾기
            </button>
          </form>
          <p className="quick">
            {QUICK.map((q) => (
              <Link key={q} href={`/prompts?q=${encodeURIComponent(q)}`} className="chip-link">
                {q}
              </Link>
            ))}
          </p>
        </div>

        <ol className="steps3" aria-label="처음 3단계">
          {START_STEPS.map((s) => (
            <li key={s.n}>
              <Link href={s.href}>
                <span className="step-n">{s.n}</span>
                <span className="step-text">
                  <b>{s.title}</b>
                  <span>{s.body}</span>
                </span>
                <Icon name="arrow" className="step-go" />
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="block" aria-labelledby="want-h">
        <h2 id="want-h">하고 싶은 일로 찾기</h2>
        <ul className="want">
          {WANT_TO.map((w) => (
            <li key={w.want}>
              <Link href={w.href}>
                <span>{w.want}</span>
                <span className="want-go">
                  {w.go} <Icon name="arrow" size={14} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="block" aria-labelledby="tools-h">
        <h2 id="tools-h">세 도구만 기억하세요</h2>
        <div className="trio">
          {THREE_TOOLS.map((t) => (
            <a key={t.name} href={t.url} target="_blank" rel="noreferrer" className="trio-item">
              <b>
                {t.name} <Icon name="external" size={13} />
              </b>
              <span>{t.role}</span>
            </a>
          ))}
        </div>
        <ol className="flow" aria-label="사용 흐름">
          {FLOW.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ol>
      </section>

      <section className="block" aria-labelledby="fav-h">
        <div className="block-head">
          <h2 id="fav-h">가장 많이 쓰는 문장</h2>
          <Link href="/prompts" className="more">
            전체 {PROMPTS.length}개 보기 <Icon name="arrow" size={14} />
          </Link>
        </div>
        <div className="featured">
          {featured.map((p) => (
            <article key={p.id} className="feat">
              <h3>{p.title}</h3>
              <CopyBlock p={p} compact />
            </article>
          ))}
        </div>
      </section>

      <section className="block econ-mini" aria-labelledby="econ-h">
        <div className="block-head">
          <h2 id="econ-h">경제 한눈에</h2>
          <Link href="/briefing" className="more">
            자세히 <Icon name="arrow" size={14} />
          </Link>
        </div>
        <ul className="econ-row">
          {econ.map((c) => {
            const d = fmtDelta(c.indicator, c.delta, c.pct);
            return (
              <li key={c.indicator.id}>
                <span className="econ-name">{c.indicator.name}</span>
                {c.current ? (
                  <>
                    <span className="econ-val num">
                      {fmtValue(c.indicator, c.current.value)}
                      <span className="unit">{unitLabel(c.indicator)}</span>
                    </span>
                    <span className={`num small ${signClass(d.sign)}`}>
                      전일 대비 {d.main} {d.sub}
                    </span>
                    <span className="dim small">{fmtShort(c.current.date)} 기준 · 한국은행 · 실시간 아님</span>
                  </>
                ) : (
                  <span className="dim small">확인 불가 — {c.avail.message}</span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="block safety" aria-labelledby="safe-h">
        <h2 id="safe-h">꼭 지켜 주세요</h2>
        <ul>
          {SECURITY.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
