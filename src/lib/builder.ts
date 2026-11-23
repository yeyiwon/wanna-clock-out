// 프롬프트 제조기 — Notion 기본 프롬프트의 '지정된 빈칸'에만 값을 넣는다.
// · 본문은 prompts.ts(Notion 사본) 한 곳에서만 관리한다. 여기에는 '어느 구절을 무엇으로 바꿀지'만 적는다.
// · 공통 지침·검산 기준도 Notion의 프로젝트 지침·검수 기준 문장에서 가져온다.
// · API 호출 없음. 브라우저에서만 조립한다. (이 파일은 외부 모듈을 import 하지 않아 node 로 바로 테스트된다)

export type Tool = "chatgpt" | "claude";

export interface PromptSource {
  id: string;
  title: string;
  text: string;
  check?: string;
}

export type SlotKind = "text" | "area" | "choice" | "multi" | "number";

export interface Slot {
  key: string;
  label: string;
  kind: SlotKind;
  /** 기본 프롬프트 안에서 바꿀 구절. 정확히 한 번 나와야 한다 (테스트로 검사) */
  find: string;
  /** 값 → 넣을 구절. 생략하면 값 그대로 */
  render?: (v: string) => string;
  options?: string[];
  default?: string | string[];
  placeholder?: string;
  hint?: string;
  required?: boolean;
  /** 개인 기기 저장 가능 여부. 자유 입력은 민감정보 보호를 위해 기본적으로 저장하지 않는다 */
  savable?: boolean;
}

export interface ContextField {
  key: string;
  label: string;
  placeholder: string;
  /** '참고 상황'에 붙는 줄의 앞말 */
  lead: string;
}

export interface Task {
  id: string;
  name: string;
  blurb: string;
  base: string; // 기본 프롬프트 id (Notion 사본)
  checkFrom?: string; // 검수 기준을 가져올 Notion 문장 id
  recommended: Tool;
  why: string; // 추천 이유
  slots: Slot[];
  context?: ContextField[];
}

const joinList = (v: string) => v.split("|").filter(Boolean).join(", ");

