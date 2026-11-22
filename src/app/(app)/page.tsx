import Link from "next/link";
import { Desk } from "@/components/Desk";
import { LedgerTable } from "@/components/LedgerTable";
import { MarketStrip } from "@/components/MarketStrip";
import { Icon } from "@/components/Icon";
import { Tick } from "@/components/Tick";
import { addDays, daysBetween, fmtDate, fmtKST, fmtShort, fmtStamp, holidayName, isBusinessDay, prevBusinessDay } from "@/lib/calendar";
import { buildLead, compare, ensureData, indicatorsFor, issuesFor, refDate, resolveViewDate, sourceState, unknownWatch } from "@/lib/data";
import { toDeskItems, toStrip } from "@/lib/desk";
import { INDICATORS, SOURCES } from "@/lib/registry";
import { getSettings } from "@/lib/server-settings";
import { STATUS_LABEL, type SourceId } from "@/lib/types";

const STRIP_IDS = ["usdkrw", "jpykrw", "eurkrw", "ktb3", "ktb10", "cd91", "ust10", "kospi", "kosdaq"];

export default async function BriefingPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { date } = await searchParams;
  await ensureData();
  const view = resolveViewDate(date);
  const isToday = view === refDate();
  const settings = await getSettings();
  const lead = buildLead(settings, view);
  const deskItems = toDeskItems(lead.items, view);
  const strip = toStrip(
    INDICATORS.filter((i) => STRIP_IDS.includes(i.id) && settings.fields[i.field]).map((i) => compare(i, view, "D")),
  );
  const ledger = indicatorsFor(settings).map((i) => compare(i, view, "D"));
  const states = (Object.keys(SOURCES) as SourceId[]).map((id) => sourceState(id));
  const problems = states.filter((s) => s.status === "failed" || s.status === "delayed");
  const unavailable = states.filter((s) => s.status === "unavailable");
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
        <h1>{isToday ? "오늘 달라진 것" : `${fmtDate(view)} 브리핑`}</h1>
        <p className="brief-sub">
          {fmtDate(lead.since)} 이후 · 후보 {lead.considered}건 중 {deskItems.length}건
        </p>
        <nav className="day-nav" aria-label="날짜 이동">
          <Link className="btn ghost" href={`/?date=${prevBusinessDay(view)}`}>
            <Icon name="back" size={14} /> 이전 영업일
          </Link>
          {!isToday && (
            <Link className="btn ghost" href={next >= refDate() ? "/" : `/?date=${next}`}>
              다음 날 <Icon name="chevron" size={14} />
            </Link>
          )}
        </nav>
      </div>

      <div className="alerts" role="status">
        {holiday && <p className="alert">이 날은 {holiday}로 국내 시장 휴장입니다. 값은 직전 거래일 기준입니다.</p>}
        {problems.map((a) => (
          <details key={a.sourceId} className={`alert ${a.status}`}>
            <summary>
              <Tick status={a.status} label={`${SOURCES[a.sourceId].name} ${STATUS_LABEL[a.status]}`} />
              <span>
                {a.latestDate ? `${fmtShort(a.latestDate)} 기준 값 표시 중 — 최신 아님, 오늘의 변화에서 제외` : "표시할 값 없음"}
              </span>
            </summary>
            <p className="alert-raw num">
              시도 {fmtKST(a.attemptedAt)} · 마지막 성공 {fmtKST(a.fetchedAt)} · {a.message}
            </p>
          </details>
        ))}
        {unavailable.length > 0 && (
          <details className="alert unavailable">
            <summary>
              <Tick status="unavailable" label="확인 불가" />
              <span>{unavailable.map((u) => SOURCES[u.sourceId].name).join(" · ")} — 연결 전이라 공시·관심 종목 시세·제도 뉴스는 표시하지 않습니다</span>
            </summary>
            <ul className="alert-raw">
              {unavailable.map((u) => (
                <li key={u.sourceId}>
                  {SOURCES[u.sourceId].name}: {u.message}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>

      {strip.length > 0 && <MarketStrip cells={strip} />}

      <Desk
        items={deskItems}
        view={view}
        footnote={
          <p className="dim small">
            지표는 전일 대비 변동이 기준치를 넘을 때, 이슈는 새로 발표·갱신됐을 때 올라옵니다. <Link href="/settings">기준 조정</Link> ·{" "}
            <Link href="/changes">전체 변화 보기</Link>
          </p>
        }
      />

      <div className="lower">
        <section className="lower-col" aria-labelledby="ledger-h">
          <h2 id="ledger-h">지표 원장</h2>
          <LedgerTable rows={ledger} period="D" />
          {missing.length > 0 && <p className="dim small">관심 종목 {missing.join(", ")}: 확인 불가 — 거래소 시세 연결 전입니다.</p>}
        </section>
        <section className="lower-col" aria-labelledby="disc-h">
          <h2 id="disc-h">관심 종목 공시</h2>
          {disclosures.length === 0 ? (
            <p className="dim">확인 불가 — OpenDART 인증키 연결 전입니다. 공시가 없다는 뜻이 아닙니다.</p>
          ) : (
            <ul className="rows">
              {disclosures.map((d) => (
                <li key={d.id}>
                  <span className="num dim">{fmtStamp(d.publishedAt)}</span>
                  <span>{d.title}</span>
                  {d.firstSeen >= lead.since && <span className="chip new">새 공시</span>}
                </li>
              ))}
            </ul>
          )}
          <h2 id="up-h" className="h-gap">
            다가오는 일정
          </h2>
          {upcoming.length === 0 ? (
            <p className="dim">확인 불가 — 기관 발표 출처 연결 전입니다.</p>
          ) : (
            <ul className="rows">
              {upcoming.map((u) => (
                <li key={u.id}>
                  <span className="num">
                    {fmtShort(u.effectiveDate!)} <span className="dim">D−{daysBetween(view, u.effectiveDate!)}</span>
                  </span>
                  <span>{u.title}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
