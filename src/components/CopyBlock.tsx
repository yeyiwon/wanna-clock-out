"use client";

import { useState } from "react";
import { NOTION_PAGES, type PromptEntry } from "@/lib/prompts";
import { CopyButton } from "./CopyButton";
import { Handoff } from "./Handoff";
import { Icon } from "./Icon";
import { PromptView } from "./PromptView";

/** 복사해서 바로 쓰는 문장 상자: 해부 보기 + 복사 + 해당 AI로 이어서 + Notion 원문 */
export function CopyBlock({ p, compact }: { p: PromptEntry; compact?: boolean }) {
  const [sweep, setSweep] = useState(0);
  const done = (ok: boolean) => ok && setSweep((n) => n + 1);
  return (
    <div className={compact ? "copyblock compact" : "copyblock"}>
      <PromptView text={p.text} label={`${p.title} 문장`} sweep={sweep} />
      <div className="copyblock-actions">
        <CopyButton text={p.text} label="복사" className="btn primary" icon onDone={done} />
        <Handoff tool={p.tool} text={p.text} compact onDone={done} />
        <a className="btn-link" href={NOTION_PAGES[p.page]} target="_blank" rel="noreferrer">
          Notion 원문 <Icon name="external" size={13} />
        </a>
      </div>
      {p.check && <p className="copyblock-check">검수할 것 — {p.check}</p>}
    </div>
  );
}
