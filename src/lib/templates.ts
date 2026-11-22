// 결산·보고서 양식 (CSV). 엑셀에서 열면 수식이 계산된다. 값은 비어 있다.

const COLS = "DEFGHIJKLMNOP".split(""); // W1~W13

function csv(rows: (string | number)[][]): string {
  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + rows.map((r) => r.map(esc).join(",")).join("\n");
}

export function cash13Csv(): string {
  const head = ["구분", "항목", "성격", ...COLS.map((_, i) => `W${i + 1}`), "13주 합계"];
  const row = (a: string, b: string, c: string, f: (col: string, i: number) => string, sum = true, r?: number) => [
    a,
    b,
    c,
    ...COLS.map((col, i) => f(col, i)),
    sum && r ? `=SUM(D${r}:P${r})` : "",
  ];
  return csv([
    head,
    row("잔액", "기초 현금", "", (col, i) => (i === 0 ? "" : `=${COLS[i - 1]}8`), false),
    row("입금", "영업 입금", "확정", () => "", true, 3),
    row("입금", "영업 입금", "예상(불확실)", () => "", true, 4),
    row("지급", "영업 지급", "확정", () => "", true, 5),
    row("지급", "영업 지급", "예상(불확실)", () => "", true, 6),
    row("합계", "순현금흐름", "", (col) => `=${col}3+${col}4-${col}5-${col}6`, true, 7),
    row("잔액", "기말 현금", "", (col) => `=${col}2+${col}7`, false),
    row("기준", "최소 유동성", "가정", () => "", false),
    row("판단", "여유(부족)", "", (col) => `=${col}8-${col}9`, false),
    row("실적", "실제 기말 현금", "주간 기록", () => "", false),
    row("실적", "예측 차이", "", (col) => `=IF(${col}11="","",${col}11-${col}8)`, false),
    [],
    ["메모", "시나리오(기준/보수/악화)는 이 시트를 복제해 입금 지연·지급 집중 가정을 바꿔 비교하세요. 가상 수치로 먼저 연습하세요."],
  ]);
}

export function varianceCsv(): string {
  const head = ["계정", "예산", "실적", "차이", "차이율", "전년 동기", "전년 대비", "원인 구분", "근거·증빙", "확인 상태"];
  const rows: (string | number)[][] = [head];
  for (let r = 2; r <= 21; r++) {
    rows.push(["", "", "", `=C${r}-B${r}`, `=IF(B${r}=0,"",D${r}/B${r})`, "", `=IF(F${r}="","",C${r}-F${r})`, "", "", "확인 필요"]);
  }
  rows.push([]);
  rows.push(["원인 구분 예시", "물량 / 가격 / 환율 / 원가 / 일회성 / 회계상 시점 차이 — 증거 없는 원인은 '확인 필요'로 남깁니다."]);
  return csv(rows);
}

export const CLOSE_CHECKLIST: { id: string; text: string; hint?: string }[] = [
  { id: "bank", text: "전 계좌 은행 잔액 대사", hint: "장부 잔액 vs 은행 잔액, 미달 항목 목록화" },
  { id: "cutoff", text: "매출·매입 기간귀속(cut-off) 확인" },
  { id: "accrual", text: "미지급비용·선급비용 계상" },
  { id: "depr", text: "감가상각·무형자산상각 반영" },
  { id: "fx", text: "외화 자산·부채 환산", hint: "적용 환율의 기준일과 출처 기록" },
  { id: "allow", text: "대손·재고 평가충당금 검토" },
  { id: "evidence", text: "누락 증빙 회수" },
  { id: "approval", text: "승인 대기 전표 처리" },
  { id: "swing", text: "계정 잔액 급변 항목 원인 확인", hint: "전월·전년 동기 대비" },
  { id: "consol", text: "연결조정 미처리 항목 확인" },
  { id: "reverse", text: "역분개·일회성 항목 표시" },
  { id: "report", text: "경영진 보고 핵심 3건과 후속 조치 작성" },
];
