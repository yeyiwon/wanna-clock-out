"use client";

import { useStoredRaw, writeStored } from "./useStored";

const KEY = "pfi_intro_done";

/** 처음 열었을 때만 보이는 세 줄 안내 */
export function IntroStrip() {
  const raw = useStoredRaw(KEY);
  if (raw === undefined || raw === "1") return null;
  return (
    <aside className="intro" aria-label="처음 사용 안내">
      <ol>
        <li>
          <b>오늘</b> 할 일과 메모를 적어요
        </li>
        <li>
          <b>AI 도우미</b>에서 업무를 고르면 요청문이 만들어져요
        </li>
        <li>
          <b>브리핑</b>에서 금리·환율 변화와 공식 발표만 확인해요
        </li>
      </ol>
      <button type="button" className="btn ghost" onClick={() => writeStored(KEY, "1")}>
        알겠어요
      </button>
    </aside>
  );
}
