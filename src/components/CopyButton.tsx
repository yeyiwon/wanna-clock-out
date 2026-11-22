"use client";

import { useState } from "react";
import { copyText } from "./copy";

export function CopyButton({ text, label = "복사", className = "btn quiet" }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={async () => {
          const ok = await copyText(text);
          setState(ok ? "ok" : "fail");
          setTimeout(() => setState("idle"), 2400);
        }}
      >
        {state === "ok" ? "복사됨 ✓" : state === "fail" ? "복사 실패" : label}
      </button>
      <span className="sr-only" aria-live="polite">
        {state === "ok" ? "클립보드에 복사했습니다" : state === "fail" ? "복사하지 못했습니다. 직접 선택해 복사하세요" : ""}
      </span>
    </>
  );
}
