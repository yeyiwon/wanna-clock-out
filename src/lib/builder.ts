// 프롬프트 제조기: 작업 유형 + 빈칸 값 → 완성 프롬프트.
// API 호출 없이 템플릿을 조합한다. 입력값은 브라우저 밖으로 나가지 않는다.
// 각 유형의 뼈대는 Notion 매뉴얼의 문장(basedOn)을 따르며, 원문은 prompts.ts 한 곳에서만 관리한다.
import type { Tool } from "./prompts";

export type FieldDef =
  | { key: string; label: string; kind: "text"; placeholder: string; required?: boolean; hint?: string }
  | { key: string; label: string; kind: "area"; placeholder: string; required?: boolean; hint?: string }
  | { key: string; label: string; kind: "choice"; options: string[]; default: string }
  | { key: string; label: string; kind: "multi"; options: string[]; default: string[] };

export type Values = Record<string, string | string[]>;

export interface TaskType {
  id: string;
  name: string;
  blurb: string;
  basedOn: string[]; // prompts.ts id
  recommended: Tool;
  fields: FieldDef[];
  build: (v: Values) => Parts;
}

interface Parts {
  role: string;
  context: string[];
  task: string[];
  input?: string[];
  output: string[];
  checks: string[];
}

const s = (v: Values, k: string) => (typeof v[k] === "string" ? (v[k] as string).trim() : "");
const m = (v: Values, k: string) => (Array.isArray(v[k]) ? (v[k] as string[]) : []);
const or = (x: string, ph: string) => x || `[${ph}]`;
const list = (xs: string[], ph: string) => (xs.length ? xs.join(", ") : `[${ph}]`);

