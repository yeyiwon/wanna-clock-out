import Link from "next/link";
import { Icon } from "@/components/Icon";
import { HABITS, SNAPSHOT_NOTE, THREE_TOOLS, WANT_TO } from "@/lib/guide";
import { NOTION_PAGES } from "@/lib/prompts";

export const metadata = { title: "가이드 · 퇴근하자" };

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

      <section className="block" aria-labelledby="ver-h">
        <h2 id="ver-h">이 내용을 어떻게 검증했나요</h2>
        <ul className="verify-list">
          <li>웹의 프롬프트 27개를 Notion 원본과 한 줄씩 대조 — 원문 그대로 (1개는 Notion의 짧은 요청 문구를 문장으로 옮긴 것으로 제목에 표시)</li>
          <li>
            메뉴 경로·기능 설명을 공식 문서와 대조 (2026-11-23):{" "}
            <a href="https://help.openai.com/en/articles/8096356-chatgpt-custom-instructions" target="_blank" rel="noreferrer">ChatGPT 지침</a>,{" "}
            <a href="https://help.openai.com/en/articles/10291617-tasks-in-chatgpt" target="_blank" rel="noreferrer">예약 작업</a>,{" "}
            <a href="https://help.openai.com/en/articles/20001066-skills-in-chatgpt" target="_blank" rel="noreferrer">ChatGPT Skills</a>,{" "}
            <a href="https://support.claude.com/en/articles/12512180-use-skills-in-claude" target="_blank" rel="noreferrer">Claude Skills</a>,{" "}
            <a href="https://help.openai.com/en/articles/7730893-data-controls-in-chatgpt" target="_blank" rel="noreferrer">ChatGPT 데이터 제어</a>,{" "}
            <a href="https://privacy.claude.com/en/articles/12109829-how-do-i-change-my-model-improvement-privacy-settings" target="_blank" rel="noreferrer">Claude 학습 설정</a>
          </li>
          <li>그 결과 바로잡은 것: ChatGPT Skills는 회사·기관용 요금제 전용, 예약 작업은 Plus 5개·무료 3개 제한</li>
          <li>재무 관점에서 보강한 것: 학습 끄기, AI 숫자 Excel 재계산, 전표 검사에 감사 전표 테스트(JET) 항목, 회계기준 알림에 한국회계기준원·금감원 질의회신</li>
          <li>프롬프트 제조기 결과는 ‘좋은 프롬프트 체크’ 8항목(역할·가상 데이터·보안·검산·숫자 재계산·형식·사실/추정·빈칸)을 10개 작업 × ChatGPT·Claude 모두 자동 테스트로 통과</li>
        </ul>
        <p className="hint-note">그래도 AI 답변 자체는 틀릴 수 있어요. 숫자는 Excel로, 기준서·법령은 원문으로 한 번 더 확인하세요.</p>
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
