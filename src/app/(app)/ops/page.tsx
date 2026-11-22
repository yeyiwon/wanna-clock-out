import { Tick } from "@/components/Tick";
import { UsagePanel } from "@/components/UsagePanel";
import { fmtDate, fmtKST, fmtShort } from "@/lib/calendar";
import { ensureData, refDate, seriesAvailability, seriesOf, sourceState } from "@/lib/data";
import { ECOS_SERIES } from "@/lib/live/fetchers";
import { INDICATORS, SOURCES } from "@/lib/registry";
import type { SourceId } from "@/lib/types";

export const metadata = { title: "운영 · 조간 대사표" };

const PLAN: { item: string; why: string; cost: string; security: string; status: string }[] = [
  {
    item: "한국은행 ECOS API",
    why: "환율(매매기준율)·시장금리·기준금리·코스피/코스닥 지수",
    cost: "무료. 개인 인증키 발급 필요 (공개 sample 키는 시험용으로 10건씩만 허용)",
    security: "인증키는 서버 환경변수 ECOS_API_KEY",
    status: "연결됨 — 운영 키 등록 필요",
  },
  {
    item: "FRED 공개 CSV",
    why: "미 국채 10년 금리",
    cost: "무료, 키 불필요",
    security: "공개 데이터 읽기만",
    status: "연결됨",
  },
  {
    item: "OpenDART",
    why: "관심 종목 공시 원문·접수 시각",
    cost: "무료 (인증키 발급, 일일 호출 한도 있음)",
    security: "서버 환경변수",
    status: "확인 불가 — 키 필요",
  },
  {
    item: "KRX Open API 또는 공공데이터포털 주식시세",
    why: "관심 종목 일별 종가",
    cost: "무료 (이용 신청). 공공데이터포털 시세는 익영업일 제공으로 안내됨 — 연결 시 확인",
    security: "서버 환경변수",
    status: "확인 불가 — 키 필요",
  },
  {
    item: "실시간 시세 (장중)",
    why: "장중 환율·주가",
    cost: "공개 무료 API로는 제공되지 않음. 증권사·시세 정보업체 유료 계약과 재배포 라이선스 필요",
    security: "—",
    status: "제공하지 않음 (일별 확정치만)",
  },
  {
    item: "기관 보도자료",
    why: "회계·세무 제도 변경",
    cost: "무료",
    security: "공개 피드 읽기만",
    status: "확인 불가 — 공식 피드 주소 확인 필요",
  },
  {
    item: "Notion API (내부 통합)",
    why: "설정·프롬프트 검색, 검증된 방법 저장",
    cost: "무료",
    security: "매뉴얼·라이브러리 페이지에만 공유. 토큰은 서버 환경변수",
    status: "미연결",
  },
  {
    item: "수집 이력 저장소 + 예약 수집",
    why: "날짜별 수집 성공·실패 기록, 아침 자동 수집",
    cost: "Vercel Hobby 무료(Cron 1일 1회) + 무료 등급 저장소",
    security: "공개 데이터만 저장",
    status: "미구현",
  },
];

