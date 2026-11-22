"use client";

import { useState } from "react";
import { copyText } from "./copy";
import { Icon } from "./Icon";
import { earn, type Earn } from "./dragon-store";
import { petSay } from "./pet-bus";

export function CopyButton({ text, label = "복사", className = "btn ghost", icon, earnKind = "copy" }: { text: string; label?: string; className?: string; icon?: boolean; earnKind?: Earn }) {
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={async () => {
          const ok = await copyText(text);
          setState(ok ? "ok" : "fail");
          if (ok) petSay("happy", earn(earnKind) ? "복사 완료! 그리고… 저 한 뼘 자랐어요!" : "복사했어요! 간식 하나 고마워요.");
          else petSay("worry", "복사가 막혔어요. 글을 직접 선택해 복사해 주세요.", 4000);
          setTimeout(() => setState("idle"), 2400);
        }}
      >
        {icon && <Icon name={state === "ok" ? "check" : "copy"} size={14} />}
        {state === "ok" ? "복사됨" : state === "fail" ? "복사 실패 — 직접 선택하세요" : label}
      </button>
      <span className="sr-only" aria-live="polite">
        {state === "ok" ? "클립보드에 복사했습니다" : state === "fail" ? "복사하지 못했습니다. 직접 선택해 복사하세요" : ""}
      </span>
    </>
  );
}
