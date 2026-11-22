// 전표 검증 규칙 (Notion BEST 6 ④ '전표 오류 검사' 기준을 코드로 옮김).
// 브라우저 안에서만 실행되며 입력 원본은 바꾸지 않고 검토 목록만 만든다.
// 이 파일은 외부 모듈을 가져오지 않는다 (node 로 단독 테스트 가능).

export type VStatus = "정상" | "검토 필요" | "오류";

export interface VRow {
  line: number; // 원본 행 번호 (머리글 = 1행)
  no: string;
  date: string;
  account: string;
  debit: number;
  credit: number;
  evidence: string;
  memo: string;
  issues: { level: "오류" | "검토 필요"; text: string }[];
}

export interface VVoucher {
  no: string;
  rows: VRow[];
  debit: number;
  credit: number;
  status: VStatus;
  reasons: string[];
}

export interface VResult {
  ok: true;
  delimiter: "tab" | "comma";
  inputRows: number;
  rows: VRow[];
  vouchers: VVoucher[];
  totals: { debit: number; credit: number };
  counts: Record<VStatus, number>;
  /** 모든 입력 행이 결과에 한 번씩 들어갔는지 (검산) */
  rowCheck: boolean;
}

export type VParse = VResult | { ok: false; error: string };

const ALIASES: Record<string, string[]> = {
  no: ["전표번호", "전표no", "전표"],
  date: ["일자", "전표일자", "날짜", "회계일자"],
  account: ["계정과목", "계정", "계정명"],
  debit: ["차변", "차변금액"],
  credit: ["대변", "대변금액"],
  evidence: ["증빙번호", "증빙", "증빙no"],
  memo: ["적요", "비고"],
};
const REQUIRED = ["no", "date", "account", "debit", "credit", "evidence"];

function norm(s: string) {
  return s.replace(/\s+/g, "").replace(/^﻿/, "").toLowerCase();
}

/** 따옴표를 지원하는 최소 CSV 파서 */
function splitLine(line: string, delim: string): string[] {
  if (delim === "\t") return line.split("\t");
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === delim) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

function parseAmount(raw: string): number | null {
  const s = raw.trim().replace(/[,\s원₩]/g, "");
  if (s === "") return 0;
  const neg = /^\(.*\)$/.test(s); // 회계식 음수 (1,000)
  const body = neg ? s.slice(1, -1) : s;
  if (!/^-?\d+(\.\d+)?$/.test(body)) return null;
  const v = Number(body);
  return neg ? -v : v;
}