export const TASKS: Task[] = [
  {
    id: "voucher",
    name: "전표 검증",
    blurb: "누락·중복·차대 불일치 검사 규칙",
    base: "b4-voucher",
    checkFrom: "d1-recon",
    recommended: "claude",
    why: "Excel 수식·검사 절차를 설계하고 검수하는 데는 Claude가 맞아요.",
    slots: [
      { key: "kind", label: "어떤 전표인가요?", kind: "choice", find: "가상 전표로", render: (v) => `가상 ${v}로`, options: ["전표", "매입·매출 전표", "경비 전표", "법인카드 전표"], default: "전표", savable: true },
      {
        key: "focus",
        label: "무엇을 검사할까요?",
        kind: "multi",
        find: "필수값 누락, 증빙번호 중복, 금액 합계·차대 불일치",
        render: joinList,
        options: ["필수값 누락", "증빙번호 중복", "금액 합계·차대 불일치", "날짜·금액 형식 오류", "취소·역분개"],
        default: ["필수값 누락", "증빙번호 중복", "금액 합계·차대 불일치"],
        required: true,
        savable: true,
      },
      { key: "apply", label: "어디에 적용할까요?", kind: "choice", find: "Excel에서", render: (v) => `${v}에서`, options: ["Excel", "Power Query", "Google 스프레드시트"], default: "Excel", savable: true },
    ],
    context: [{ key: "cols", label: "가지고 있는 열 이름 (선택)", placeholder: "예: 전표번호, 일자, 계정과목, 차변, 대변, 증빙번호", lead: "입력 열" }],
  },
  {
    id: "excel",
    name: "엑셀 취합",
    blurb: "여러 파일을 하나로 합치고 검산",
    base: "b1-merge",
    recommended: "claude",
    why: "Power Query 단계 설계와 재실행 검증은 Claude가 꼼꼼해요.",
    slots: [
      { key: "count", label: "합칠 파일 수", kind: "number", find: "3개", render: (v) => `${v}개`, default: "3", placeholder: "3", savable: true },
      { key: "tool", label: "사용할 기능", kind: "choice", find: "Power Query", options: ["Power Query", "Excel 수식", "피벗 테이블"], default: "Power Query", savable: true },
      { key: "unify", label: "통일할 것", kind: "multi", find: "열 이름·날짜 형식", render: (v) => v.split("|").filter(Boolean).join("·"), options: ["열 이름", "날짜 형식", "금액 단위", "부서·계정 코드"], default: ["열 이름", "날짜 형식"], required: true, savable: true },
    ],
    context: [
      { key: "goal", label: "원하는 결과 (선택)", placeholder: "예: 월별·부서별 비용 합계 표", lead: "원하는 결과" },
      { key: "diff", label: "파일마다 다른 점 (선택)", placeholder: "예: 어떤 파일은 '금액(원)', 어떤 파일은 '금액'", lead: "파일 간 차이" },
    ],
  },
  {
    id: "close",
    name: "결산 관리",
    blurb: "마감 관리표와 보고 핵심",
    base: "d2-close",
    checkFrom: "d2-close",
    recommended: "claude",
    why: "관리표 구조 설계는 Claude, 보고 문장 다듬기는 ChatGPT도 좋아요.",
    slots: [
      { key: "cycle", label: "결산 주기", kind: "choice", find: "월말 결산", render: (v) => `${v} 결산`, options: ["월말", "분기말", "반기말", "연말"], default: "월말", savable: true },
      {
        key: "items",
        label: "한눈에 볼 항목",
        kind: "multi",
        find: "마감 진행 상태, 누락된 증빙, 승인 대기, 계정 잔액 급변,\n연결조정 미처리 항목",
        render: joinList,
        options: ["마감 진행 상태", "누락된 증빙", "승인 대기", "계정 잔액 급변", "연결조정 미처리 항목", "외화 환산", "충당금 검토"],
        default: ["마감 진행 상태", "누락된 증빙", "승인 대기", "계정 잔액 급변", "연결조정 미처리 항목"],
        required: true,
        savable: true,
      },
      { key: "reader", label: "누구에게 보고하나요?", kind: "choice", find: "경영진에게", render: (v) => `${v}에게`, options: ["팀장", "경영진", "감사인"], default: "경영진", savable: true },
      { key: "top", label: "핵심 보고 건수", kind: "number", find: "핵심 3건", render: (v) => `핵심 ${v}건`, default: "3", placeholder: "3", savable: true },
    ],
    context: [{ key: "days", label: "마감까지 남은 영업일 (선택)", placeholder: "예: 5", lead: "마감까지 남은 영업일" }],
  },
  {
    id: "report",
    name: "손익 보고서",
    blurb: "기간 비교표와 3줄 요약",
    base: "b2-pl",
    checkFrom: "d4-variance",
    recommended: "chatgpt",
    why: "표 정리와 보고 문장 요약은 ChatGPT가 빠르고 자연스러워요.",
    slots: [
      { key: "span", label: "자료 기간", kind: "choice", find: "3개월", options: ["3개월", "6개월", "12개월"], default: "3개월", savable: true },
      { key: "metrics", label: "볼 지표", kind: "multi", find: "매출·비용·영업이익·이익률", render: (v) => v.split("|").filter(Boolean).join("·"), options: ["매출", "비용", "매출원가", "판관비", "영업이익", "이익률"], default: ["매출", "비용", "영업이익", "이익률"], required: true, savable: true },
      { key: "base", label: "비교 기준", kind: "choice", find: "전월 대비", options: ["전월 대비", "전년 동기 대비", "예산 대비"], default: "전월 대비", savable: true },
      { key: "length", label: "요약 분량", kind: "choice", find: "3줄로 요약", render: (v) => `${v}로 요약`, options: ["3줄", "5줄", "한 문단"], default: "3줄", savable: true },
    ],
    context: [{ key: "reader", label: "읽는 사람 (선택)", placeholder: "예: 팀장", lead: "읽는 사람" }],
  },
  {
    id: "econ",
    name: "경제·공시 조사",
    blurb: "공개 정보로 실무 영향 정리",
    base: "b3-issues",
    checkFrom: "d5-standards",
    recommended: "chatgpt",
    why: "최신 공개 정보 검색은 웹 검색이 되는 ChatGPT가 편해요.",
    slots: [
      { key: "period", label: "기간", kind: "choice", find: "지난 7일", options: ["지난 7일", "지난 14일", "지난 30일", "이번 분기"], default: "지난 7일", savable: true },
      { key: "topics", label: "주제", kind: "multi", find: "금리·환율·공시·회계 제도 변경", render: (v) => v.split("|").filter(Boolean).join("·"), options: ["금리", "환율", "공시", "회계 제도 변경", "세무 제도 변경"], default: ["금리", "환율", "공시", "회계 제도 변경"], required: true, savable: true },
      { key: "count", label: "몇 개만 볼까요?", kind: "number", find: "중요한 변화 3개만", render: (v) => `중요한 변화 ${v}개만`, default: "3", placeholder: "3", savable: true },
    ],
    context: [{ key: "watch", label: "관심 업종·종목 (선택)", placeholder: "예: 반도체 업종, 005930", lead: "관심 업종·종목" }],
  },
  {
    id: "cash",
    name: "현금흐름 예측",
    blurb: "시나리오별 최저 잔액 비교",
    base: "d3-cash13",
    checkFrom: "d3-cash13",
    recommended: "claude",
    why: "시나리오 표 설계와 가정 검토는 Claude가 맞아요.",
    slots: [
      { key: "span", label: "예측 기간", kind: "choice", find: "13주", options: ["13주", "6개월", "12개월"], default: "13주", savable: true },
      { key: "vars", label: "반영할 변수", kind: "multi", find: "미수금 연체, 지급기일 집중, 입금 2주 지연", render: joinList, options: ["미수금 연체", "지급기일 집중", "입금 2주 지연", "환율 변동", "금리 변동"], default: ["미수금 연체", "지급기일 집중", "입금 2주 지연"], required: true, savable: true },
    ],
    context: [{ key: "min", label: "최소 유동성 기준 (선택)", placeholder: "예: 월 고정비의 2배", lead: "최소 유동성 기준" }],
  },
  {
    id: "recon",
    name: "전표·은행 대사",
    blurb: "전표·증빙·은행 내역 맞춰보기",
    base: "d1-recon",
    checkFrom: "d1-recon",
    recommended: "claude",
    why: "판정 규칙과 예외 처리를 꼼꼼히 설계하는 일은 Claude가 맞아요.",
    slots: [
      { key: "targets", label: "무엇끼리 맞춰볼까요?", kind: "multi", find: "전표·증빙·은행 거래내역", render: (v) => v.split("|").filter(Boolean).join("·"), options: ["전표", "증빙", "은행 거래내역", "카드 승인내역", "매출채권 원장"], default: ["전표", "증빙", "은행 거래내역"], required: true, savable: true },
      {
        key: "risks",
        label: "고려할 예외",
        kind: "multi",
        find: "증빙번호 중복, 차대 불일치, 누락, 부분입금, 취소,\n결제일 시차, 수수료",
        render: joinList,
        options: ["증빙번호 중복", "차대 불일치", "누락", "부분입금", "취소", "결제일 시차", "수수료", "외화 환산 차이"],
        default: ["증빙번호 중복", "차대 불일치", "누락", "부분입금", "취소", "결제일 시차", "수수료"],
        required: true,
        savable: true,
      },
    ],
    context: [{ key: "volume", label: "월 대략 건수 (선택)", placeholder: "예: 500건 내외", lead: "월 처리 건수" }],
  },
  {
    id: "variance",
    name: "예산·실적 차이",
    blurb: "차이 원인 분리와 확인할 증빙",
    base: "d4-variance",
    checkFrom: "d4-variance",
    recommended: "claude",
    why: "원인 분리 표 설계는 Claude, 보고 문장 요약은 ChatGPT가 편해요.",
    slots: [
      { key: "compare", label: "무엇을 비교할까요?", kind: "multi", find: "예산·실적·전년 동기", render: (v) => v.split("|").filter(Boolean).join("·"), options: ["예산", "실적", "전년 동기", "전월", "수정 예산"], default: ["예산", "실적", "전년 동기"], required: true, savable: true },
      { key: "causes", label: "나눠 볼 원인", kind: "multi", find: "물량·가격·환율·원가·일회성·회계상 시점 차이", render: (v) => v.split("|").filter(Boolean).join("·"), options: ["물량", "가격", "환율", "원가", "일회성", "회계상 시점 차이", "믹스(구성비)"], default: ["물량", "가격", "환율", "원가", "일회성", "회계상 시점 차이"], required: true, savable: true },
      { key: "top", label: "변화 큰 항목 몇 개", kind: "number", find: "변화가 큰 항목 5개", render: (v) => `변화가 큰 항목 ${v}개`, default: "5", placeholder: "5", savable: true },
    ],
    context: [{ key: "unit", label: "금액 단위 (선택)", placeholder: "예: 백만원", lead: "금액 단위" }],
  },
  {
    id: "standards",
    name: "기준·공시 변경",
    blurb: "K-IFRS·감사·공시 변경 조사",
    base: "d5-standards",
    checkFrom: "d5-standards",
    recommended: "chatgpt",
    why: "최신 공식 발표 검색은 웹 검색이 되는 ChatGPT가 편해요.",
    slots: [
      { key: "period", label: "언제 공개된 것", kind: "choice", find: "최근 공개된", options: ["최근 공개된", "지난 30일간 공개된", "이번 분기에 공개된", "올해 공개된"], default: "최근 공개된", savable: true },
      { key: "areas", label: "분야", kind: "multi", find: "K-IFRS·외부감사·내부회계·공시", render: (v) => v.split("|").filter(Boolean).join("·"), options: ["K-IFRS", "외부감사", "내부회계", "공시", "세법"], default: ["K-IFRS", "외부감사", "내부회계", "공시"], required: true, savable: true },
    ],
    context: [{ key: "industry", label: "업종·규모 (선택)", placeholder: "예: 제조업, 자산 2조 미만", lead: "회사 유형" }],
  },
  {
    id: "automate",
    name: "업무시간 줄이기",
    blurb: "반복 작업에서 없앨 단계 찾기",
    base: "b5-time",
    recommended: "chatgpt",
    why: "업무 흐름 분석과 개선안 비교는 ChatGPT로 시작해요.",
    slots: [
      { key: "steps", label: "지금 하는 순서", kind: "area", find: "[작업 순서]", placeholder: "예: 파일 내려받기 → 엑셀 3개 붙이기 → 피벗 → 보고 메일", hint: "회사 이름·실제 수치 없이 흐름만", required: true },
      { key: "freq", label: "주 몇 회", kind: "number", find: "[횟수]", placeholder: "2", required: true, savable: true },
      { key: "mins", label: "한 번에 몇 분", kind: "number", find: "[분]", render: (v) => `${v}분`, placeholder: "40", required: true, savable: true },
    ],
  },
];

