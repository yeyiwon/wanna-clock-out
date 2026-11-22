import { fmtShort } from "@/lib/calendar";
import { importanceOfRatio, type Comparison } from "@/lib/data";
import { fmtDelta, fmtValue, signClass, unitLabel } from "@/lib/format";
import { FIELD_LABEL, PERIOD_LABEL, STATUS_LABEL, type Field, type Period } from "@/lib/types";
import { Sparkline } from "./Sparkline";
import { Tick } from "./Tick";

const ORDER: Field[] = ["fx", "rates", "equity"];

/** 조서형 지표표. full=true 이면 전기 값·판단 열까지 보여준다 (변화 추적 화면) */
export function LedgerTable({ rows, period, full }: { rows: Comparison[]; period: Period; full?: boolean }) {
  const groups = ORDER.map((f) => ({ f, rows: rows.filter((r) => r.indicator.field === f) })).filter((g) => g.rows.length);
  const cols = full ? 7 : 4;
  return (
    <div className="table-scroll">
      <table className={`ledger ${full ? "full" : "brief"}`}>
        <caption className="sr-only">지표별 {PERIOD_LABEL[period]} 대비 변화</caption>
        <thead>
          <tr>
            <th>항목</th>
            {full && <th className="r">전기</th>}
            <th className="r">당기</th>
            <th className="r">{PERIOD_LABEL[period]} 대비</th>
            {full && <th className="r">추세</th>}
            {full && <th>판단</th>}
            <th>
              <span className="sr-only">수집 상태</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => (
            <Group key={g.f} label={g.f === "equity" ? "증시·관심종목" : FIELD_LABEL[g.f]} rows={g.rows} full={full} cols={cols} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Group({ label, rows, full, cols }: { label: string; rows: Comparison[]; full?: boolean; cols: number }) {
  return (
    <>
      <tr className="group">
        <td colSpan={cols}>{label}</td>
      </tr>
      {rows.map((c) => {
        const ind = c.indicator;
        const d = fmtDelta(ind, c.delta, c.pct);
        const imp = importanceOfRatio(c.ratio);
        return (
          <tr key={ind.id} className={c.avail.stale ? "stale" : undefined}>
            <td>
              <span className="row-name">{ind.name}</span>
              <span className="meta num row-sub">
                {c.current ? `${fmtShort(c.current.date)} 기준` : "자료 없음"}
                {c.avail.stale && ` · ${STATUS_LABEL[c.avail.status]}, 직전 수집분`}
              </span>
            </td>
            {full && (
              <td className="r num val">
                {c.prior ? fmtValue(ind, c.prior.value) : "—"}
                <span className="meta row-sub">{c.prior && fmtShort(c.prior.date)}</span>
              </td>
            )}
            <td className="r num val">
              {c.current ? fmtValue(ind, c.current.value) : "—"}
              <span className="unit">{unitLabel(ind)}</span>
            </td>
            <td className={`r num ${signClass(d.sign)}`}>
              {d.main}
              {d.sub && <span className="row-sub">{d.sub}</span>}
            </td>
            {full && (
              <td className="r spark-cell">
                <Sparkline values={c.spark} label={`${ind.name} 추세`} />
              </td>
            )}
            {full && <td>{imp >= 2 ? <span className="tag new">중요</span> : imp === 1 ? <span className="tag">확인</span> : <span className="meta">—</span>}</td>}
            <td className="tick-cell">
              <Tick status={c.avail.display} hideText />
            </td>
          </tr>
        );
      })}
    </>
  );
}