function parseDate(raw: string): string | null {
  const s = raw.trim();
  const m = s.match(/^(\d{4})[-./]?(\d{1,2})[-./]?(\d{1,2})$/);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function checkVouchers(text: string): VParse {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  while (lines.length && lines[lines.length - 1].trim() === "") lines.pop();
  if (lines.length < 2) return { ok: false, error: "머리글 1행과 데이터 1행 이상이 필요합니다." };
  const delim = lines[0].includes("\t") ? "\t" : ",";
  const header = splitLine(lines[0], delim).map(norm);
  const idx: Record<string, number> = {};
  for (const [key, names] of Object.entries(ALIASES)) {
    const i = header.findIndex((h) => names.map(norm).includes(h));
    if (i >= 0) idx[key] = i;
  }
  const missing = REQUIRED.filter((k) => idx[k] === undefined);
  if (missing.length) {
    return { ok: false, error: `필수 열을 찾지 못했습니다: ${missing.map((k) => ALIASES[k][0]).join(", ")}. 머리글 이름을 확인하세요.` };
  }

  const rows: VRow[] = [];
  for (let li = 1; li < lines.length; li++) {
    if (lines[li].trim() === "") continue;
    const cells = splitLine(lines[li], delim);
    const get = (k: string) => (idx[k] === undefined ? "" : (cells[idx[k]] ?? "").trim());
    const r: VRow = { line: li + 1, no: get("no"), date: get("date"), account: get("account"), debit: 0, credit: 0, evidence: get("evidence"), memo: get("memo"), issues: [] };
    if (!r.no) r.issues.push({ level: "오류", text: "전표번호 누락" });
    if (!r.account) r.issues.push({ level: "오류", text: "계정과목 누락" });
    if (!r.date) r.issues.push({ level: "오류", text: "일자 누락" });
    else {
      const d = parseDate(r.date);
      if (!d) r.issues.push({ level: "오류", text: `일자 형식 오류 (${r.date})` });
      else r.date = d;
    }
    const dv = parseAmount(get("debit"));
    const cv = parseAmount(get("credit"));
    if (dv === null) r.issues.push({ level: "오류", text: `차변 금액 형식 오류 (${get("debit")})` });
    if (cv === null) r.issues.push({ level: "오류", text: `대변 금액 형식 오류 (${get("credit")})` });
    r.debit = dv ?? 0;
    r.credit = cv ?? 0;
    if (dv !== null && cv !== null) {
      if (r.debit !== 0 && r.credit !== 0) r.issues.push({ level: "오류", text: "한 줄에 차변·대변 동시 기재" });
      if (r.debit === 0 && r.credit === 0) r.issues.push({ level: "오류", text: "금액 누락 (차변·대변 모두 0)" });
      if (r.debit < 0 || r.credit < 0) r.issues.push({ level: "검토 필요", text: "음수 금액 — 역분개·취소 여부 확인" });
    }
    if (!r.evidence) r.issues.push({ level: "검토 필요", text: "증빙번호 없음" });
    rows.push(r);
  }

  // 전표별 차대 합계
  const byNo = new Map<string, VRow[]>();
  for (const r of rows) {
    const key = r.no || `(번호 없음 ${r.line}행)`;
    if (!byNo.has(key)) byNo.set(key, []);
    byNo.get(key)!.push(r);
  }

  // 증빙번호 중복: 서로 다른 전표에서 같은 증빙번호가 쓰였는지
  const evToNos = new Map<string, Set<string>>();
  for (const [no, rs] of byNo) {
    for (const r of rs) {
      if (!r.evidence) continue;
      if (!evToNos.has(r.evidence)) evToNos.set(r.evidence, new Set());
      evToNos.get(r.evidence)!.add(no);
    }
  }

  const round = (v: number) => Math.round(v * 100) / 100;
  const vouchers: VVoucher[] = [];
  for (const [no, rs] of byNo) {
    const debit = round(rs.reduce((s, r) => s + r.debit, 0));
    const credit = round(rs.reduce((s, r) => s + r.credit, 0));
    const reasons: string[] = [];
    for (const r of rs) for (const is of r.issues) reasons.push(`${r.line}행: ${is.text}`);
    let status: VStatus = rs.some((r) => r.issues.some((i) => i.level === "오류")) ? "오류" : rs.some((r) => r.issues.length) ? "검토 필요" : "정상";
    if (debit !== credit) {
      reasons.push(`차대 불일치 — 차변 ${debit.toLocaleString("ko-KR")}, 대변 ${credit.toLocaleString("ko-KR")}, 차이 ${round(debit - credit).toLocaleString("ko-KR")}`);
      status = "오류";
    }
    const evs = [...new Set(rs.map((r) => r.evidence).filter(Boolean))];
    for (const ev of evs) {
      const others = [...evToNos.get(ev)!].filter((n) => n !== no);
      if (!others.length) continue;
      // 같은 금액·같은 계정이 다른 달에 반복되면 정기 거래일 가능성을 함께 적는다 (중복 확정 금지)
      const sig = (list: VRow[]) => list.map((r) => `${r.account}:${r.debit}:${r.credit}`).sort().join("|");
      const month = rs[0].date.slice(0, 7);
      const recurring = others.some((o) => {
        const ors = byNo.get(o)!;
        return sig(ors) === sig(rs) && ors[0].date.slice(0, 7) !== month;
      });
      reasons.push(
        `증빙번호 ${ev} 중복 후보 (전표 ${others.join(", ")})${recurring ? " — 다른 달 같은 금액·계정: 정기 반복 거래일 수 있음, 확인 후 판단" : ""}`,
      );
      if (status === "정상") status = "검토 필요";
    }
    vouchers.push({ no, rows: rs, debit, credit, status, reasons });
  }

  const counts: Record<VStatus, number> = { 정상: 0, "검토 필요": 0, 오류: 0 };
  for (const v of vouchers) counts[v.status]++;
  const totals = { debit: round(rows.reduce((s, r) => s + r.debit, 0)), credit: round(rows.reduce((s, r) => s + r.credit, 0)) };
  const inputRows = lines.slice(1).filter((l) => l.trim() !== "").length;
  const rowCheck = vouchers.reduce((s, v) => s + v.rows.length, 0) === inputRows && rows.length === inputRows;
  return { ok: true, delimiter: delim === "\t" ? "tab" : "comma", inputRows, rows, vouchers, totals, counts, rowCheck };
}

/** 검토 목록 CSV (원본과 별도 파일). 엑셀 한글 깨짐 방지를 위해 BOM 포함 */
export function reviewCsv(res: VResult): string {
  const esc = (s: string | number) => {
    const t = String(s);
    return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const head = ["판정", "전표번호", "차변합계", "대변합계", "행수", "사유"];
  const body = res.vouchers
    .slice()
    .sort((a, b) => order(a.status) - order(b.status))
    .map((v) => [v.status, v.no, v.debit, v.credit, v.rows.length, v.reasons.join(" / ")].map(esc).join(","));
  return "﻿" + [head.join(","), ...body].join("\n");
}

function order(s: VStatus) {
  return s === "오류" ? 0 : s === "검토 필요" ? 1 : 2;
}

export const SAMPLE_VOUCHERS = `전표번호\t일자\t계정과목\t차변\t대변\t증빙번호\t적요
V-1101\t2026-11-03\t복리후생비\t120,000\t\tE-5501\t가상 회식비
V-1101\t2026-11-03\t미지급금\t\t120,000\tE-5501\t
V-1102\t2026-11-04\t소모품비\t45,000\t\tE-5502\t가상 사무용품
V-1102\t2026-11-04\t보통예금\t\t40,000\tE-5502\t
V-1103\t2026-11-05\t지급임차료\t2,200,000\t\tE-7001\t가상 월 임차료
V-1103\t2026-11-05\t보통예금\t\t2,200,000\tE-7001\t
V-1003\t2026-10-05\t지급임차료\t2,200,000\t\tE-7001\t가상 전월 임차료
V-1003\t2026-10-05\t보통예금\t\t2,200,000\tE-7001\t
V-1104\t2026-11-31\t여비교통비\t88,000\t\tE-5503\t날짜 오류 예시
V-1104\t2026-11-31\t미지급금\t\t88,000\tE-5503\t
V-1105\t2026-11-06\t\t30,000\t\tE-5504\t계정 누락 예시
V-1105\t2026-11-06\t현금\t\t30,000\tE-5504\t
V-1106\t2026-11-07\t접대비\t150,000\t\tE-5505\t
V-1106\t2026-11-07\t미지급금\t\t150,000\tE-5505\t
V-1107\t2026-11-07\t접대비\t150,000\t\tE-5505\t같은 증빙 재사용 예시
V-1107\t2026-11-07\t미지급금\t\t150,000\tE-5505\t
V-1108\t2026-11-10\t매출채권\t(500,000)\t\t\t취소 예시
V-1108\t2026-11-10\t제품매출\t\t(500,000)\t\t`;
