"use client";

import { useState } from "react";

/** 사이드바 접기/펴기. 쿠키에 저장해 새로고침해도 깜빡임 없이 유지 */
export function SideCollapse({ initial }: { initial: boolean }) {
  const [collapsed, setCollapsed] = useState(initial);
  return (
    <button
      type="button"
      className="side-collapse"
      aria-label={collapsed ? "메뉴 펼치기" : "메뉴 접기"}
      aria-expanded={!collapsed}
      onClick={() => {
        const next = !collapsed;
        setCollapsed(next);
        document.querySelector(".side")?.classList.toggle("is-collapsed", next);
        document.cookie = `side=${next ? "c" : "o"}; path=/; max-age=${400 * 86400}; samesite=lax`;
      }}
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M10 3.5L5.5 8l4.5 4.5" />
      </svg>
    </button>
  );
}
