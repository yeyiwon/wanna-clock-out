import { cookies } from "next/headers";
import { Icon } from "@/components/Icon";
import { StepList } from "@/components/StepList";
import { ClearLocalData, SettingsPrefs } from "@/components/SettingsPrefs";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CHATGPT_SETUP, CLAUDE_SETUP, FIRST_DAY } from "@/lib/guide";
import { NOTION_PAGES } from "@/lib/prompts";

export const metadata = { title: "설정 · 퇴근하자" };

const LINKS = [
  { name: "ChatGPT", note: "새 대화", href: "https://chatgpt.com/" },
  { name: "Claude", note: "새 대화", href: "https://claude.ai/new" },
  { name: "Notion 가이드", note: "원문 문서", href: NOTION_PAGES.main },
];

export default async function SettingsPage() {
  const t = (await cookies()).get("theme")?.value;
  const mode = t === "light" || t === "dark" ? t : "system";
  return (
    <>
      <header className="page-title">
        <h1>설정</h1>
        <p>자주 여는 곳과 AI 도우미 기본값. 모두 이 기기에만 저장돼요.</p>
      </header>

      <section className="block set-block" aria-labelledby="ln-h">
        <h2 id="ln-h">바로가기</h2>
        <ul className="link-rows">
          {LINKS.map((l) => (
            <li key={l.name}>
              <a href={l.href} target="_blank" rel="noreferrer">
                <b>{l.name}</b>
                <span>{l.note}</span>
                <Icon name="external" size={14} />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="block set-block" aria-labelledby="pf-h">
        <h2 id="pf-h">AI 도우미 기본값</h2>
        <SettingsPrefs />
      </section>

      <section className="block set-block" aria-labelledby="th-h">
        <h2 id="th-h">화면</h2>
        <div className="set-row">
          <span>테마</span>
          <ThemeToggle initial={mode} />
        </div>
      </section>

      <section className="block set-block" aria-labelledby="ai-h">
        <h2 id="ai-h">AI 개인 설정</h2>
        <p className="lede">처음 한 번만 하면 돼요. 이후엔 AI 도우미에서 만든 문장을 붙여넣기만 하면 됩니다.</p>
        <details className="setup-fold">
          <summary>대화를 학습에 쓰지 않게 끄기</summary>
          <StepList steps={[FIRST_DAY]} />
        </details>
        <details className="setup-fold">
          <summary>ChatGPT 개인 지침 넣기</summary>
          <StepList steps={CHATGPT_SETUP} />
        </details>
        <details className="setup-fold">
          <summary>Claude 개인 지침 넣기</summary>
          <StepList steps={CLAUDE_SETUP} />
        </details>
      </section>

      <section className="block set-block" aria-labelledby="dt-h">
        <h2 id="dt-h">내 데이터</h2>
        <p className="lede">할 일·메모·노트는 서버가 아닌 이 브라우저에만 있어요. 다른 기기와 공유되지 않아요.</p>
        <ClearLocalData />
      </section>
    </>
  );
}
