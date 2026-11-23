import { SubNav } from "@/components/SubNav";
import { CopyBlock } from "@/components/CopyBlock";
import { Icon } from "@/components/Icon";
import { ALERT_SETUP_ORDER, BEFORE_AUTOMATION, RECOMMENDED_TOOLS, SNAPSHOT_NOTE } from "@/lib/guide";
import { PROMPTS } from "@/lib/prompts";

export const metadata = { title: "자동화 가이드 · 퇴근하자" };

const byGroup = (g: string) => PROMPTS.filter((p) => p.group === g);
const P = (id: string) => PROMPTS.find((p) => p.id === id)!;

export default function AutomationPage() {
  return (
    <>
      <header className="page-title">
        <h1>AI 자동화 가이드</h1>
        <p>처음엔 ① 개인 설정 → ② 템플릿 하나 실행 → ③ 필요하면 자동화, 이 순서만 지키면 돼요.</p>
        <p className="source-note">{SNAPSHOT_NOTE}</p>
      </header>
      <SubNav label="자동화 가이드 목차" items={[{ id: "alerts", label: "정기 알림" }, { id: "notion", label: "Notion 기록" }, { id: "deep", label: "심화 예제" }, { id: "tools", label: "추천 도구" }, { id: "check", label: "적용 전 확인" }]} />

      <section className="block" id="alerts" aria-labelledby="al-h">
        <h2 id="al-h">정기 알림 (ChatGPT 예약 작업)</h2>
        <ol className="order">
          {ALERT_SETUP_ORDER.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p className="hint-note">자동 알림과 Notion 자동 저장은 별개예요. 예약 결과가 Notion에 저절로 쌓이지는 않아요.</p>
        <div className="stack">
          {byGroup("정기 알림").map((p) => (
            <article key={p.id} className="feat">
              <h3>{p.title}</h3>
              <CopyBlock p={p} compact />
            </article>
          ))}
        </div>
      </section>

      <section className="block" id="notion" aria-labelledby="no-h">
        <h2 id="no-h">Notion 이슈 라이브러리</h2>
        <p className="dim">Notion 연결과 쓰기 권한이 있을 때만 실제로 만들어져요. 안 되면 아래 정리 문장으로 손으로 저장해요.</p>
        <div className="stack">
          {["n-library", "n-autolog", "n-format"].map((id) => (
            <article key={id} className="feat">
              <h3>{P(id).title}</h3>
              <CopyBlock p={P(id)} compact />
            </article>
          ))}
        </div>
      </section>

      <section className="block" id="deep" aria-labelledby="dp-h">
        <h2 id="dp-h">심화 예제 — 가상 데이터로 설계·연습</h2>
        <p className="dim">회사 안에서 검토할 복잡한 업무를 가상 데이터로 먼저 설계해 봐요. 각 문장 아래 검수할 것을 꼭 확인하세요.</p>
        <div className="stack">
          {byGroup("심화 예제").map((p) => (
            <article key={p.id} className="feat">
              <h3>{p.title}</h3>
              <CopyBlock p={p} compact />
            </article>
          ))}
        </div>
      </section>

      <section className="block" id="tools" aria-labelledby="tl-h">
        <h2 id="tl-h">추천 도구</h2>
        <ul className="toollist">
          {RECOMMENDED_TOOLS.map((t) => (
            <li key={t.name}>
              <div>
                <b>{t.name}</b>
                <span>{t.when}</span>
                <span className="dim small">{t.note}</span>
              </div>
              <a className="btn ghost" href={t.url} target="_blank" rel="noreferrer">
                공식 안내 <Icon name="external" size={13} />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="block" id="check" aria-labelledby="ck-h">
        <h2 id="ck-h">실무에 적용하기 전에</h2>
        <ul className="checks-q">
          {BEFORE_AUTOMATION.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ul>
        <p className="hint-note">추천 순서: 회사 승인 환경의 Excel·Power Query 기본 기능 → 필요하면 승인된 로컬 자동화 → 최종 검수 후 ERP 입력.</p>
      </section>
    </>
  );
}
