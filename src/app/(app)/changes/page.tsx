import Link from "next/link";
import { LedgerTable } from "@/components/LedgerTable";
import { fmtDate, fmtShort } from "@/lib/calendar";
import { allIssues, compare, earliestDate, ensureData, indicatorsFor, issueState, issuesFor, priorDate, refDate, resolveViewDate } from "@/lib/data";
import { getSettings } from "@/lib/server-settings";
import { FIELD_LABEL, ISSUE_STATE_LABEL, PERIOD_LABEL, type Field, type Issue, type IssueState, type Period } from "@/lib/types";

export const metadata = { title: "변화 추적 · 조간 대사표" };

type SP = { p?: string; date?: string; q?: string; field?: string; from?: string; to?: string };

export default async function ChangesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  await ensureData();
  const settings = await getSettings();
  const period: Period = sp.p === "W" || sp.p === "M" || sp.p === "D" ? sp.p : settings.compareDefault;
  const view = resolveViewDate(sp.date);
  const windowStart = priorDate(view, period);
  const rows = indicatorsFor(settings).map((i) => compare(i, view, period));

  const visible = issuesFor(settings, view);
  const buckets: Record<IssueState, Issue[]> = { new: [], ongoing: [], closed: [] };
  for (const i of visible) {
    const st = issueState(i, view, windowStart);
    if (st === "closed" && i.closedAt! < windowStart) continue; // 기간 이전에 끝난 이슈는 제외
    buckets[st].push(i);
  }

  const qs = (over: Partial<SP>) => {
    const u = new URLSearchParams();
    const merged = { p: period, date: sp.date, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) u.set(k, v);
    return `/changes?${u.toString()}`;
  };

  // 과거 기록 검색 (관심 분야 설정과 무관하게 전체 기록에서 찾는다)
  const searching = Boolean(sp.q || sp.field || sp.from || sp.to);
  const q = (sp.q ?? "").trim().toLowerCase();
  const results = searching
    ? allIssues()
        .filter((i) => i.firstSeen <= refDate())
        .filter((i) => !sp.field || i.field === sp.field)
        .filter((i) => !sp.from || (i.closedAt ?? refDate()) >= sp.from)
        .filter((i) => !sp.to || i.firstSeen <= sp.to)
        .filter((i) => !q || [i.title, i.summary, i.sourceName, i.todo, ...i.updates.map((u) => u.note)].join(" ").toLowerCase().includes(q))
        .sort((a, b) => b.firstSeen.localeCompare(a.firstSeen))
    : [];

  return (
    <>
      <header className="page-title">
        <h1>변화 추적</h1>
        <p>
          {fmtDate(view)} 기준, {PERIOD_LABEL[period]}({fmtDate(windowStart, false)}) 대비. 지표는 전기·당기·차이로, 이슈는 새로 생김·진행 중·종료로 나눕니다.
        </p>
      </header>

      <div className="toolbar">
        <div className="seg" role="group" aria-label="비교 기간">
          {(["D", "W", "M"] as Period[]).map((p) => (
            <Link key={p} href={qs({ p })} aria-current={p === period ? "true" : undefined}>
              {PERIOD_LABEL[p]} 대비
            </Link>
          ))}
        </div>
        <form className="date-form" action="/changes">
          <input type="hidden" name="p" value={period} />
          <label htmlFor="cdate" className="meta">
            기준일
          </label>
          <input id="cdate" type="date" name="date" className="input" defaultValue={view} min={earliestDate()} max={refDate()} />
          <button className="btn quiet" type="submit">
            보기
          </button>
        </form>
      </div>

      <section className="section" aria-labelledby="wp-h">
        <div className="section-head">
          <h2 id="wp-h">지표 대사표</h2>
          <span className="meta">판단: 변동이 기간별 기준치를 넘으면 ‘확인’, 1.3배 이상이면 ‘중요’</span>
        </div>
        <LedgerTable rows={rows} period={period} full />
      </section>

      <section className="section" aria-labelledby="iss-h">
        <div className="section-head">
          <h2 id="iss-h">이슈 상태</h2>
          <span className="meta">
            새 {buckets.new.length} · 진행 {buckets.ongoing.length} · 종료 {buckets.closed.length}
          </span>
        </div>
        <div className="buckets">
          {(["new", "ongoing", "closed"] as IssueState[]).map((st) => (
            <div key={st} className="bucket">
              <h3>
                <span className={`tag ${st}`}>{ISSUE_STATE_LABEL[st]}</span> <span className="num meta">{buckets[st].length}</span>
              </h3>
              {buckets[st].length === 0 ? (
                <p className="meta">해당 없음</p>
              ) : (
                <ul className="issue-list">
                  {buckets[st].map((i) => (
                    <IssueRow key={i.id} issue={i} view={view} />
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="arch-h" id="archive">
        <div className="section-head">
          <h2 id="arch-h">과거 기록 검색</h2>
          <span className="meta">
            {fmtDate(earliestDate(), false)} ~ {fmtDate(refDate(), false)} · 관심 분야 설정과 무관하게 전체 검색
          </span>
        </div>
        <form className="search-form" action="/changes#archive">
          <input type="hidden" name="p" value={period} />
          <div className="field grow">
            <label htmlFor="q">검색어</label>
            <input id="q" name="q" className="input" defaultValue={sp.q} placeholder="예: 내부회계, 배당, 기준금리" />
          </div>
          <div className="field">
            <label htmlFor="field">분야</label>
            <select id="field" name="field" className="input" defaultValue={sp.field ?? ""}>
              <option value="">전체</option>
              {(Object.keys(FIELD_LABEL) as Field[]).map((f) => (
                <option key={f} value={f}>
                  {FIELD_LABEL[f]}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="from">시작</label>
            <input id="from" type="date" name="from" className="input" defaultValue={sp.from} />
          </div>
          <div className="field">
            <label htmlFor="to">끝</label>
            <input id="to" type="date" name="to" className="input" defaultValue={sp.to} />
          </div>
          <button className="btn solid" type="submit">
            검색
          </button>
        </form>
        {searching && (
          <div className="results">
            <p className="meta">{results.length}건</p>
            <ul className="issue-list">
              {results.map((i) => (
                <IssueRow key={i.id} issue={i} view={refDate()} withLink />
              ))}
            </ul>
          </div>
        )}
      </section>
    </>
  );
}

function IssueRow({ issue, view, withLink }: { issue: Issue; view: string; withLink?: boolean }) {
  const ups = issue.updates.filter((u) => u.date <= view);
  return (
    <li>
      <details>
        <summary>
          <span className="kicker">{FIELD_LABEL[issue.field]}</span>
          <span className="issue-title">{issue.title}</span>
          <span className="meta num">
            {fmtShort(issue.firstSeen)}
            {issue.closedAt && issue.closedAt <= view ? ` → ${fmtShort(issue.closedAt)} 종료` : ups.length > 1 ? ` · 갱신 ${fmtShort(ups.at(-1)!.date)}` : ""}
          </span>
        </summary>
        <div className="issue-detail">
          <p>{issue.summary}</p>
          <ol className="timeline">
            {ups.map((u) => (
              <li key={u.date + u.note}>
                <span className="num meta">{fmtShort(u.date)}</span> {u.note}
              </li>
            ))}
          </ol>
          <p className="meta">
            {issue.sourceName} · {issue.kind}
            {issue.effectiveDate && ` · 시행·예정 ${fmtDate(issue.effectiveDate, false)}`} · 확인할 일: {issue.todo}
          </p>
          {withLink && (
            <p>
              <Link href={`/?date=${issue.firstSeen}`}>그날 브리핑 보기 →</Link>
            </p>
          )}
        </div>
      </details>
    </li>
  );
}
