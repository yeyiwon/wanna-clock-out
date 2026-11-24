"use client";

import { looksConfidential } from "@/lib/todo";
import { useStoredRaw, writeStored } from "./useStored";

const KEY = "pfi_memo";

/** 오늘 메모 — 이 브라우저에만 자동 저장 */
export function HomeMemo() {
  const raw = useStoredRaw(KEY);
  const text = typeof raw === "string" ? raw : "";
  const warn = looksConfidential(text);
  return (
    <div className="memo">
      <textarea
        className="input memo-text"
        value={text}
        onChange={(e) => writeStored(KEY, e.target.value.slice(0, 2000))}
        placeholder="통화 메모, 떠오른 생각, 내일 아침 첫 일…"
        aria-label="메모"
      />
      {warn && <p className="b-warn">{warn}처럼 보이는 내용이 있어요. 회사 기밀은 적지 마세요.</p>}
    </div>
  );
}
