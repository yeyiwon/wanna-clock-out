import { NOTION_PAGES, displayText, type PromptEntry } from "@/lib/prompts";
import { CopyButton } from "./CopyButton";
import { Handoff } from "./Handoff";
import { Icon } from "./Icon";

/** 복사해서 바로 쓰는 문장 상자: 본문 + 복사 + 해당 AI로 이어서 + Notion 원문 */
export function CopyBlock({ p, compact }: { p: PromptEntry; compact?: boolean }) {
  return (
    <div className={compact ? "copyblock compact" : "copyblock"}>
      <pre className="copyblock-text" tabIndex={0} aria-label={`${p.title} 문장`}>
        {displayText(p.text)}
      </pre>
      <div className="copyblock-actions">
        <CopyButton text={p.text} label="복사" className="btn primary" icon />
        <Handoff tool={p.tool} text={p.text} compact />
        <a className="btn-link" href={NOTION_PAGES[p.page]} target="_blank" rel="noreferrer">
          Notion 원문 <Icon name="external" size={13} />
        </a>
      </div>
      {p.check && <p className="copyblock-check">검수할 것 — {p.check}</p>}
    </div>
  );
}