export const TASKS: TaskType[] = [
  {
    id: "voucher",
    name: "전표 검증",
    blurb: "누락·중복·차대 불일치를 찾는 검사 규칙",
    basedOn: ["b4-voucher", "d1-recon"],
    recommended: "claude",
    fields: [
      { key: "kind", label: "전표 종류", kind: "choice", options: ["일반전표", "매입·매출 전표", "경비 전표", "은행 거래내역 대사"], default: "일반전표" },
      { key: "cols", label: "가지고 있는 열", kind: "text", placeholder: "전표번호, 일자, 계정과목, 차변, 대변, 증빙번호, 적요", hint: "실제 값 말고 열 이름만" },
      { key: "focus", label: "중점 검사", kind: "multi", options: ["필수값 누락", "증빙번호 중복", "차대 불일치", "날짜·금액 형식", "정상 반복 거래 구분", "취소·역분개"], default: ["필수값 누락", "증빙번호 중복", "차대 불일치"] },
      { key: "apply", label: "적용 방식", kind: "choice", options: ["Excel 수식", "Power Query", "수작업 체크리스트"], default: "Excel 수식" },
    ],
    build: (v) => ({
      role: "회계 전표 검증 절차를 설계하는 실무 도우미",
      context: [`대상: ${s(v, "kind")}`, `입력 열: ${or(s(v, "cols"), "열 이름")}`],
      task: [
        `가상 전표 데이터를 기준으로 다음 항목의 검사 규칙을 만들어줘: ${list(m(v, "focus"), "검사 항목")}.`,
        "정상 반복 거래는 중복으로 확정하지 말고 사람이 검토할 후보로 표시해줘.",
        "결과는 '정상 / 검토 필요 / 오류'로 구분하고 각 판단 근거를 붙여줘.",
        `${s(v, "apply")}로 적용하는 방법을 단계별로 알려줘.`,
      ],
      output: ["검사 규칙 표 (규칙 · 판단 기준 · 결과 구분)", `${s(v, "apply")} 적용 순서`, "가상 테스트 데이터 10행과 기대 결과"],
      checks: ["입력 행 수와 결과 행 수가 같은지", "차변 합계와 대변 합계 검산", "정상 반복 거래가 오류로 잡히지 않는지"],
    }),
  },
  {
    id: "excel",
    name: "엑셀 취합·정리",
    blurb: "여러 파일을 하나로 합치고 검산",
    basedOn: ["b1-merge", "b6-claude"],
    recommended: "claude",
    fields: [
      { key: "files", label: "합칠 파일 수", kind: "choice", options: ["2~3개", "4~10개", "10개 이상", "매달 새로 추가됨"], default: "2~3개" },
      { key: "diff", label: "파일마다 다른 점", kind: "area", placeholder: "예: 날짜 형식이 다름, '금액'과 '금액(원)'처럼 열 이름이 다름", hint: "실제 거래처·금액은 넣지 마세요" },
      { key: "result", label: "원하는 결과", kind: "text", placeholder: "예: 월별·부서별 비용 합계 표", required: true },
      { key: "tool", label: "사용할 기능", kind: "choice", options: ["Power Query", "Excel 수식", "피벗 테이블"], default: "Power Query" },
    ],
    build: (v) => ({
      role: "Excel·Power Query로 반복 작업을 줄이는 자동화 설계 도우미",
      context: [`합칠 파일: 가상 엑셀 ${s(v, "files")}`, s(v, "diff") ? `파일 간 차이: ${s(v, "diff")}` : "파일 간 차이: [열 이름·날짜 형식 차이]"],
      task: [
        `${s(v, "tool")}로 가상 파일들을 합쳐 '${or(s(v, "result"), "원하는 결과")}'를 만드는 과정을 설계해줘.`,
        "열 이름과 날짜 형식을 통일하고, 원본 파일은 바꾸지 마.",
        "중복·누락·형식 오류는 따로 검토용 목록으로 빼줘.",
        "다음 달에 파일이 추가돼도 다시 실행만 하면 되도록 만들어줘.",
      ],
      output: ["따라 하는 순서 (클릭 단위)", s(v, "tool") === "Power Query" ? "Power Query M 코드와 각 단계 설명" : "사용할 수식과 넣을 위치", "가상 테스트 데이터"],
      checks: ["처리 전후 행 수", "처리 전후 금액 합계", "재실행 시 중복으로 쌓이지 않는지"],
    }),
  },
  {
    id: "close",
    name: "결산 관리",
    blurb: "마감 진행표와 경영진 보고 핵심",
    basedOn: ["d2-close"],
    recommended: "claude",
    fields: [
      { key: "cycle", label: "결산 주기", kind: "choice", options: ["월말", "분기말", "연말"], default: "월말" },
      { key: "focus", label: "챙길 항목", kind: "multi", options: ["증빙 누락", "승인 대기", "계정 잔액 급변", "연결조정", "외화 환산", "충당금", "역분개·일회성"], default: ["증빙 누락", "승인 대기", "계정 잔액 급변"] },
      { key: "reader", label: "보고 대상", kind: "choice", options: ["팀장", "경영진", "감사 대응"], default: "팀장" },
      { key: "days", label: "마감까지 남은 영업일", kind: "text", placeholder: "예: 5" },
    ],
    build: (v) => ({
      role: "상장사 결산 일정을 관리하는 재무 실무 도우미",
      context: [`가상의 상장사 ${s(v, "cycle")} 결산`, s(v, "days") ? `마감까지 ${s(v, "days")}영업일` : "마감 일정: [남은 영업일]"],
      task: [
        `다음 항목을 한눈에 볼 관리표를 설계해줘: ${list(m(v, "focus"), "챙길 항목")}.`,
        "위험도가 높은 항목부터 정렬하고 담당·기한·상태 칸을 넣어줘.",
        `${s(v, "reader")}에게 보고할 핵심 3건과 후속 조치 칸을 만들어줘.`,
      ],
      output: ["관리표 열 구성과 예시 5행 (가상)", "위험도 판단 기준", `${s(v, "reader")} 보고용 3줄 요약 틀`],
      checks: ["마감 전후 잔액 차이", "승인 권한이 맞는지", "연결조정·역분개·일회성 항목 표시"],
    }),
  },
  {
    id: "report",
    name: "보고서·손익 비교",
    blurb: "기간 비교표와 원인·가설 요약",
    basedOn: ["b2-pl", "d4-variance"],
    recommended: "chatgpt",
    fields: [
      { key: "base", label: "비교 기준", kind: "choice", options: ["전월 대비", "전년 동기 대비", "예산 대비"], default: "전월 대비" },
      { key: "metrics", label: "볼 지표", kind: "multi", options: ["매출", "매출원가", "판관비", "영업이익", "이익률", "환율 영향"], default: ["매출", "영업이익", "이익률"] },
      { key: "reader", label: "읽는 사람", kind: "choice", options: ["팀장", "경영진", "이사회"], default: "팀장" },
      { key: "length", label: "분량", kind: "choice", options: ["3줄 요약", "1쪽 보고", "표 중심"], default: "3줄 요약" },
    ],
    build: (v) => ({
      role: "재무 보고서를 간결하게 쓰는 분석 도우미",
      context: [`가상의 3개월 손익 자료, ${s(v, "base")} 비교`, `읽는 사람: ${s(v, "reader")}`],
      task: [
        `${list(m(v, "metrics"), "지표")}의 ${s(v, "base")} 금액·비율 변화를 표로 만들어줘. 계산식도 보여줘.`,
        "물량·가격·환율·원가·일회성·시점 차이를 나눠서 보고, 증거 없는 원인은 '확인 필요'로 남겨줘.",
        "확인된 원인과 확인이 필요한 가설을 분리해줘.",
      ],
      output: [`${s(v, "length")} 형식`, "변화가 큰 항목 상위 5개", "다음에 확인할 증빙 종류"],
      checks: ["비교 기간·단위가 맞는지", "환율 기준일", "계절성·일회성 항목 분리"],
    }),
  },
  {
    id: "econ",
    name: "경제·공시 분석",
    blurb: "공개 정보로 실무 영향 정리",
    basedOn: ["b3-issues", "d5-standards"],
    recommended: "chatgpt",
    fields: [
      { key: "topics", label: "주제", kind: "multi", options: ["금리", "환율", "공시", "회계 제도", "세무"], default: ["금리", "환율", "공시"] },
      { key: "period", label: "기간", kind: "choice", options: ["지난 7일", "지난 30일", "이번 분기"], default: "지난 7일" },
      { key: "watch", label: "관심 종목·업종 (선택)", kind: "text", placeholder: "예: 반도체 업종, 005930" },
      { key: "impact", label: "영향 관점", kind: "multi", options: ["외화 환산", "차입 이자", "공정가치 평가", "공시 일정", "세무 일정"], default: ["외화 환산", "차입 이자"] },
    ],
    build: (v) => ({
      role: "공개 정보를 조사해 상장사 재무팀에 필요한 변화만 정리하는 리서치 도우미",
      context: [`기간: ${s(v, "period")}`, s(v, "watch") ? `관심 종목·업종: ${s(v, "watch")}` : "관심 종목·업종: 없음"],
      task: [
        `${s(v, "period")} ${list(m(v, "topics"), "주제")} 관련 공식 발표 중 중요한 변화 3~5개만 조사해줘.`,
        "각 항목마다 이전 상태 → 현재 변화, 발표일·시행일, 공식 원문 링크를 적어줘.",
        `실무 영향은 ${list(m(v, "impact"), "영향 관점")} 관점에서 한 줄씩 정리해줘.`,
        "확정 / 예정 / 추측을 구분하고, 확인하지 못한 내용은 빼줘.",
      ],
      output: ["항목별: 제목 · 기준 날짜 · 수치 · 출처 링크 · 실무 영향 · 확인할 일", "맨 위에 3줄 요약"],
      checks: ["수치의 기준 날짜·시각", "공식 원문인지", "매매 판단을 대신하지 않는지"],
    }),
  },
  {
    id: "cash",
    name: "현금흐름 예측",
    blurb: "시나리오별 최저 잔액 비교",
    basedOn: ["d3-cash13"],
    recommended: "claude",
    fields: [
      { key: "span", label: "예측 기간", kind: "choice", options: ["13주", "6개월", "12개월"], default: "13주" },
      { key: "vars", label: "반영할 변수", kind: "multi", options: ["미수금 연체", "지급기일 집중", "입금 2주 지연", "환율 변동", "금리 변동"], default: ["미수금 연체", "지급기일 집중", "입금 2주 지연"] },
      { key: "min", label: "최소 유동성 기준 (선택)", kind: "text", placeholder: "예: 월 고정비의 2배" },
    ],
    build: (v) => ({
      role: "자금 담당자를 돕는 현금흐름 예측표 설계 도우미",
      context: [`가상의 ${s(v, "span")} 현금흐름`, s(v, "min") ? `최소 유동성 기준: ${s(v, "min")}` : "최소 유동성 기준: [기준]"],
      task: [
        `${s(v, "span")} 현금흐름 예측표를 설계해줘. 확정 입금·지급과 불확실한 예상 항목을 구분해줘.`,
        `다음 변수를 반영해줘: ${list(m(v, "vars"), "변수")}.`,
        "기준 / 보수 / 악화 시나리오의 예상 최저 잔액을 비교해줘.",
        "매주 예측과 실제 차이를 기록할 칸을 만들어줘.",
      ],
      output: ["표 구조 (행·열)", "시나리오 가정표", "가상 예시 값"],
      checks: ["미수·미지급 중복 집계", "계약상 지급 조건", "최소 유동성 가정"],
    }),
  },
  {
    id: "automate",
    name: "업무 자동화 평가",
    blurb: "반복 작업을 얼마나 줄일 수 있는지",
    basedOn: ["b5-time"],
    recommended: "chatgpt",
    fields: [
      { key: "steps", label: "지금 하는 순서", kind: "area", placeholder: "예: ERP에서 내려받기 → 엑셀 3개 붙이기 → 피벗 → 메일로 보고", required: true, hint: "회사 이름·실제 수치 없이 흐름만" },
      { key: "freq", label: "주 몇 회", kind: "text", placeholder: "예: 2" },
      { key: "mins", label: "1회 걸리는 시간(분)", kind: "text", placeholder: "예: 40" },
    ],
    build: (v) => ({
      role: "업무 흐름을 분석해 가장 쉬운 자동화를 찾아 주는 업무 개선 도우미",
      context: [`지금 순서: ${or(s(v, "steps"), "작업 순서")}`, `빈도: 주 ${or(s(v, "freq"), "횟수")}회, 1회 ${or(s(v, "mins"), "분")}분`],
      task: [
        "Excel 기본 기능으로 없앨 수 있는 단계부터 찾아줘.",
        "자동화 전후의 시간 절감 가정, 오류 위험, 필요한 검증을 비교해줘.",
        "새 도구가 꼭 필요한 경우에만 추천하고, 이유와 비용을 적어줘.",
      ],
      output: ["단계별 개선안 표 (현재 → 개선 · 절감 시간 · 위험)", "가장 먼저 해볼 1가지"],
      checks: ["회사 승인 도구인지", "원본 보존", "사람이 최종 확인하는 단계"],
    }),
  },
];

