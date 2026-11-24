import Link from "next/link";
import { Icon } from "@/components/Icon";
import { LedgerTable } from "@/components/LedgerTable";
import { LiveMarket, type DailyFallback } from "@/components/LiveMarket";
import { MarketStrip } from "@/components/MarketStrip";
import { NewsList } from "@/components/NewsList";
import { SeenTracker } from "@/components/SeenNews";
import { Tick } from "@/components/Tick";
import { fmtDate, fmtKST } from "@/lib/calendar";
import { allIndicators, compare, ensureData, findIndicator, refDate, sourceState, topMoves } from "@/lib/data";
import { fmtDelta } from "@/lib/format";
import { liveSnapshot } from "@/lib/live/realtime";
import { SOURCES } from "@/lib/registry";
import { toStrip } from "@/lib/strip";
import { PERIOD_LABEL, type Field, type Period, type SourceId } from "@/lib/types";

export const metadata = { title: "브리핑 · 퇴근하자" };

const STRIP = ["usdkrw", "jpykrw", "eurkrw", "ktb3", "ktb10", "cd91", "ust10"];

// 지표가 크게 움직였을 때 재무 실무자가 확인할 일
const CHECK: Partial<Record<Field, string>> = {
  fx: "외화 자산·부채 환산액과 이번 달 결제 예정 외화 금액",
  rates: "변동금리 차입금 이자 부담, 평가에 쓰는 할인율 가정",
  equity: "보유 지분상품 평가손익, 주식 관련 보상 공정가치",
};

// 회계·세무 제도는 자동 수집 경로가 없어 공식 확인처만 연결 (상태를 숨기지 않음)
const OFFICIAL = [
  { name: "한국회계기준원", what: "K-IFRS 제·개정, 질의회신", href: "https://www.kasb.or.kr/" },
  { name: "금융감독원 DART", what: "공시", href: "https://dart.fss.or.kr/" },
  { name: "금융위원회", what: "회계·공시 제도 보도자료", href: "https://www.fsc.go.kr/no010101" },
  { name: "국세청", what: "세법 개정·신고 안내", href: "https://www.nts.go.kr/" },
];

