"use client";

import { useState } from "react";
import { TOOL_INFO, type Tool } from "@/lib/prompts";
import { copyText } from "./copy";
import { Icon } from "./Icon";
import { petSay } from "./pet-bus";

// API 없이 이미 쓰는 ChatGPT·Claude 앱으로 넘긴다.
// 입력 내용을 URL에 싣지 않는다: 클립보드에 복사한 뒤 앱 첫 화면만 새 탭으로 연다.
export function Handoff({ tool, text, compact, label, onDone }: { tool: Tool; text: string; id?: string; compact?: boolean; label?: string; onDone?: (ok: boolean) => void }) {
  const info = TOOL_INFO[tool];
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <span className="handoff">
      <button
        type="button"
        className={compact ? "btn ghost" : "btn"}
        onClick={async () => {
          // 팝업 차단을 피하려고 클릭 직후 창을 먼저 연다. 'noopener'를 주면 차단 여부를 알 수 없어 직접 끊는다
          const win = window.open(info.url, "_blank");
          if (win) win.opener = null;
          const copied = await copyText(text);
          onDone?.(copied);
          if (!copied) {
            setMsg("복사 실패 — 글을 직접 선택해 복사하세요");
            petSay("worry", "복사가 막혔어요. 글을 직접 선택해 주세요.", 4000);
          } else {
            setMsg(win ? `복사됨 · ${info.name} 입력창에 붙여넣기 (⌘V / Ctrl+V)` : `복사됨 · 새 창이 막혀 ${info.name}를 직접 열어 주세요`);
            petSay("happy", `${info.name}에 붙여넣으면 돼요!`, 3200);
          }
          setTimeout(() => setMsg(null), 5000);
        }}
      >
        {label ?? `${info.name}로 이어서`} <Icon name="external" size={14} />
      </button>
      <span className="handoff-msg" aria-live="polite">
        {msg}
      </span>
    </span>
  );
}
