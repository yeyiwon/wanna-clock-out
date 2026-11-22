import { fmtKST } from "@/lib/calendar";
import type { StripCell } from "@/lib/strip";
import { Sparkline } from "./Sparkline";
import { Tick } from "./Tick";

const sign = (s: -1 | 0 | 1) => (s > 0 ? "up" : s < 0 ? "down" : "flat");

/** 상단 시장 스트립: 한 줄 괘선 띠. 수집이 늦은 값은 흐리게 하고 기준일을 그대로 보여준다 */
export function MarketStrip({ cells }: { cells: StripCell[] }) {
  return (
    <section className="strip" aria-label="주요 지표, 전일 대비">
      <ul className="strip-row">
        {cells.map((c) => (
          <li key={c.id} className={c.stale ? "cell stale" : "cell"}>
            <span className="cell-top">
              <span className="cell-label">{c.label}</span>
              <Tick status={c.status} hideText />
            </span>
            <span className="cell-value num">
              {c.value}
              <span className="unit">{c.unit}</span>
            </span>
            <span className={`cell-delta num ${sign(c.sign)}`}>
              {c.delta}
              {c.sub && <span className="cell-sub"> {c.sub}</span>}
            </span>
            <span className="cell-foot">
              <span className="cell-asof num" title={`${c.note}${c.fetchedAt ? ` · 수집 ${fmtKST(c.fetchedAt)}` : ""}`}>
                {c.stale ? `${c.asOf} · ${c.status === "failed" ? "직전 수집분" : "지연"}` : c.asOf}
              </span>
              <Sparkline values={c.spark} width={64} height={18} label={`${c.label} 추세`} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
