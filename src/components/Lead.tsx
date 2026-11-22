import { fmtDate, fmtStamp } from "@/lib/calendar";
import { compare, type LeadItem } from "@/lib/data";
import { fmtDelta, fmtValue, signClass, unitLabel } from "@/lib/format";
import { indicatorRecord, issueRecord } from "@/lib/record";
import { SOURCES } from "@/lib/registry";
import { FIELD_LABEL, ISSUE_STATE_LABEL, PERIOD_LABEL, type Period } from "@/lib/types";
import { CopyButton } from "./CopyButton";
import { Handoff } from "./Handoff";
import { Sparkline } from "./Sparkline";
import { Tick } from "./Tick";

const IMP = ["", "보통", "중요", "매우 중요"];

export function LeadEntry({ item, n, view }: { item: LeadItem; n: number; view: string }) {
  if (item.kind === "indicator") return <IndicatorLead item={item} n={n} view={view} />;
  const { issue, state, latest } = item;
  const ask = `아래 공개 이슈가 상장사 재무팀 실무에 주는 영향을 정리해줘. 확정/예정/추측을 구분하고 공식 원문을 먼저 확인해줘.\n\n제목: ${issue.title}\n발표: ${issue.sourceName}, ${issue.publishedAt.slice(0, 10)}${issue.effectiveDate ? `\n시행·예정일: ${issue.effectiveDate}` : ""}\n요약: ${issue.summary}`;
  return (
    <li className="lead">
      <details>
        <summary>
          <span className="lead-n num" aria-hidden>
            {n}
          </span>
          <span className="lead-body">
            <span className="lead-tags">
              <span className="kicker">{FIELD_LABEL[issue.field]}</span>
              <span className={`tag ${state}`}>{ISSUE_STATE_LABEL[state]}</span>
              <span className="tag">{issue.kind}</span>
              <span className="meta">{IMP[item.importance]}</span>
            </span>
            <span className="lead-title">{issue.title}</span>
            <span className="lead-line">{state === "new" ? issue.summary : `갱신: ${latest}`}</span>
            <span className="lead-src meta">
              {issue.sourceName} · 발표 {fmtStamp(issue.publishedAt)}
              {issue.effectiveDate && ` · 시행·예정 ${fmtDate(issue.effectiveDate, false)}`}
            </span>
          </span>
          <span className="lead-more" aria-hidden>
            +
          </span>
        </summary>
        <div className="lead-detail">
          <dl className="kv">
            <dt>요약</dt>
            <dd>{issue.summary}</dd>
            <dt>경과</dt>
            <dd>
              <ol className="timeline">
                {issue.updates
                  .filter((u) => u.date <= view)
                  .map((u) => (
                    <li key={u.date + u.note}>
                      <span className="num">{u.date.slice(5).replace("-", "/")}</span> {u.note}
                    </li>
                  ))}
              </ol>
            </dd>
            <dt>확인할 일</dt>
            <dd>{issue.todo}</dd>
            <dt>원문</dt>
            <dd>
              <a href={issue.sourceUrl} target="_blank" rel="noreferrer">
                {issue.sourceName} 홈페이지 ↗
              </a>{" "}
              <span className="meta">가상 이슈라 개별 원문 링크는 없습니다</span>
            </dd>
          </dl>
          <div className="btn-row">
            <CopyButton text={issueRecord(issue, view)} label="Notion 기록 형식 복사" />
            <Handoff tool="chatgpt" text={ask} id={`lead:${issue.id}`} compact />
          </div>
        </div>
      </details>
    </li>
  );
}

function IndicatorLead({ item, n, view }: { item: Extract<LeadItem, { kind: "indicator" }>; n: number; view: string }) {
  const c = item.cmp;
  const ind = c.indicator;
  const d = fmtDelta(ind, c.delta, c.pct);
  const src = SOURCES[ind.sourceId];
  const rows = (["D", "W", "M"] as Period[]).map((p) => ({ p, c: p === "D" ? c : compare(ind, view, p) }));
  return (
    <li className="lead">
      <details>
        <summary>
          <span className="lead-n num" aria-hidden>
            {n}
          </span>
          <span className="lead-body">
            <span className="lead-tags">
              <span className="kicker">{FIELD_LABEL[ind.field]}</span>
              {c.extreme && <span className="tag new">{c.extreme}</span>}
              <span className="meta">{IMP[item.importance]}</span>
            </span>
            <span className="lead-title">
              {ind.name}
              {ind.stockCode && <span className="meta"> {ind.stockCode}</span>}
            </span>
            <span className="lead-figure">
              <span className="num lead-value">
                {c.current ? fmtValue(ind, c.current.value) : "—"}
                <small>{unitLabel(ind)}</small>
              </span>
              <span className={`num lead-delta ${signClass(d.sign)}`}>
                {d.main}
                {d.sub && <small> {d.sub}</small>}
              </span>
              <span className="meta">전일 대비</span>
            </span>
            <span className="lead-src meta">
              {src.name} · 기준일 {c.current && fmtDate(c.current.date)} <Tick status={c.avail.display} hideText />
            </span>
          </span>
          <span className="lead-more" aria-hidden>
            +
          </span>
        </summary>
        <div className="lead-detail">
          <div className="table-scroll">
            <table className="ledger wp">
              <thead>
                <tr>
                  <th>비교</th>
                  <th className="r">전기</th>
                  <th className="r">당기</th>
                  <th className="r">차이</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ p, c: rc }) => {
                  const rd = fmtDelta(ind, rc.delta, rc.pct);
                  return (
                    <tr key={p}>
                      <td>
                        {PERIOD_LABEL[p]} <span className="meta num">{rc.prior?.date.slice(5).replace("-", "/")}</span>
                      </td>
                      <td className="r num">{rc.prior ? fmtValue(ind, rc.prior.value) : "—"}</td>
                      <td className="r num">{rc.current ? fmtValue(ind, rc.current.value) : "—"}</td>
                      <td className={`r num ${signClass(rd.sign)}`}>
                        {rd.main}
                        {rd.sub && <span className="meta"> {rd.sub}</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="lead-spark">
            <Sparkline values={c.spark} width={240} height={44} label={`${ind.name} 최근 30영업일 추세`} />
            <span className="meta">최근 30영업일 · {src.dataset}</span>
          </div>
          <div className="btn-row">
            <CopyButton text={indicatorRecord(c, view)} label="Notion 기록 형식 복사" />
          </div>
        </div>
      </details>
    </li>
  );
}
