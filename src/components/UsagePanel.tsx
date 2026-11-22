"use client";

import { useMemo } from "react";
import { USAGE_KEY, type HandoffLog } from "./usage";
import { BLOCKED, parseJSON, useStoredRaw, writeStored } from "./useStored";

export function UsagePanel() {
  const raw = useStoredRaw(USAGE_KEY);
  const logs = useMemo(() => (raw === undefined ? null : parseJSON<HandoffLog[]>(raw, [])), [raw]);
  const thisMonth = new Date().toISOString().slice(0, 7);
  const n = (f: (l: HandoffLog) => boolean) => (logs === null ? "…" : logs.filter(f).length);
  return (
    <>
      <table className="ledger wp usage">
        <tbody>
          <tr>
            <td>AI API 호출 비용</td>
            <td className="r num">0원</td>
            <td className="meta">API 미연결 — 호출 자체가 없음</td>
          </tr>
          <tr>
            <td>Claude로 넘긴 횟수</td>
            <td className="r num">{n((l) => l.tool === "claude")}</td>
            <td className="meta">이 브라우저 기록 · 구독 요금에 포함</td>
          </tr>
          <tr>
            <td>ChatGPT로 넘긴 횟수</td>
            <td className="r num">{n((l) => l.tool === "chatgpt")}</td>
            <td className="meta">이 브라우저 기록 · 구독 요금에 포함</td>
          </tr>
          <tr>
            <td>이번 달</td>
            <td className="r num">{n((l) => l.at.slice(0, 7) === thisMonth)}</td>
            <td className="meta">
              <button
                type="button"
                className="linklike"
                onClick={() => {
                  if (confirm("이 브라우저의 사용 기록을 지울까요?")) writeStored(USAGE_KEY, null);
                }}
              >
                기록 지우기
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      {raw === BLOCKED && <p className="note warn">브라우저가 저장소를 막고 있어 사용 횟수를 기록할 수 없습니다.</p>}
    </>
  );
}
