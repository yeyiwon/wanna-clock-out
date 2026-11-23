"use client";

import { useState } from "react";

type Mode = "system" | "light" | "dark";
const NEXT: Record<Mode, Mode> = { system: "light", light: "dark", dark: "system" };
const LABEL: Record<Mode, string> = { system: "자동", light: "라이트", dark: "다크" };

/** 테마 전환: 자동(기기 설정) → 라이트 → 다크. 쿠키에 저장해 새로고침해도 깜빡임 없이 유지 */
export function ThemeToggle({ initial }: { initial: Mode }) {
  const [mode, setMode] = useState<Mode>(initial);
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={`화면 테마: ${LABEL[mode]}. 눌러서 ${LABEL[NEXT[mode]]}로 바꾸기`}
      onClick={() => {
        const next = NEXT[mode];
        setMode(next);
        if (next === "system") document.documentElement.removeAttribute("data-theme");
        else document.documentElement.setAttribute("data-theme", next);
        document.cookie = `theme=${next}; path=/; max-age=${400 * 86400}; samesite=lax`;
      }}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        {mode === "dark" ? (
          <path d="M13 9.5A5.5 5.5 0 0 1 6.5 3a5.5 5.5 0 1 0 6.5 6.5z" />
        ) : mode === "light" ? (
          <>
            <circle cx="8" cy="8" r="3" />
            <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" />
          </>
        ) : (
          <>
            <circle cx="8" cy="8" r="5.5" />
            <path d="M8 2.5v11A5.5 5.5 0 0 0 8 2.5z" fill="currentColor" />
          </>
        )}
      </svg>
      <span>{LABEL[mode]}</span>
    </button>
  );
}
