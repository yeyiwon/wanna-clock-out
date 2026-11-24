"use client";

import { useEffect, useSyncExternalStore } from "react";

// 지난번 방문 이후 올라온 소식에만 '새' 표시 — 매일 같은 뉴스가 새것처럼 보이지 않게. 이 브라우저에만 저장.
const KEY = "pfi_seen_news"; // 마지막 방문 시각 (localStorage)
const PREV = "pfi_seen_prev"; // 이번 방문 동안 비교 기준 (sessionStorage)

const read = () => {
  try {
    return sessionStorage.getItem(PREV);
  } catch {
    return null;
  }
};
const noop = () => () => {};

/** 페이지에 한 번 두면 방문 시각을 기록한다 */
export function SeenTracker() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem(PREV) === null) sessionStorage.setItem(PREV, localStorage.getItem(KEY) ?? "");
      localStorage.setItem(KEY, new Date().toISOString());
    } catch {
      /* 저장 차단 */
    }
  }, []);
  return null;
}

export function NewMark({ at }: { at: string }) {
  const prev = useSyncExternalStore(noop, read, () => null);
  if (!prev || !(Date.parse(at) > Date.parse(prev))) return null;
  return <span className="new-mark">새</span>;
}