export type Values = Record<string, string>; // multi 는 '|' 로 이어 붙인 문자열

export function initialValues(t: Task): Values {
  const v: Values = {};
  for (const s of t.slots) v[s.key] = Array.isArray(s.default) ? s.default.join("|") : (s.default ?? "");
  for (const c of t.context ?? []) v[c.key] = "";
  return v;
}

export function missingRequired(t: Task, v: Values): string[] {
  return t.slots.filter((s) => s.required && !(v[s.key] ?? "").trim()).map((s) => s.label);
}

/** 기본 프롬프트의 지정 구절만 바꾼다. 빈 선택값이면 Notion 원문 구절을 그대로 두고, 빈 필수값은 [항목] 자리표시 */
export function fillBase(t: Task, src: PromptSource, v: Values): string {
  let text = src.text;
  for (const s of t.slots) {
    const raw = (v[s.key] ?? "").trim();
    let rep: string;
    if (!raw) rep = s.required && !s.find.startsWith("[") ? `[${s.label}]` : s.find;
    else rep = s.render ? s.render(raw) : raw;
    const i = text.indexOf(s.find);
    if (i < 0) continue; // 원문이 바뀐 경우 — 테스트에서 잡는다
    text = text.slice(0, i) + rep + text.slice(i + s.find.length);
  }
  return text;
}

