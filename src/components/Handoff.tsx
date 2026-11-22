"use client";

import { useState } from "react";
import { TOOL_INFO, type Tool } from "@/lib/prompts";
import { copyText } from "./copy";
import { Icon } from "./Icon";
import { logUsage } from "./usage";

// API를 쓰지 않고 사용자가 이미 쓰는 Claude·ChatGPT 앱으로 넘긴다.
// 1) 프롬프트를 클립보드에 복사 → 2) 새 탭으로 앱을 연다 (짧은 글은 입력창 미리 채움 시도)
// 미리 채움은 각 서비스가 지원할 때만 동작하므로, 항상 복사본을 함께 준비한다.
const PREFILL_LIMIT = 1800;

export function Handoff({ tool, text, id, compact }: { tool: Tool; text: string; id: string; compact?: boolean }) {
  const info = TOOL_INFO[tool];
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <span className="handoff">
      <button
        type="button"
        className={compact ? "btn ghost" : "btn"}
        onClick={async () => {
          // 팝업 차단을 피하려고 클릭 직후 창을 먼저 연다
          const url = text.length <= PREFILL_LIMIT ? info.prefill(text) : info.url;
          // 'noopener' 옵션을 주면 성공해도 null이 반환되어 차단 여부를 알 수 없으므로 직접 끊는다
          const win = window.open(url, "_blank");
          if (win) win.opener = null;
          const copied = await copyText(text);
          logUsage({ tool, id, at: new Date().toISOString() });
          if (!copied) setMsg("복사 실패 — 본문을 직접 선택해 복사하세요");
          else if (!win) setMsg(`복사됨 · 새 창이 차단되어 ${info.name}를 직접 열어 붙여넣으세요`);
          else setMsg(`복사됨 · ${info.name}에 붙여넣기 (⌘V / Ctrl+V)`);
          setTimeout(() => setMsg(null), 5000);
        }}
      >
        {info.name}로 이어서 <Icon name="external" size={14} />
      </button>
      <span className="meta handoff-msg" aria-live="polite">
        {msg}
      </span>
    </span>
  );
}
