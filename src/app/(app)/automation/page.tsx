import { SubNav } from "@/components/SubNav";
import { CopyBlock } from "@/components/CopyBlock";
import { Icon } from "@/components/Icon";
import { ReconPreview } from "@/components/ReconPreview";
import { ALERT_SETUP_ORDER, BEFORE_AUTOMATION, RECOMMENDED_TOOLS } from "@/lib/guide";
import { NOTION_PAGES, PROMPTS } from "@/lib/prompts";

export const metadata = { title: "자동화 · 퇴근하자" };

const byGroup = (g: string) => PROMPTS.filter((p) => p.group === g);

// 현재 Excel 파일에서 실제로 확인된 것만 '검증됨'에 둔다.
const STATUS = {
  verified: [
    "전표 검사 — 거래일·차대·증빙 누락·증빙번호 중복·승인분리·증빙금액 차이",
    "은행 대사 — 미매칭·금액 차이·분할 입출금·2일 넘는 시차",
    "최종 판정과 사유, 원본행 ID 추적",
    "요약 시트 건수·합계 검산",
  ],
  unverified: ["Power Query M 코드 — 파일을 받지 못해 웹에서도 확인 못 함 (Notion 실행서 기준 ‘초안’)", "사용 중인 Excel 버전에서의 재계산·날짜 형식"],
  missing: ["실제 거래 자동 매칭 (예제는 은행 거래에 전표ID가 미리 붙어 있음)", "채권·채무 Aging, 13주 자금, 결산 관리", "회사 ERP·은행 연결 (의도적으로 만들지 않음)"],
};

const STEPS = [
  { t: "내려받기", d: "가상 17건이 든 Excel을 받습니다." },
  { t: "원본 4개 시트 확인", d: "전표원본·분개원본·증빙원본·은행원본. 열 이름과 순서는 그대로 둡니다." },
  { t: "요약에서 검산", d: "원본 행 수, 차변·대변, 예상 입출금과 은행 합계를 봅니다." },
  { t: "최종검토에서 판정 확인", d: "미일치 → 검토 필요 → 정상 일치 순서. 사유와 원본행 ID로 원본을 찾습니다." },
  { t: "사람이 결론", d: "H~J열(담당 검토·승인 상태·후속 조치)은 직접 입력합니다. 자동 판정은 승인이 아닙니다." },
];

export default function AutomationPage() {
  return (
    <>
      <header className="page-title">
        <h1>자동화</h1>
        <p>반복 검토는 Excel 규칙에 맡기고, 사람은 예외만 봅니다.</p>
      </header>
      <SubNav
        label="자동화 목차"
        items={[
          { id: "recon", label: "전표·은행 대사" },
          { id: "alerts", label: "정기 알림" },
          { id: "deep", label: "심화 예제" },
          { id: "tools", label: "도구" },
          { id: "check", label: "적용 전 확인" },
        ]}
      />

      <section className="block recon-block" id="recon" aria-labelledby="rc-h">
        <div className="recon-head">
          <div>
            <p className="eyebrow">Excel 템플릿 · 가상 데이터</p>
            <h2 id="rc-h">전표·증빙·은행 대사</h2>
            <p className="lede">전표 17건을 분개·증빙·은행 거래와 맞춰 보고, 건마다 정상 일치·검토 필요·미일치로 나눕니다.</p>
          </div>
          <div className="recon-dl">
            <a className="btn primary" href="/downloads/recon-mvp.xlsx" download="회계재무_전표증빙은행대사_가상MVP.xlsx">
              Excel 내려받기
            </a>
            <span className="dim small">xlsx · 31KB · 수식 기반 · 매크로 없음</span>
          </div>
        </div>

        <dl className="verdicts">
          <div className="v-ok">
            <dt>정상 일치</dt>
            <dd>설정된 검사를 모두 통과. 회계 승인 완료라는 뜻은 아니에요.</dd>
          </div>
          <div className="v-warn">
            <dt>검토 필요</dt>
            <dd>예외가 하나라도 있음. 사유 칸에 첫 번째 원인이 적혀요.</dd>
          </div>
          <div className="v-bad">
            <dt>미일치</dt>
            <dd>전표에 맞는 은행 거래가 없음. 가장 먼저 확인합니다.</dd>
          </div>
        </dl>

        <ReconPreview />

        <div className="recon-cols">
          <section aria-labelledby="st-h">
            <h3 id="st-h">사용 순서</h3>
            <ol className="steps-line">
              {STEPS.map((s) => (
                <li key={s.t}>
                  <b>{s.t}</b>
                  <span>{s.d}</span>
                </li>
              ))}
            </ol>
          </section>
          <section aria-labelledby="vs-h">
            <h3 id="vs-h">어디까지 됐나</h3>
            <div className="state-list">
              <p className="state s-ok">검증됨</p>
              <ul>
                {STATUS.verified.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <p className="state s-warn">미검증</p>
              <ul>
                {STATUS.unverified.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <p className="state s-off">미구현</p>
              <ul>
                {STATUS.missing.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <p className="dim small">
              검증: 이 웹이 같은 규칙으로 다시 계산해 Excel의 기대 판정 17/17, 사유, 요약 합계가 모두 같은지 테스트합니다.{" "}
              <a href={NOTION_PAGES.master} target="_blank" rel="noreferrer">
                Notion 실행서 <Icon name="external" size={12} />
              </a>
            </p>
          </section>
        </div>
      </section>

      <section className="block" id="alerts" aria-labelledby="al-h">
        <h2 id="al-h">정기 알림</h2>
        <p className="lede">ChatGPT 예약 작업으로 공개 정보만 받아 봅니다. 결과가 Notion에 저절로 쌓이지는 않아요.</p>
        <ol className="order">
          {ALERT_SETUP_ORDER.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <div className="stack">
          {byGroup("정기 알림").map((p) => (
            <article key={p.id} className="feat">
              <h3>{p.title}</h3>
              <CopyBlock p={p} compact />
            </article>
          ))}
        </div>
      </section>

      <section className="block" id="deep" aria-labelledby="dp-h">
        <h2 id="dp-h">심화 예제</h2>
        <p className="lede">회사 안에서 다룰 복잡한 업무를 가상 데이터로 먼저 설계해 봅니다.</p>
        <div className="stack">
          {byGroup("심화 예제").map((p) => (
            <article key={p.id} className="feat">
              <h3>{p.title}</h3>
              <CopyBlock p={p} compact />
            </article>
          ))}
        </div>
      </section>

      <section className="block" id="tools" aria-labelledby="tl-h">
        <h2 id="tl-h">도구</h2>
        <ul className="toollist">
          {RECOMMENDED_TOOLS.map((t) => (
            <li key={t.name}>
              <div>
                <b>{t.name}</b>
                <span>{t.when}</span>
              </div>
              <a className="btn ghost" href={t.url} target="_blank" rel="noreferrer">
                공식 안내 <Icon name="external" size={13} />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="block" id="check" aria-labelledby="ck-h">
        <h2 id="ck-h">적용 전 확인</h2>
        <ul className="checks-q">
          {BEFORE_AUTOMATION.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
