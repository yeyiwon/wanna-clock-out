import { CopyButton } from "@/components/CopyButton";
import { Handoff } from "@/components/Handoff";
import { MOCK_STOCKS, stockName } from "@/lib/registry";
import { ALERT_META, type AlertKey } from "@/lib/settings";
import { getSettings } from "@/lib/server-settings";
import { SettingsForm } from "./SettingsForm";

export const metadata = { title: "설정 · 조간 대사표" };

export default async function SettingsPage() {
  const s = await getSettings();
  const watchNames = s.watchlist.map((c) => stockName(c) ?? c).join(", ") || "[종목명 또는 종목코드]";
  const active = (Object.keys(ALERT_META) as AlertKey[]).filter((k) => s.alerts[k]);
  return (
    <>
      <header className="page-title">
        <h1>개인 설정</h1>
        <p>브리핑에 무엇을, 얼마나 보여줄지 정합니다.</p>
      </header>
      <div className="settings-grid">
        <SettingsForm s={s} stocks={MOCK_STOCKS.map(({ code, name }) => ({ code, name }))} />
        <aside className="tool-aside">
          <h2 className="side-title">ChatGPT 예약 문장</h2>
          <p className="meta">저장된 알림 선택 기준. 복사해 ChatGPT에 보내면 예약 작업으로 등록할 수 있습니다. 등록 후 ChatGPT의 예약 목록에서 확인하세요.</p>
          {active.length === 0 && <p className="meta">선택한 알림이 없습니다.</p>}
          <ul className="plib-list">
            {active.map((k) => {
              const m = ALERT_META[k];
              const text = m.prompt.replace("[종목]", watchNames);
              return (
                <li key={k}>
                  <details>
                    <summary>
                      <span className="kicker">{m.when}</span>
                      <span className="issue-title">{m.label}</span>
                    </summary>
                    <div className="issue-detail">
                      <pre className="code">{text}</pre>
                      <div className="btn-row">
                        <CopyButton text={text} />
                        <Handoff tool="chatgpt" text={text} id={`alert:${k}`} compact />
                      </div>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
          <p className="meta">
            관심 종목이 가상 종목이면 예약 문장에도 가상 이름이 들어갑니다. 실제 알림에는 실제 종목명으로 바꾸세요.
          </p>
        </aside>
      </div>
    </>
  );
}
