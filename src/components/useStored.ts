"use client";

import { useSyncExternalStore } from "react";

// localStorage를 외부 저장소로 구독한다. 반환값:
//   undefined — 서버 렌더·하이드레이션 중 (아직 모름)
//   null      — 값 없음
//   BLOCKED   — 브라우저가 저장소를 막음
export const BLOCKED = "\u0000blocked";
const EVT = "pfi-storage";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVT, cb);
  };
}

export function useStoredRaw(key: string): string | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key);
      } catch {
        return BLOCKED;
      }
    },
    () => undefined,
  );
}

export function writeStored(key: string, value: string | null): boolean {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    window.dispatchEvent(new Event(EVT));
    return true;
  } catch {
    return false;
  }
}

export function parseJSON<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw || raw === BLOCKED) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
