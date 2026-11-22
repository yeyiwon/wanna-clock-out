import { PromptLibrary } from "@/components/PromptLibrary";
import { SavedMethods } from "@/components/SavedMethods";
import { fmtDate } from "@/lib/calendar";
import { ensureData, refDate } from "@/lib/data";
import { NOTION_PAGES, NOTION_SNAPSHOT_DATE, PROMPTS } from "@/lib/prompts";

export const metadata = { title: "라이브러리 · 조간 대사표" };

export default async function LibraryPage() {
  await ensureData();
  return (
    <>
      <header className="page-title">
        <h1>라이브러리</h1>
        <p>개인 Notion 매뉴얼의 프롬프트를 찾고, 직접 검증한 작업 방법을 남깁니다.</p>
      </header>

      <div className="conn">
        <p>
          <b>Notion 연결 상태</b> <span className="tag mock">API 미연결</span>
        </p>
        <p className="meta">
          아래 {PROMPTS.length}개 문장은 {fmtDate(NOTION_SNAPSHOT_DATE, false)}에 개인 Notion 매뉴얼 6개 페이지에서 읽어 온 <b>읽기 전용 사본</b>입니다. Notion에서
          고친 내용은 자동 반영되지 않습니다. 실제 연결은 운영 → 연결 계획을 참고하세요.
        </p>
        <p className="meta">
          원본:{" "}
          <a href={NOTION_PAGES.main} target="_blank" rel="noreferrer">
            메인 가이드
          </a>{" "}
          ·{" "}
          <a href={NOTION_PAGES.deep} target="_blank" rel="noreferrer">
            심화 예제집
          </a>{" "}
          ·{" "}
          <a href={NOTION_PAGES.best6} target="_blank" rel="noreferrer">
            BEST 6
          </a>{" "}
          ·{" "}
          <a href={NOTION_PAGES.alerts} target="_blank" rel="noreferrer">
            알림 보관함
          </a>
        </p>
      </div>

      <section className="section" aria-labelledby="pl-h">
        <div className="section-head">
          <h2 id="pl-h">프롬프트·설정 검색</h2>
        </div>
        <PromptLibrary />
      </section>

      <section className="section" aria-labelledby="sm-h">
        <div className="section-head">
          <h2 id="sm-h">검증된 작업 방법</h2>
          <span className="tag">작동함 · 이 브라우저에 저장</span>
        </div>
        <p className="meta" style={{ marginBottom: 14 }}>
          결론 / 재사용 방법 / 출처·확인일만 남깁니다. Notion 자동 저장은 연결 전이므로, 저장 후 ‘Notion 형식 복사’로 개인 페이지에 붙여넣으세요.
        </p>
        <SavedMethods today={refDate()} />
      </section>

      <section className="section" aria-labelledby="ei-h">
        <div className="section-head">
          <h2 id="ei-h">공개 경제정보 기록</h2>
        </div>
        <p>
          브리핑 항목을 펼쳐 <b>Notion 기록 형식 복사</b>를 누르면 Notion ‘경제·금융 이슈 라이브러리’ 형식(날짜 / 요일 / 분야 / 제목 / 핵심 / 출처 / 확인할 일 / 확인
          상태)으로 복사됩니다. 라이브러리 데이터베이스가 아직 없다면 위 검색에서 ‘이슈 라이브러리 만들기’ 문장을 ChatGPT로 보내세요.
        </p>
      </section>
    </>
  );
}
