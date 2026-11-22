import { CloseChecklist } from "@/components/CloseChecklist";
import { CopyButton } from "@/components/CopyButton";
import { Downloads } from "@/components/Downloads";
import { Handoff } from "@/components/Handoff";
import { VoucherChecker } from "@/components/VoucherChecker";
import { ensureData, refDate } from "@/lib/data";
import { PROMPTS } from "@/lib/prompts";

export const metadata = { title: "도구함 · 조간 대사표" };

const P = (id: string) => PROMPTS.find((p) => p.id === id)!;

const POWER_QUERY = `// [쿼리 1] 취합 — 폴더 안 같은 양식 엑셀(.xlsx)의 첫 시트를 합친다
let
    폴더경로 = "C:\\연습\\취합대상",          // ← 가상 파일을 넣은 폴더로 바꾸기
    원본 = Folder.Files(폴더경로),
    엑셀만 = Table.SelectRows(원본, each Text.Lower([Extension]) = ".xlsx"
                and not Text.StartsWith([Name], "~$")),
    열이름통일 = (t as table) as table =>
        Table.RenameColumns(
            Table.TransformColumnNames(t, Text.Trim),
            {{"날짜", "일자"}, {"전표일자", "일자"}, {"금액(원)", "금액"}, {"계정", "계정과목"}},
            MissingField.Ignore),
    시트 = Table.AddColumn(엑셀만, "표", each
            let 파일 = [Name],
                데이터 = 열이름통일(Excel.Workbook([Content], true){0}[Data])
            in Table.AddColumn(데이터, "원본파일", each 파일)),
    합침 = Table.Combine(시트[표]),
    형식 = Table.TransformColumnTypes(합침, {{"일자", type date}, {"금액", type number}}, "ko-KR")
in
    형식

// [쿼리 2] 취합_오류 — 날짜·금액 형식이 깨진 행만 따로 본다
let 결과 = Table.SelectRowsWithErrors(취합) in 결과

// [쿼리 3] 취합_검산 — 원본 파일 행 수 합계와 비교한다
let
    표 = #table({"항목", "값"}, {
        {"결과 행 수", Table.RowCount(취합)},
        {"형식 오류 행 수", Table.RowCount(취합_오류)},
        {"금액 합계(오류 제외)", List.Sum(Table.RemoveRowsWithErrors(취합)[금액])}
    })
in 표`;

