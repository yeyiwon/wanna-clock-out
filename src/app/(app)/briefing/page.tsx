import Link from "next/link";
import { LedgerTable } from "@/components/LedgerTable";
import { MarketStrip } from "@/components/MarketStrip";
import { NewsList } from "@/components/NewsList";
import { Tick } from "@/components/Tick";
import { fmtDate, fmtKST } from "@/lib/calendar";
import { allIndicators, compare, ensureData, findIndicator, refDate, sourceState, topMoves } from "@/lib/data";
import { fmtDelta } from "@/lib/format";
import { SOURCES } from "@/lib/registry";
import { LiveMarket, type DailyFallback } from "@/components/LiveMarket";
import { liveSnapshot } from "@/lib/live/realtime";
import { toStrip } from "@/lib/strip";
import { PERIOD_LABEL, type Period, type SourceId } from "@/lib/types";

export const metadata = { title: "경제 · 퇴근하자" };

// 지수는 위 "지수 실시간"에서 보여 주므로 띠에는 환율·금리만 (같은 화면에 다른 값이 두 번 나오지 않게)
const STRIP = ["usdkrw", "jpykrw", "eurkrw", "ktb3", "ktb10", "cd91", "ust10"];

export default async function BriefingPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { p } = await searchParams;
  // 통계와 실시간 시세를 동시에 받는다 (차례로 기다리지 않게)
  const [, live] = await Promise.all([ensureData(), liveSnapshot().catch(() => null)]);
  const period: Period = p === "W" || p === "M" ? p : "D";
  const view = refDate();
  const inds = allIndicators();
  const strip = toStrip(inds.filter((i) => STRIP.includes(i.id)).map((i) => compare(i, view, "D")));
  const rows = inds.map((i) => compare(i, view, period));
  const moves = topMoves(view, 3);
  const daily: DailyFallback[] = ["kospi", "kosdaq", "nasdaq", "sp500"].map((id) => {
    const c = compare(findIndicator(id)!, view, "D");
    return { id: id as DailyFallback["id"], name: c.indicator.short, price: c.current?.value ?? null, change: c.delta, pct: c.pct, date: c.current?.date ?? null };
  });
  // 연결된 출처만 보여 준다 (키가 없는 KRX·DART 등은 키를 넣을 때 registry에서 live로 바꾸면 표시됨)
  const states = (Object.keys(SOURCES) as SourceId[]).filter((id) => SOURCES[id].connection === "live").map((id) => ({ id, s: SOURCES[id], st: sourceState(id) }));
  const failing = states.filter((x) => x.s.connection === "live" && x.st.status !== "ok");

  return (
    <>
      <header className="page-title">
        <h1>경제</h1>
        <p>지수는 실시간, 환율·금리는 한국은행 일별 확정치, 해외 지수·미 국채 일별 종가는 네이버 금융이에요. 받지 못한 값은 숫자 대신 ‘확인 불가’로 표시해요.</p>
        <p className="source-note">오늘 {fmtDate(view)} (한국시간) · 화면을 열 때 수집해 30분간 보관</p>
      </header>

      {failing.map(({ id, s, st }) => (
        <p key={id} className={`note ${st.status === "delayed" ? "warn" : "fail"}`} role="status">
          <Tick status={st.status} label={`${s.name}: ${st.status === "delayed" ? "공표 지연" : st.latestDate ? "수집 실패 — 직전 수집분 표시 중" : "수집 실패 — 표시할 값 없음"}`} />{" "}
          <span className="num small">
            시도 {fmtKST(st.attemptedAt)} · 마지막 성공 {fmtKST(st.fetchedAt)} · {st.message}
          </span>
        </p>
      ))}

      <section className="panel live-panel" aria-labelledby="live-h">
        <h2 id="live-h" className="panel-h">
          지수 실시간
        </h2>
        <LiveMarket
          initial={live}
          fallback={daily}
          rowsFallback={[
            { id: "nq_fut", name: "나스닥100 선물", price: null, change: null, pct: null, date: null },
            { id: "es_fut", name: "S&P500 선물", price: null, change: null, pct: null, date: null },
          ]}
        />
        <p className="ec-src">네이버 금융 공개 시세(비공식). 장중 10초마다 갱신, 끊기면 아래 일별 확정치로 표시해요.</p>
      </section>

      <MarketStrip cells={strip} />

      <section className="block" aria-labelledby="news-h">
        <h2 id="news-h">경제 소식</h2>
        <div className="news-grid">
          <NewsList feed="bok" limit={8} />
          <NewsList feed="yna" limit={8} />
          <NewsList feed="ynaMarket" limit={8} />
        </div>
      </section>

      <section className="block" aria-labelledby="mv-h">
        <h2 id="mv-h">직전 거래일 대비 크게 움직인 것</h2>
        {moves.length === 0 ? (
          <p className="dim">평소 변동 폭(예: 원/달러 7원, 국고채 5bp, 코스피 1.2%)을 넘은 지표가 없거나, 값을 받지 못했어요.</p>
        ) : (
          <ul className="moves">
            {moves.map((c) => {
              const d = fmtDelta(c.indicator, c.delta, c.pct);
              return (
                <li key={c.indicator.id}>
                  <b>{c.indicator.name}</b>
                  <span className={`num ${d.sign > 0 ? "up" : d.sign < 0 ? "down" : "flat"}`}>
                    {d.main} {d.sub}
                  </span>
                  <span className="dim small">
                    평소의 {c.ratio.toFixed(1)}배{c.extreme ? ` · ${c.extreme}` : ""} · {c.current && fmtDate(c.current.date, false)} 기준
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="block" aria-labelledby="tb-h">
        <div className="block-head">
          <h2 id="tb-h">비교표</h2>
          <div className="seg" role="group" aria-label="비교 기간">
            {(["D", "W", "M"] as Period[]).map((x) => (
              <Link key={x} href={x === "D" ? "/briefing" : `/briefing?p=${x}`} scroll={false} replace aria-current={x === period ? "true" : undefined}>
                {PERIOD_LABEL[x]} 대비
              </Link>
            ))}
          </div>
        </div>
        <p className="dim small" style={{ marginBottom: 10 }}>
          전일 = 직전 거래(고시)일. 전주·전월 = 7일·1개월 전 또는 그 이전의 가장 가까운 거래일. 휴장일은 원천 통계에 값이 없어 자동으로 건너뜁니다.
        </p>
        <LedgerTable rows={rows} period={period} full />
      </section>

      <section className="block" aria-labelledby="src-h">
        <h2 id="src-h">데이터 출처</h2>
        <div className="table-scroll">
          <table className="ledger plan">
            <thead>
              <tr>
                <th>출처</th>
                <th>상태</th>
                <th>최신 기준일</th>
                <th>마지막 수집</th>
                <th>실시간 여부</th>
                <th>비고</th>
              </tr>
            </thead>
            <tbody>
              {states.map(({ id, s, st }) => (
                <tr key={id}>
                  <td>
                    <span className="row-name">{s.name}</span>
                    <span className="row-sub">{s.dataset}</span>
                  </td>
                  <td>
                    <Tick status={st.status} />
                  </td>
                  <td className="num">{st.latestDate ? fmtDate(st.latestDate) : "—"}</td>
                  <td className="num">{fmtKST(st.fetchedAt)}</td>
                  <td className="small">{s.freshness}</td>
                  <td className="small dim">{s.connection === "live" ? st.message : s.unavailableReason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="dim small" style={{ marginTop: 10 }}>
          공시(DART)·관심 종목 시세(KRX)는 무료 인증키를 발급받아 서버에 등록해야 표시할 수 있어요. 장중 실시간 시세는 공개 무료 API로는 제공되지 않습니다.
        </p>
      </section>
    </>
  );
}
