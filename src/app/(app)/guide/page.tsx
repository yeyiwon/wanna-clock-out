import Link from "next/link";
import { Icon } from "@/components/Icon";
import { HABITS, SNAPSHOT_NOTE, THREE_TOOLS, WANT_TO } from "@/lib/guide";
import { NOTION_PAGES } from "@/lib/prompts";

export const metadata = { title: "가이드 · AI 업무 수첩" };

const SECTIONS = [
  { href: "/setup", title: "시작 설정", body: "ChatGPT·Claude 개인 설정 지침 복사" },
  { href: "/prompts", title: "프롬프트 모음", body: "BEST 6 · 심화 예제 · 정기 알림 검색" },
  { href: "/automation", title: "자동화 가이드", body: "정기 알림 · Notion 기록 · 추천 도구" },
];

export default function GuidePage() {
  return (
    <>
      <header className="page-title">
        <h1>Notion 가이드</h1>
        <p>개인 Notion에 정리한 회계·재무 AI 활용 매뉴얼을 보기 좋게 옮겨 두었어요. 원본은 Notion이에요.</p>
        <p className="source-note">
          {SNAPSHOT_NOTE} ·{" "}
          <a href={NOTION_PAGES.main} target="_blank" rel="noreferrer">
            Notion 원문
          </a>
        </p>
      </header>

      <ol className="steps3 wide" aria-label="가이드 구성">
        {SECTIONS.map((s, i) => (
          <li key={s.href}>
            <Link href={s.href}>
              <span className="step-n">{i + 1}</span>
              <span className="step-text">
                <b>{s.title}</b>
                <span>{s.body}</span>
              </span>
              <Icon name="arrow" className="step-go" />
            </Link>
          </li>
        ))}
      </ol>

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
      </section>

      <section className="block" aria-labelledby="habit-h">
        <h2 id="habit-h">더 잘 쓰는 습관</h2>
        <ul className="bullets">
          {HABITS.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
