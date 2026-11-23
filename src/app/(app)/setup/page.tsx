import { SubNav } from "@/components/SubNav";
import { StepList } from "@/components/StepList";
import { CHATGPT_SETUP, CLAUDE_SETUP, FIRST_DAY, SNAPSHOT_NOTE } from "@/lib/guide";

export const metadata = { title: "시작 설정 · 퇴근하자" };

export default function SetupPage() {
  return (
    <>
      <header className="page-title">
        <h1>처음 한 번, 개인 설정</h1>
        <p>지침은 AI를 새로 학습시키는 게 아니라 답하는 방식을 정하는 설정이에요. 긴 매뉴얼 전체를 붙여넣을 필요 없어요.</p>
        <p className="source-note">{SNAPSHOT_NOTE}</p>
      </header>
      <SubNav label="설정 대상" items={[{ id: "first", label: "첫날 보안" }, { id: "chatgpt", label: "ChatGPT" }, { id: "claude", label: "Claude" }]} />

      <section className="block" id="first" aria-labelledby="first-h">
        <h2 id="first-h">첫날 보안 설정</h2>
        <StepList steps={[FIRST_DAY]} />
      </section>

      <section className="block" id="chatgpt" aria-labelledby="gpt-h">
        <h2 id="gpt-h">ChatGPT — 리서치·업무 개선 비서</h2>
        <StepList steps={CHATGPT_SETUP} />
      </section>

      <section className="block" id="claude" aria-labelledby="cl-h">
        <h2 id="cl-h">Claude — 엑셀 자동화 설계·검수 도우미</h2>
        <StepList steps={CLAUDE_SETUP} />
      </section>
    </>
  );
}
