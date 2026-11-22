import Link from "next/link";
import { LeadEntry } from "@/components/Lead";
import { LedgerTable } from "@/components/LedgerTable";
import { Tick } from "@/components/Tick";
import { addDays, daysBetween, fmtDate, fmtShort, fmtStamp, holidayName, isBusinessDay, prevBusinessDay } from "@/lib/calendar";
import { availability, buildLead, compare, indicatorsFor, issuesFor, refDate, resolveViewDate, unknownWatch } from "@/lib/data";
import { PROMPTS } from "@/lib/prompts";
import { SOURCES } from "@/lib/registry";
import { getSettings } from "@/lib/server-settings";
import { STATUS_LABEL, type SourceId } from "@/lib/types";

export default async function BriefingPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { date } = await searchParams;
  const view = resolveViewDate(date);
  const isToday = view === refDate();
  const settings = await getSettings();
  const lead = buildLead(settings, view);
  const ledger = indicatorsFor(settings).map((i) => compare(i, view, "D"));
  const problems = (Object.keys(SOURCES) as SourceId[]).map((id) => availability(id, view)).filter((a) => a.stale);
  const issues = issuesFor(settings, view);
  const disclosures = issues
    .filter((i) => i.field === "disclosure" && daysBetween(i.firstSeen, view) <= 14)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const upcoming = issues
    .filter((i) => i.effectiveDate && i.effectiveDate >= view && daysBetween(view, i.effectiveDate) <= 45 && !(i.closedAt && i.closedAt <= view))
    .sort((a, b) => a.effectiveDate!.localeCompare(b.effectiveDate!));
  const missing = unknownWatch(settings);
  const holiday = !isBusinessDay(view) ? holidayName(view) : null;
  const next = addDays(view, 1);

  return (
    <>
      <div className="brief-head">
        <div>
          <h1 className="brief-title">
            {isToday ? "오늘 달라진 것" : `${fmtDate(view)} 브리핑`}
          </h1>
          <p className="meta">
            {fmtDate(lead.since)} 이후 변화 · 후보 {lead.considered}건 중 중요도순 {lead.items.length}건
            {settings.importanceMin > 1 && ` · 중요도 ${settings.importanceMin} 이상만`}
          </p>
        </div>
        <nav className="day-nav" aria-label="날짜 이동">
          <Link className="btn quiet" href={`/?date=${prevBusinessDay(view)}`}>
            ← 이전 영업일
          </Link>
          {!isToday && (
            <Link className="btn quiet" href={next >= refDate() ? "/" : `/?date=${next}`}>
              다음 날 →
            </Link>
          )}
        </nav>
      </div>

      {holiday && <p className="note">이 날은 {holiday}로 국내 시장 휴장입니다. 표시된 시세는 직전 영업일 기준입니다.</p>}

      {problems.length > 0 && (
        <div className="notices" role="status">
          {problems.map((a) => (
            <details key={a.sourceId} className={`note ${a.status === "failed" ? "fail" : "warn"}`}>
              <summary>
                <Tick status={a.status} label={`${SOURCES[a.sourceId].name} ${STATUS_LABEL[a.status]}`} />{" "}
                {SOURCES[a.sourceId].fields.includes("disclosure") ? (
                  <>
                    공시는 <b>{fmtDate(a.dataDate)} 저녁 수집분까지만</b> 반영 — 이후 접수 공시가 빠져 있을 수 있음
                  </>
                ) : (
                  <>
                    <b>{fmtDate(a.dataDate)} 기준</b> 값 — 최신 아님, 오늘의 변화에서 제외
                  </>
                )}
              </summary>
              <p className="meta err">
                {a.run && fmtStamp(a.run.finishedAt ?? a.run.scheduledAt)} {a.run?.message}
              </p>
              <Link href="/ops" className="meta">
                수집 기록 →
              </Link>
            </details>
          ))}
        </div>
      )}

      <div className="brief-grid">
        <section aria-labelledby="lead-h">
          <h2 id="lead-h" className="sr-only">
            중요한 변화
          </h2>
          {lead.items.length === 0 ? (
            <p className="note">설정한 중요도 기준을 넘는 새 변화가 없습니다. 지표 원장에서 전체 값을 확인하세요.</p>
          ) : (
            <ol className="leads">
              {lead.items.map((it, i) => (
                <LeadEntry key={it.kind === "issue" ? it.issue.id : it.cmp.indicator.id} item={it} n={i + 1} view={view} />
              ))}
            </ol>
          )}
          <p className="meta lead-foot">
            판단 기준: 지표는 전일 대비 변동이 기준치(예: 원/달러 7원, 국고채 5bp, 코스피 1.2%)를 넘을 때, 이슈는 새로 발표되거나 갱신된 경우.{" "}
            <Link href="/settings">기준 조정</Link>
          </p>
        </section>

        <aside aria-labelledby="ledger-h" className="brief-side">
          <div className="side-head">
            <h2 id="ledger-h">지표 원장</h2>
            <Link href="/changes" className="meta">
              전주·전월 비교 →
            </Link>
          </div>
          <LedgerTable rows={ledger} period="D" />
          {missing.length > 0 && (
            <p className="meta">
              관심 종목 {missing.join(", ")}: 실데이터 연결 전이라 표시할 수 없습니다 (가상 종목만 시세 있음).
            </p>
          )}
        </aside>
      </div>

      <div className="brief-lower">
        <section className="section" aria-labelledby="disc-h">
          <div className="section-head">
            <h2 id="disc-h">관심 종목 공시</h2>
            <span className="meta">최근 14일 · DART</span>
          </div>
          {disclosures.length === 0 ? (
            <p className="meta">최근 14일 관심 종목 공시가 없습니다.</p>
          ) : (
            <ul className="plain-list">
              {disclosures.map((d) => (
                <li key={d.id}>
                  <span className="num meta">{fmtStamp(d.publishedAt)}</span>
                  <span>{d.title}</span>
                  {d.firstSeen >= lead.since && <span className="tag new">새 공시</span>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="section" aria-labelledby="up-h">
          <div className="section-head">
            <h2 id="up-h">다가오는 일정</h2>
            <span className="meta">45일 이내 시행·예정</span>
          </div>
          {upcoming.length === 0 ? (
            <p className="meta">예정된 일정이 없습니다.</p>
          ) : (
            <ul className="plain-list">
              {upcoming.map((u) => (
                <li key={u.id}>
                  <span className="num">
                    {fmtShort(u.effectiveDate!)}
                    <span className="meta"> D−{daysBetween(view, u.effectiveDate!)}</span>
                  </span>
                  <span>{u.title}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="section" aria-labelledby="go-h">
          <div className="section-head">
            <h2 id="go-h">바로 쓰는 도구</h2>
          </div>
          <ul className="plain-list go">
            <li>
              <Link href="/tools#voucher">전표 검증</Link>
              <span className="meta">붙여넣은 가상 전표를 브라우저 안에서 검사</span>
            </li>
            <li>
              <Link href="/tools#merge">엑셀 취합</Link>
              <span className="meta">Power Query 절차와 검산 기준</span>
            </li>
            <li>
              <Link href="/tools#close">결산·보고서 양식</Link>
              <span className="meta">체크리스트 · 13주 현금흐름 · 예산 차이</span>
            </li>
            <li>
              <Link href="/library">프롬프트 찾기</Link>
              <span className="meta">Notion 매뉴얼 {PROMPTS.length}개 문장</span>
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
