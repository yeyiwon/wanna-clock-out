// 이 기기(브라우저)에서 Claude·ChatGPT로 넘긴 횟수 기록. 서버로 전송하지 않는다.
import { writeStored } from "./useStored";

export const USAGE_KEY = "pfi_handoffs";

export interface HandoffLog {
  tool: "claude" | "chatgpt";
  id: string;
  at: string;
}

export function logUsage(entry: HandoffLog) {
  let list: HandoffLog[] = [];
  try {
    const v = JSON.parse(localStorage.getItem(USAGE_KEY) ?? "[]");
    if (Array.isArray(v)) list = v;
  } catch {
    /* 저장소 차단 시 기록 생략 */
  }
  list.push(entry);
  writeStored(USAGE_KEY, JSON.stringify(list.slice(-500)));
}
