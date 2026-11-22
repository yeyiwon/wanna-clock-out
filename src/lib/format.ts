import type { Indicator } from "./types";

const MINUS = "−"; // 표 정렬을 위해 하이픈 대신 진짜 마이너스 기호

export function fmtNum(v: number, decimals: number): string {
  const s = Math.abs(v).toLocaleString("ko-KR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return v < 0 ? MINUS + s : s;
}

export function fmtValue(ind: Indicator, v: number): string {
  return fmtNum(v, ind.decimals);
}

export function unitLabel(ind: Indicator): string {
  return ind.unit === "원/주" ? "원" : ind.unit;
}

/** 금리 변동은 bp, 그 외는 단위 그대로 + 비율 */
export function fmtDelta(ind: Indicator, delta: number | null, pct: number | null): { main: string; sub: string | null; sign: -1 | 0 | 1 } {
  if (delta === null) return { main: "—", sub: null, sign: 0 };
  const sign = (delta > 0 ? 1 : delta < 0 ? -1 : 0) as -1 | 0 | 1;
  const arrow = sign > 0 ? "▲" : sign < 0 ? "▼" : "";
  if (ind.unit === "%") {
    const bp = Math.round(delta * 1000) / 10;
    const bpStr = Number.isInteger(bp) ? String(Math.abs(bp)) : Math.abs(bp).toFixed(1);
    return { main: sign === 0 ? "0bp" : `${arrow}${bpStr}bp`, sub: null, sign };
  }
  const main = sign === 0 ? "0" : `${arrow}${fmtNum(Math.abs(delta), ind.decimals)}`;
  const sub = pct === null ? null : `${pct > 0 ? "+" : pct < 0 ? MINUS : ""}${Math.abs(pct).toFixed(2)}%`;
  return { main, sub, sign };
}

export function signClass(sign: -1 | 0 | 1): string {
  return sign > 0 ? "up" : sign < 0 ? "down" : "flat";
}
