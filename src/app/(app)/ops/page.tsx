import { Tick } from "@/components/Tick";
import { UsagePanel } from "@/components/UsagePanel";
import { addDays, fmtDate, fmtShort, fmtStamp, isBusinessDay, rangeDays, weekday } from "@/lib/calendar";
import { DATA_MODE, allRuns, availability, refDate } from "@/lib/data";
import { SOURCES } from "@/lib/registry";
import { STATUS_LABEL, type SourceId } from "@/lib/types";

export const metadata = { title: "운영 · 조간 대사표" };

const PLAN: { item: string; why: string; cost: string; security: string; status: string }[] = [
  {
    item: "한국은행 ECOS API",
    why: "기준금리·국고채·CD·회사채 금리 공식 수치",
    cost: "무료 (인증키 발급)",
    security: "인증키는 서버 환경변수, 읽기 전용 조회",
    status: "승인 대기",
  },
  {
    item: "한국수출입은행 환율 API",
    why: "매매기준율 공식 고시값",
    cost: "무료 (인증키 발급, 일일 호출 한도 있음)",
    security: "서버 환경변수",
    status: "승인 대기",
  },
  {
    item: "KRX Open API",
    why: "지수·관심 종목 일별 시세",
    cost: "무료 (회원가입·API 이용 신청)",
    security: "서버 환경변수, 종목코드 외 개인정보 전송 없음",
    status: "승인 대기 · 제공 시각 확인 필요",
  },
  {
    item: "DART Open API",
    why: "관심 종목 공시 원문·접수 시각",
    cost: "무료 (일 20,000건 한도로 안내됨 — 발급 시 확인)",
    security: "서버 환경변수",
    status: "승인 대기",
  },
  {
    item: "FRED API",
    why: "미 국채 10년 금리",
    cost: "무료",
    security: "서버 환경변수",
    status: "승인 대기",
  },
  {
    item: "기관 보도자료 (금융위·금감원·국세청·회계기준원)",
    why: "제도 변경 감지",
    cost: "무료",
    security: "공개 RSS·게시판 읽기만. 제공 방식이 기관마다 달라 개별 확인 필요",
    status: "조사 필요",
  },
  {
    item: "Notion API (내부 통합)",
    why: "설정·프롬프트 읽기, 검증된 방법·이슈 기록 쓰기",
    cost: "무료 (개인 요금제 포함)",
    security: "개인 워크스페이스에 통합 생성 → 매뉴얼·라이브러리 페이지에만 연결 공유. 토큰은 서버 환경변수",
    status: "승인 대기",
  },
  {
    item: "예약 수집 + 저장소",
    why: "매일 수집 결과와 이전 기록 보관 (변화 비교의 근거)",
    cost: "Vercel Hobby 무료 범위 (Cron 1일 1회 제한) 또는 Pro 월 $20 / 저장소는 무료 등급 우선",
    security: "수집 결과만 저장 (공개 데이터). 실패 시 이전 자료를 최신처럼 표시하지 않음",
    status: "설계 완료 · 미구현",
  },
  {
    item: "AI API (Claude·OpenAI)",
    why: "브리핑 자동 요약이 꼭 필요할 때만",
    cost: "사용량 과금 (호출당 과금, 월 한도 설정 필요)",
    security: "키는 서버 환경변수, 공개 데이터만 전송, 월 비용 상한",
    status: "보류 권장 — 지금은 앱 연결로 충분",
  },
];