/** Notion 프로젝트 지침에서 공통 지침 줄을 고른다 (복사가 아니라 원문 줄 참조) */
const PROFILE_LINES: Record<Tool, { from: string; prefixes: string[] }> = {
  chatgpt: { from: "s-gpt-rules", prefixes: ["역할:", "답변:", "회계·세무·규정:", "재무 분석:", "숫자:", "보안:", "권한:"] },
  claude: { from: "s-claude-rules", prefixes: ["역할:", "먼저 ", "원본은", "작성만", "회계 분개", "금액·비율 계산", "회사 파일", "짧은 순서"] },
};

export function profileLines(tool: Tool, find: (id: string) => PromptSource | undefined): string[] {
  const p = PROFILE_LINES[tool];
  const src = find(p.from);
  if (!src) return [];
  return src.text.split("\n").filter((l) => p.prefixes.some((x) => l.startsWith(x)));
}

export const OUTPUT_FORMATS = ["표와 3줄 요약", "단계별 순서", "Excel 수식·Power Query 코드 포함", "보고용 문단"];

export function compose(opts: {
  task: Task;
  values: Values;
  tool: Tool;
  format: string;
  find: (id: string) => PromptSource | undefined;
}): string {
  const { task, values, tool, format, find } = opts;
  const base = find(task.base);
  if (!base) return "";
  const body = fillBase(task, base, values);
  const profile = profileLines(tool, find);
  const ctx = (task.context ?? []).map((c) => [c.lead, (values[c.key] ?? "").trim()] as const).filter(([, x]) => x);
  const check = task.checkFrom ? find(task.checkFrom)?.check : undefined;
  // Notion 'AI 적극 설정' 문장 중 보안 줄을 그대로 가져온다 (모든 작업·모든 AI에 공통)
  const safety = find("s-proactive")?.text.split("\n").find((l) => l.startsWith("회사 기밀 자료는"));
  const quality = [
    ...(check ? [`검수: ${check}`] : []),
    ...(safety ? [safety] : []),
    `결과 형식: ${format}`,
    "확인된 사실과 추정을 구분하고, 빠진 정보는 추측하지 말고 먼저 짧게 질문해줘.",
  ];
  const lines = (xs: string[]) => xs.map((x) => `- ${x}`).join("\n");
  if (tool === "claude") {
    return [
      `<instructions>\n${profile.join("\n")}\n</instructions>`,
      `<task>\n${body}\n</task>`,
      ...(ctx.length ? [`<context>\n${lines(ctx.map(([a, b]) => `${a}: ${b}`))}\n</context>`] : []),
      `<quality>\n${lines(quality)}\n</quality>`,
    ].join("\n\n");
  }
  return [
    `[내 업무 지침]\n${profile.join("\n")}`,
    `[요청]\n${body}`,
    ...(ctx.length ? [`[참고 상황]\n${lines(ctx.map(([a, b]) => `${a}: ${b}`))}`] : []),
    `[품질 기준]\n${lines(quality)}`,
  ].join("\n\n");
}