export default async function BriefingPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { p } = await searchParams;
  const [, live] = await Promise.all([ensureData(), liveSnapshot().catch(() => null)]);
  const period: Period = p === "W" || p === "M" ? p : "D";
  const view = refDate();
  const inds = allIndicators();
  const strip = toStrip(inds.filter((i) => STRIP.includes(i.id)).map((i) => compare(i, view, "D")));
  const rows = inds.map((i) => compare(i, view, period));
  const moves = topMoves(view, 4);
  const daily: DailyFallback[] = ["kospi", "kosdaq"].map((id) => {
    const c = compare(findIndicator(id)!, view, "D");
    return { id: id as DailyFallback["id"], name: c.indicator.short, price: c.current?.value ?? null, change: c.delta, pct: c.pct, date: c.current?.date ?? null };
  });
  const states = (Object.keys(SOURCES) as SourceId[]).filter((id) => SOURCES[id].connection === "live").map((id) => ({ id, s: SOURCES[id], st: sourceState(id) }));
  const failing = states.filter((x) => x.st.status !== "ok");

  return (
    <>
      <SeenTracker />
      <header className="page-title">
        <h1>브리핑</h1>
        <p>평소보다 크게 움직인 지표와 공식 발표만 추립니다.</p>
        <p className="source-note">{fmtDate(view)} 기준 · 화면을 열 때 수집 · 받지 못한 값은 ‘확인 불가’</p>
      </header>

      {failing.map(({ id, s, st }) => (
        <p key={id} className={`note ${st.status === "delayed" ? "warn" : "fail"}`} role="status">
          <Tick status={st.status} label={`${s.name}: ${st.status === "delayed" ? "공표 지연" : st.latestDate ? "수집 실패 — 직전 값 표시 중" : "수집 실패"}`} />{" "}
          <span className="num small">
            마지막 성공 {fmtKST(st.fetchedAt)} · {st.message}
          </span>
        </p>
      ))}

      <section className="brief-moves" aria-labelledby="mv-h">
        <h2 id="mv-h">오늘 확인할 변화</h2>
        {moves.length === 0 ? (
          <p className="dim">평소 변동 폭을 넘은 지표가 없어요. 오늘은 따로 확인할 시장 변화가 없습니다.</p>
        ) : (
          <ol className="move-list">
            {moves.map((c, i) => {
              const d = fmtDelta(c.indicator, c.delta, c.pct);
              // 같은 분야(예: 지수 4개)면 확인할 일은 처음 한 번만
              const firstOfField = moves.findIndex((m) => m.indicator.field === c.indicator.field) === i;
              return (
                <li key={c.indicator.id}>
                  <div className="ml-head">
                    <b>{c.indicator.name}</b>
                    <span className={`num ${d.sign > 0 ? "up" : d.sign < 0 ? "down" : "flat"}`}>
                      {d.main} {d.sub}
                    </span>
                  </div>
                  <p className="ml-why">
                    평소 하루 변동의 {c.ratio.toFixed(1)}배{c.extreme ? ` · ${c.extreme}` : ""} · {c.current && fmtDate(c.current.date, false)} 기준 · {SOURCES[c.indicator.sourceId].name}
                  </p>
                  {firstOfField && CHECK[c.indicator.field] && <p className="ml-check">확인할 것: {CHECK[c.indicator.field]}</p>}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="block" aria-labelledby="rt-h">
        <h2 id="rt-h">환율·금리</h2>
        <MarketStrip cells={strip} />
        <div className="brief-live">
          <LiveMarket initial={live} fallback={daily} />
        </div>
        <p className="dim small">환율·금리: 한국은행 일별 확정치 · 미 국채: 네이버 금융 일별 종가 · 지수: 네이버 금융 공개 시세(비공식)</p>
      </section>

      <section className="block" aria-labelledby="news-h">
        <h2 id="news-h">공식 발표와 경제 소식</h2>
        <p className="dim small">지난번에 본 뒤 올라온 것에 ‘새’ 표시가 붙어요.</p>
        <div className="news-grid two">
          <NewsList feed="bok" limit={6} />
          <NewsList feed="yna" limit={6} />
        </div>
      </section>

      <section className="block" aria-labelledby="rule-h">
        <h2 id="rule-h">회계·세무 제도 변경</h2>
        <p className="dim small">자동 수집은 연결되지 않았어요. 아래 공식 확인처에서 직접 봅니다. AI에게 정리를 맡기려면 AI 도우미 ‘감사·내부통제 대응’ 또는 노트의 링크를 쓰세요.</p>
        <ul className="link-rows">
          {OFFICIAL.map((o) => (
            <li key={o.name}>
              <a href={o.href} target="_blank" rel="noreferrer">
                <b>{o.name}</b>
                <span>{o.what}</span>
                <Icon name="external" size={14} />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <details className="block brief-more">
        <summary>전체 지표 비교표</summary>
        <div className="block-head">
          <div className="seg" role="group" aria-label="비교 기간">
            {(["D", "W", "M"] as Period[]).map((x) => (
              <Link key={x} href={x === "D" ? "/briefing" : `/briefing?p=${x}`} scroll={false} replace aria-current={x === period ? "true" : undefined}>
                {PERIOD_LABEL[x]} 대비
              </Link>
            ))}
          </div>
        </div>
        <LedgerTable rows={rows} period={period} full />
      </details>

      <details className="block brief-more">
        <summary>데이터 출처와 수집 상태</summary>
        <ul className="src-list">
          {states.map(({ id, s, st }) => (
            <li key={id}>
              <Tick status={st.status} hideText />
              <b>{s.name}</b>
              <span>{s.dataset}</span>
              <span className="num dim small">
                {st.latestDate ? `${fmtDate(st.latestDate)} 기준` : "—"} · 수집 {fmtKST(st.fetchedAt)}
              </span>
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}