export default async function OpsPage() {
  await ensureData();
  const ref = refDate();
  const ids = Object.keys(SOURCES) as SourceId[];
  const series = INDICATORS.map((i) => ({ ind: i, a: seriesAvailability(i.id, i.sourceId, ref), obs: seriesOf(i.id) }));

  return (
    <>
      <header className="page-title">
        <h1>운영</h1>
        <p>어떤 값이 어디서 왔는지, 언제 받아 왔는지, 무엇이 아직 연결되지 않았는지 확인합니다.</p>
      </header>

      <section className="section" aria-labelledby="src-h">
        <div className="section-head">
          <h2 id="src-h">데이터 소스</h2>
          <span className="meta">한국시간 {fmtDate(ref)} · 수집은 화면을 열 때 실행되고 30분간 보관</span>
        </div>
        <div className="table-scroll">
          <table className="ledger plan">
            <thead>
              <tr>
                <th>소스</th>
                <th>상태</th>
                <th>최신 기준일</th>
                <th>마지막 수집</th>
                <th>실시간 여부</th>
                <th>내용</th>
              </tr>
            </thead>
            <tbody>
              {ids.map((id) => {
                const s = SOURCES[id];
                const st = sourceState(id);
                return (
                  <tr key={id}>
                    <td>
                      <span className="row-name">{s.name}</span>
                      <span className="row-sub">{s.dataset}</span>
                    </td>
                    <td>
                      <Tick status={st.status} />
                    </td>
                    <td className="num">{st.latestDate ? fmtDate(st.latestDate) : "—"}</td>
                    <td className="num">
                      {fmtKST(st.fetchedAt)}
                      {st.attemptedAt && st.attemptedAt !== st.fetchedAt && <span className="row-sub">시도 {fmtKST(st.attemptedAt)}</span>}
                    </td>
                    <td className="meta">{s.freshness}</td>
                    <td className="meta err-text">{st.message}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section" aria-labelledby="ser-h">
        <div className="section-head">
          <h2 id="ser-h">계열별 수집 결과</h2>
          <span className="meta">받아 온 관측치 수와 기간. 값이 없는 날(휴장)은 원천에서 빠져 있음</span>
        </div>
        <div className="table-scroll">
          <table className="ledger plan">
            <thead>
              <tr>
                <th>지표</th>
                <th>원천 코드</th>
                <th>상태</th>
                <th className="r">관측치</th>
                <th>기간</th>
                <th>비고</th>
              </tr>
            </thead>
            <tbody>
              {series.map(({ ind, a, obs }) => (
                <tr key={ind.id}>
                  <td className="row-name">{ind.name}</td>
                  <td className="meta num">{ind.sourceId === "ecos" ? `${ECOS_SERIES[ind.id]?.table} / ${ECOS_SERIES[ind.id]?.item}` : "DGS10"}</td>
                  <td>
                    <Tick status={a.status} />
                  </td>
                  <td className="r num">{obs.length}</td>
                  <td className="num meta">{obs.length ? `${fmtShort(obs[0].date)} ~ ${fmtShort(obs.at(-1)!.date)}` : "—"}</td>
                  <td className="meta err-text">{a.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note warn" style={{ marginTop: 12 }}>
          수집 이력은 아직 별도 저장소에 쌓지 않습니다 (서버 메모리 30분 보관). 날짜별 실패 기록과 예약 수집은 저장소 연결 후 제공합니다.
        </p>
      </section>

      <section className="section" aria-labelledby="ai-h">
        <div className="section-head">
          <h2 id="ai-h">AI 비용·사용량</h2>
        </div>
        <UsagePanel />
        <p className="meta" style={{ marginTop: 8 }}>
          Claude·ChatGPT 구독 요금과 사용 한도는 각 앱의 설정 화면에서 확인하세요. 이 앱은 그 정보를 읽을 수 없습니다.
        </p>
      </section>

      <section className="section" aria-labelledby="plan-h">
        <div className="section-head">
          <h2 id="plan-h">실데이터 연결 계획</h2>
          <span className="meta">승인 전에는 연결하지 않음</span>
        </div>
        <div className="table-scroll">
          <table className="ledger plan">
            <thead>
              <tr>
                <th>대상</th>
                <th>필요한 이유</th>
                <th>비용</th>
                <th>보안</th>
                <th>상태</th>
              </tr>
            </thead>
            <tbody>
              {PLAN.map((p) => (
                <tr key={p.item}>
                  <td className="row-name">{p.item}</td>
                  <td>{p.why}</td>
                  <td>{p.cost}</td>
                  <td className="meta">{p.security}</td>
                  <td>
                    <span className="tag mock">{p.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section" aria-labelledby="sec-h">
        <div className="section-head">
          <h2 id="sec-h">보안 상태</h2>
        </div>
        <ul className="plain-list">
          <li>
            <Tick status="ok" /> 모든 화면 로그인 필요 (서명된 세션 쿠키를 서버에서 검증)
          </li>
          <li>
            <Tick status="ok" /> 비밀번호·서명 키는 서버 환경변수에만 보관
          </li>
          <li>
            <Tick status="ok" /> 검색엔진 색인 차단, 다른 사이트에 끼워 넣기(iframe) 차단
          </li>
          <li>
            <Tick status="ok" /> 회사 ERP·메일·계좌·장부 연결 없음 — 서버의 외부 호출은 한국은행 ECOS·FRED 공개 데이터 조회뿐
          </li>
          <li>
            <Tick status="delayed" /> 로그인 시도 횟수 제한은 지연 응답만 적용 — 배포 후 Vercel 방화벽 규칙 추가 권장
          </li>
        </ul>
      </section>
    </>
  );
}