export const BASE_RULES = [
  "회사 실제 장부·거래처·계좌·급여 자료는 요청하지 말고, 가상 데이터와 공개 정보로만 도와줘.",
  "확인된 사실과 추정을 구분하고, 실행·확인하지 않은 것은 완료했다고 말하지 마.",
  "결론과 실행 방법부터 간결하게 써줘.",
  "분개·세무 판단과 승인은 담당자 검토 대상으로 표시해줘.",
];

export function initialValues(t: TaskType): Values {
  const v: Values = {};
  for (const f of t.fields) v[f.key] = f.kind === "choice" ? f.default : f.kind === "multi" ? [...f.default] : "";
  return v;
}

export function missingRequired(t: TaskType, v: Values): string[] {
  return t.fields.filter((f) => (f.kind === "text" || f.kind === "area") && f.required && !s(v, f.key)).map((f) => f.label);
}

/** ChatGPT는 마크다운 제목, Claude는 XML 태그 구조가 잘 먹힌다 */
export function compose(t: TaskType, v: Values, tool: Tool, extra = ""): string {
  const p = t.build(v);
  const rules = [...BASE_RULES, ...(extra.trim() ? [extra.trim()] : [])];
  const bullets = (xs: string[]) => xs.map((x) => `- ${x}`).join("\n");
  const numbered = (xs: string[]) => xs.map((x, i) => `${i + 1}. ${x}`).join("\n");
  if (tool === "claude") {
    return [
      `너는 ${p.role}야.`,
      "",
      `<context>\n${bullets(p.context)}\n</context>`,
      "",
      `<task>\n${numbered(p.task)}\n</task>`,
      "",
      `<output_format>\n${bullets(p.output)}\n</output_format>`,
      "",
      `<verification>\n결과 끝에 다음을 어떻게 검산하는지 적어줘:\n${bullets(p.checks)}\n</verification>`,
      "",
      `<rules>\n${bullets(rules)}\n</rules>`,
      "",
      "빠진 정보가 있으면 추측하지 말고 먼저 짧게 질문해줘.",
    ].join("\n");
  }
  return [
    `## 역할\n너는 ${p.role}야.`,
    `## 상황\n${bullets(p.context)}`,
    `## 할 일\n${numbered(p.task)}`,
    `## 결과 형식\n${bullets(p.output)}`,
    `## 검산\n결과 끝에 다음 검산 방법을 적어줘:\n${bullets(p.checks)}`,
    `## 지켜야 할 것\n${bullets(rules)}`,
    "빠진 정보가 있으면 추측하지 말고 먼저 짧게 질문해줘.",
  ].join("\n\n");
}
