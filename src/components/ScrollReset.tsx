"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** 메뉴로 다른 화면에 가면 맨 위에서 시작 (부드러운 스크롤·여백 때문에 중간에 멈추던 문제 방지) */
export function ScrollReset() {
  const path = usePathname();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [path]);
  return null;
}
