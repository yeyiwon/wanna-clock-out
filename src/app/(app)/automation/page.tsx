import { SubNav } from "@/components/SubNav";
import { CopyBlock } from "@/components/CopyBlock";
import { Icon } from "@/components/Icon";
import { ReconPreview } from "@/components/ReconPreview";
import { ALERT_SETUP_ORDER, BEFORE_AUTOMATION, RECOMMENDED_TOOLS } from "@/lib/guide";
import { NOTION_PAGES, PROMPTS } from "@/lib/prompts";

export const metadata = { title: "자동화 · 퇴근하자" };

const byGroup = (g: string) => PROMPTS.filter((p) => p.group === g);

// 실제로 확인한 것만 '검증됨'. Excel 앱 자체에서는 실행해 보지 못했다(작업한 Mac에 Excel 없음).
const STATUS = {
  verified: [
    "새 샘플 30건을 붙여넣은 파일을 스프레드시트 엔진(Apple Numbers)으로 다시 계산 — 판정·사유·요약 30/30 일치",
    "판정 규칙을 웹에서 따로 계산해 비교 — 기본 17건(기존 기대값)·샘플 30건(설계 의도)·이어 붙인 47건 모두 일치",
    "18행 이후에 추가한 자료도 계산 (전표 500건·원본 5,000행까지)",
  ],
  unverified: ["Microsoft Excel 앱에서 직접 열기·재계산 (Windows/Mac 버전별 확인 필요)", "이어 붙인 47건·기본 17건 파일의 Numbers 재계산 (가져오기가 끝나지 않아 확인 못 함)"],
  missing: [
    "Power Query ‘새로고침’ 방식 — 이 파일은 붙여넣으면 바로 계산되는 수식 방식",
    "실제 거래 자동 매칭 — 은행 거래의 ‘참조전표ID’로만 연결",
    "Excel 취합·채권채무 Aging·13주 자금·결산 관리 자동화",
  ],
};

const TYPES = [
  { name: "전표·증빙·은행 대사", ready: true },
  { name: "여러 Excel 파일 취합", ready: false },
  { name: "채권·채무 Aging", ready: false },
  { name: "13주 자금 예측", ready: false },
];

export default function AutomationPage() {
  return (
    <>
      <header className="page-title">
        <h1>자동화</h1>
        <p>가상 자료로 Excel 자동 검증을 연습합니다. 파일 받기 → 붙여넣기 → 결과 확인.</p>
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
        <h2 id="rc-h" className="sr-only">
          전표·증빙·은행 대사
        </h2>
        <div className="auto-types" aria-label="자동화 종류">
          {TYPES.map((t) => (
            <div key={t.name} className={`auto-type${t.ready ? " is-ready" : ""}`} aria-current={t.ready ? "true" : undefined}>
              <b>{t.name}</b>
              <span>{t.ready ? "사용 가능" : "준비 중"}</span>
            </div>
          ))}
        </div>

        <ol className="run-steps">
          <li>
            <div className="run-n">1</div>
            <div className="run-body">
              <h3>파일 두 개 받기</h3>
              <p>자동화 파일과 연습용 가상 자료입니다. 둘 다 회사 자료가 아니에요.</p>
              <div className="run-actions">
                <a className="btn primary" href="/downloads/recon-automation.xlsx" download="전표증빙은행대사_자동화.xlsx">
                  자동화 파일 받기
                </a>
                <a className="btn" href="/downloads/recon-sample-new.xlsx" download="대사_가상자료_30건.xlsx">
                  가상 자료 30건 받기
                </a>
              </div>
              <p className="run-meta">xlsx · 매크로·Power Query 없음 · Excel 2010 이상</p>
            </div>
          </li>
          <li>
            <div className="run-n">2</div>
            <div className="run-body">
              <h3>같은 이름 시트에 붙여넣기</h3>
              <p>가상 자료의 전표원본·분개원본·증빙원본·은행원본을 자동화 파일의 같은 시트 2행부터 붙여넣으면 바로 계산돼요. 안 바뀌면 F9.</p>
            </div>
          </li>
          <li>
            <div className="run-n">3</div>
            <div className="run-body">
              <h3>‘결과’ 시트 확인</h3>
              <p>미일치 → 검토 필요 → 정상 일치 순서로 보고, 담당 검토·승인 칸은 직접 적어요. 아래 표와 같으면 제대로 된 거예요.</p>
            </div>
          </li>
        </ol>

        <dl className="verdicts">
          <div className="v-ok">
            <dt>정상 일치</dt>
            <dd>모든 검사 통과. 회계 승인이라는 뜻은 아니에요.</dd>
          </div>
          <div className="v-warn">
            <dt>검토 필요</dt>
            <dd>예외가 하나 이상. 사유 칸에 원인이 적혀요.</dd>
          </div>
          <div className="v-bad">
            <dt>미일치</dt>
            <dd>맞는 은행 거래가 없음. 가장 먼저 확인해요.</dd>
          </div>
        </dl>

        <ReconPreview />

        <div className="recon-cols">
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
          </section>
          <section aria-labelledby="sf-h">
            <h3 id="sf-h">실제 자료는</h3>
            <p className="lede small-lede">회사가 허용한 PC의 Excel에서만 붙여넣어 쓰세요. 이 웹에는 올리는 기능이 없고, 파일은 내려받기만 됩니다.</p>
            <p className="dim small">
              규칙 원문:{" "}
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