export default async function ToolsPage() {
  await ensureData();
  const ref = refDate();
  return (
    <>
      <header className="page-title">
        <h1>업무 도구함</h1>
        <p>매번 새로 만들지 않도록 검증 절차와 양식을 모아 둡니다. 실제 회사 파일은 회사가 승인한 Excel·ERP에서만 처리하고, 여기서는 가상 데이터로 방법을 확인합니다.</p>
      </header>

      <nav className="toc" aria-label="도구 목록">
        <a href="#voucher">전표 검증</a>
        <a href="#merge">엑셀 취합</a>
        <a href="#close">결산·보고서</a>
        <a href="#continue">AI로 이어서</a>
      </nav>

      <section className="section" id="voucher" aria-labelledby="v-h">
        <div className="section-head">
          <h2 id="v-h">전표 검증</h2>
          <span className="tag">작동함 · 브라우저 안에서만 처리</span>
        </div>
        <div className="tool-grid">
          <div>
            <VoucherChecker />
          </div>
          <aside className="tool-aside">
            <h3>검사 규칙</h3>
            <ol className="rules">
              <li>필수값 누락 — 전표번호·일자·계정과목·금액 (증빙번호 없음은 검토 필요)</li>
              <li>일자·금액 형식 오류, 한 줄 차대 동시 기재</li>
              <li>전표별 차변 합계 = 대변 합계</li>
              <li>다른 전표에서 같은 증빙번호 — 중복 ‘후보’로만 표시, 다른 달 같은 금액·계정이면 정기 반복 가능성 안내</li>
              <li>음수 금액 — 역분개·취소 확인</li>
            </ol>
            <p className="meta">입력값은 서버로 보내거나 저장하지 않습니다. 새로고침하면 사라집니다.</p>
            <div className="btn-row">
              <Handoff tool="claude" text={P("b4-voucher").text} id="tool:voucher" compact />
            </div>
          </aside>
        </div>
      </section>

      <section className="section" id="merge" aria-labelledby="m-h">
        <div className="section-head">
          <h2 id="m-h">엑셀 취합 및 정리</h2>
          <span className="tag mock">절차·코드 제공 — 이 앱에서 실행하지 않음</span>
        </div>
        <div className="tool-grid">
          <div className="steps">
            <ol>
              <li>가상 파일 3개를 한 폴더에 넣고 열 이름을 확인합니다.</li>
              <li>
                Excel <b>데이터 → 데이터 가져오기 → 기타 원본 → 빈 쿼리</b>를 만들고, 고급 편집기에 쿼리 1을 붙여넣어 이름을 <code>취합</code>으로 저장합니다.
              </li>
              <li>
                같은 방법으로 <code>취합_오류</code>, <code>취합_검산</code> 쿼리를 만듭니다.
              </li>
              <li>
                검산: <b>각 원본 파일 행 수의 합 = 결과 행 수</b>, 금액 합계가 원본 합계와 같은지 확인합니다.
              </li>
              <li>형식 오류 행은 원본을 고치지 말고 검토 목록으로 따로 정리합니다.</li>
            </ol>
            <p className="note warn">이 코드는 작성·문법 검토만 했고 실제 Excel에서 실행해 보지는 않았습니다. 처음에는 Claude에 검수를 맡긴 뒤 가상 파일로 시험하세요.</p>
          </div>
          <div>
            <pre className="code" tabIndex={0} aria-label="Power Query 코드">
              {POWER_QUERY}
            </pre>
            <div className="btn-row" style={{ marginTop: 10 }}>
              <CopyButton text={POWER_QUERY} label="코드 복사" />
              <Handoff tool="claude" text={`${P("b1-merge").text}\n\n아래 초안을 검수하고 문제를 고쳐줘:\n\n${POWER_QUERY}`} id="tool:merge" compact />
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="close" aria-labelledby="c-h">
        <div className="section-head">
          <h2 id="c-h">결산·보고서 템플릿</h2>
          <span className="tag">작동함 · 체크 상태는 이 브라우저에만 저장</span>
        </div>
        <div className="tool-grid">
          <CloseChecklist defaultMonth={ref.slice(0, 7)} />
          <aside className="tool-aside">
            <h3>양식 내려받기</h3>
            <p className="meta">빈 양식입니다. 수식(합계·차이·차이율)이 들어 있어 Excel에서 열면 계산됩니다.</p>
            <Downloads />
            <h3>설계부터 맡기기</h3>
            <ul className="plain-list">
              {["d2-close", "d3-cash13", "d4-variance"].map((id) => (
                <li key={id}>
                  <span>{P(id).title}</span>
                  <Handoff tool="claude" text={P(id).text} id={`tool:${id}`} compact />
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>

      <section className="section" id="continue" aria-labelledby="ai-h">
        <div className="section-head">
          <h2 id="ai-h">Claude·ChatGPT로 이어서 작업</h2>
          <span className="meta">API 비용 없음 — 쓰고 있는 앱으로 넘깁니다</span>
        </div>
        <p className="meta" style={{ marginBottom: 12 }}>
          누르면 프롬프트를 복사하고 새 탭으로 앱을 엽니다. 입력창이 미리 채워지지 않으면 붙여넣기 하세요. 역할 분담(Notion 매뉴얼 기준): ChatGPT는 조사·알림, Claude는 Excel·Power Query 설계와 검수.
        </p>
        <div className="table-scroll">
          <table className="ledger">
            <thead>
              <tr>
                <th>작업</th>
                <th>보낼 곳</th>
                <th>
                  <span className="sr-only">실행</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {PROMPTS.filter((p) => p.group === "BEST 6").map((p) => (
                <tr key={p.id}>
                  <td>{p.title}</td>
                  <td className="meta">{p.tool === "claude" ? "Claude" : "ChatGPT"}</td>
                  <td className="r">
                    <Handoff tool={p.tool} text={p.text} id={`best:${p.id}`} compact />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