/** 자유 입력에 민감정보로 보이는 값이 있는지 (경고만, 막지는 않음) */
export function looksSensitive(text: string): string | null {
  if (/\d{6}-?[1-4]\d{6}/.test(text)) return "주민등록번호처럼 보이는 숫자";
  if (/\d{2,6}-\d{2,6}-\d{2,8}/.test(text)) return "계좌·전화번호처럼 보이는 숫자";
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text)) return "이메일 주소";
  if (/\d[\d,]{8,}/.test(text)) return "큰 금액이나 긴 번호";
  return null;
}

/** 저장 가능한 값만 남긴다 (자유 입력·참고 상황은 저장하지 않음) */
export function savableValues(t: Task, v: Values): Values {
  const out: Values = {};
  for (const s of t.slots) if (s.savable && v[s.key] !== undefined) out[s.key] = v[s.key];
  return out;
}

/**
 * 좋은 프롬프트 체크: 완성된 글에 실무에 필요한 요소가 실제로 들어 있는지 본다.
 * (직접 고친 글에도 그대로 적용된다 — 고치다가 중요한 줄을 지우면 표시가 바뀐다)
 */
export const QUALITY_RULES: { id: string; label: string; why: string; test: (t: string) => boolean }[] = [
  { id: "role", label: "역할 지정", why: "AI가 재무 실무자 관점으로 답하게 함", test: (t) => /역할:|너는 .+야/.test(t) },
  { id: "safe", label: "가상·공개 데이터만", why: "회사 실자료 없이 방법을 익힘", test: (t) => /가상|공개 정보/.test(t) },
  { id: "secure", label: "회사 자료 금지 규칙", why: "AI가 실제 장부·계좌를 요청하지 않게", test: (t) => /(회사|ERP|계좌|장부)[^\n]*(않|마\.|마$|금지|하지 않기)/m.test(t) },
  { id: "check", label: "검산·검수 기준", why: "결과가 맞는지 확인할 방법을 함께 받음", test: (t) => /검산|검수|검증/.test(t) },
  { id: "numbers", label: "숫자 재계산 요구", why: "AI 계산 실수를 Excel로 잡아냄", test: (t) => /계산식|다시 계산/.test(t) },
  { id: "format", label: "결과 형식 지정", why: "바로 쓸 수 있는 모양으로 받음", test: (t) => /결과 형식|표|순서|요약|목록/.test(t) },
  { id: "facts", label: "사실·추정 구분", why: "지어낸 내용과 확인된 내용을 구별", test: (t) => /사실과 추정|확정\/예정|추측|확인 필요|확인하지 않은|실행하지 않았/.test(t) },
  {
    id: "blanks",
    label: "빈칸 모두 채움",
    why: "[ ] 자리표시가 남아 있지 않음",
    // 섹션 제목([요청] 등 한 줄 전체)은 빈칸이 아니므로 빼고 본다
    test: (t) => !/\[[^\]\n]{1,30}\]/.test(t.replace(/^\[(내 업무 지침|요청|참고 상황|품질 기준)\]$/gm, "")),
  },
];

export function qualityChecks(text: string) {
  return QUALITY_RULES.map((r) => ({ id: r.id, label: r.label, why: r.why, ok: r.test(text) }));
}
