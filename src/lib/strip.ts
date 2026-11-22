import { fmtShort } from "./calendar";
import type { Comparison } from "./data";
import { fmtDelta, fmtValue, unitLabel } from "./format";
import type { RunStatus } from "./types";

export interface StripCell {
  id: string;
  label: string;
  value: string;
  unit: string;
  delta: string;
  sub: string | null;
  sign: -1 | 0 | 1;
  spark: number[];
  status: RunStatus;
  stale: boolean;
  asOf: string;
  fetchedAt: string | null;
  note: string;
}

export function toStrip(rows: Comparison[]): StripCell[] {
  return rows.map((c) => {
    const ind = c.indicator;
    const d = fmtDelta(ind, c.delta, c.pct);
    return {
      id: ind.id,
      label: ind.short,
      value: c.current ? fmtValue(ind, c.current.value) : "—",
      unit: c.current ? unitLabel(ind) : "",
      delta: c.current ? d.main : "확인 불가",
      sub: d.sub,
      sign: d.sign,
      spark: c.spark,
      status: c.avail.display,
      stale: c.avail.stale,
      asOf: c.current ? `${fmtShort(c.current.date)} 기준` : "값 없음",
      fetchedAt: c.avail.fetchedAt,
      note: c.avail.message,
    };
  });
}