export default function OpsPage() {
  const ref = refDate();
  const ids = Object.keys(SOURCES) as SourceId[];
  const days = rangeDays(addDays(ref, -20), ref).reverse();
  const runs = allRuns();
  const runAt = (id: SourceId, d: string) => runs.find((r) => r.sourceId === id && r.date === d);
  const incidents = runs.filter((r) => r.status === "failed" || r.status === "delayed").sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      <header className="page-title">
        <h1>운영</h1>
        <p>수집이 제대로 됐는지, 무엇이 아직 연결되지 않았는지, 비용이 얼마인지 확인합니다.</p>
      </header>

      {DATA_MODE === "mock" && (
        <p className="note warn">
          아래 수집 기록은 실패·지연 처리 화면을 시험하기 위한 <b>가상 기록</b>입니다. 실제 예약 작업은 아직 실행되지 않습니다.
        </p>
      )}

      <section className="section" aria-labelledby="src-h">
        <div className="section-head">
          <h2 id="src-h">오늘 수집 상태</h2>
          <span className="meta">{fmtDate(ref)}</span>
        </div>
        <div className="table-scroll">
          <table className="ledger">
            <thead>
              <tr>
                <th>소스</th>
                <th>예약</th>
                <th>결과</th>
                <th>표시 중인 기준일</th>
                <th>연결</th>
              </tr>
            </thead>
            <tbody>
              {ids.map((id) => {
                const s = SOURCES[id];
                const a = availability(id, ref);
                return (
                  <tr key={id} className={a.stale ? "stale" : undefined}>
                    <td>
                      <span className="row-name">{s.name}</span>
                      <span className="row-sub">{s.dataset}</span>
                    </td>
                    <td className="num meta">{s.schedule}</td>
                    <td>
                      <Tick status={a.status} />
                      {a.run?.message && <span className="row-sub err-text">{a.run.message}</span>}
                    </td>
                    <td className="num">
                      {fmtShort(a.dataDate)}
                      {a.stale && <span className="row-sub">정상이면 {fmtShort(a.expectedDate)}</span>}
                      <span className="row-sub">{s.publishLag}</span>
                    </td>
                    <td>
                      <span className={`tag ${s.connection === "mock" ? "mock" : ""}`}>{s.connection === "mock" ? "가상" : "연결됨"}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section" aria-labelledby="mx-h">
        <div className="section-head">
          <h2 id="mx-h">예약 작업 기록</h2>
          <span className="meta">최근 21일 · ✓ 정상 △ 지연 ✕ 실패 ‖ 휴장</span>
        </div>
        <div className="table-scroll">
          <table className="matrix">
            <thead>
              <tr>
                <th scope="col">날짜</th>
                {ids.map((id) => (
                  <th key={id} scope="col">
                    {SOURCES[id].name.split("·")[0]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d} className={isBusinessDay(d) ? undefined : "off"}>
                  <th scope="row" className="num">
                    {fmtShort(d)} <span className="meta">{weekday(d)}</span>
                  </th>
                  {ids.map((id) => {
                    const r = runAt(id, d);
                    return <td key={id}>{r ? <Tick status={r.status} hideText /> : <span className="meta">—</span>}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 className="sub-h">실패·지연 내역</h3>
        <ul className="plain-list">
          {incidents.map((r) => (
            <li key={r.sourceId + r.date}>
              <Tick status={r.status} />
              <span className="num meta">{fmtStamp(r.finishedAt ?? r.scheduledAt)}</span>
              <span>{SOURCES[r.sourceId].name}</span>
              <span className="meta err-text">{r.message}</span>
            </li>
          ))}
        </ul>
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
            <Tick status="ok" /> 모든 화면 로그인 필요 (서명된 세션 쿠키, {STATUS_LABEL.ok}: 서버 검증)
          </li>
          <li>
            <Tick status="ok" /> 비밀번호·서명 키는 서버 환경변수에만 보관
          </li>
          <li>
            <Tick status="ok" /> 검색엔진 색인 차단, 다른 사이트에 끼워 넣기(iframe) 차단
          </li>
          <li>
            <Tick status="ok" /> 회사 ERP·메일·계좌·장부 연결 없음 — 외부 호출은 Claude·ChatGPT·Notion 새 탭 열기뿐
          </li>
          <li>
            <Tick status="delayed" /> 로그인 시도 횟수 제한은 지연 응답만 적용 — 배포 후 Vercel 방화벽 규칙 추가 권장
          </li>
        </ul>
      </section>
    </>
  );
}
