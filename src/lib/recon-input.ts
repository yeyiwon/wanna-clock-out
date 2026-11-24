// 읽은 시트 → 대사 입력. 머리글 이름으로 열을 찾는다(열 순서가 달라도 됨). 무엇이 빠졌는지 사람 말로 알려 준다.
import type { SampleBank, SampleEvidence, SampleGL, SampleVoucher } from "./recon-sample";
import type { CellValue, Sheets } from "./xlsx-read";

export interface ReconInput {
  vouchers: SampleVoucher[];
  gl: SampleGL[];
  evidence: SampleEvidence[];
  bank: SampleBank[];
}

// 시트 이름 → 필요한 열(여러 표기 허용)
const SPEC = {
  전표원본: { id: ["전표ID"], date: ["거래일"], doc: ["증빙번호"], desc: ["거래 설명(가상)", "거래 설명", "적요"], kind: ["유형"], expected: ["은행예상액(원)", "은행예상액"], maker: ["작성자(가상)", "작성자"], approver: ["승인자(가상)", "승인자"], input: ["입력방법"], reverses: ["역분개 참조"], row: ["원본행ID"] },
  분개원본: { voucher: ["전표ID"], side: ["차/대"], amount: ["금액(원)", "금액"], row: ["원본행ID"] },
  증빙원본: { doc: ["증빙번호"], voucher: ["전표ID"], amount: ["증빙금액(원)", "증빙금액"], row: ["원본행ID"] },
  은행원본: { id: ["거래ID"], date: ["은행거래일", "거래일"], voucher: ["참조전표ID"], amount: ["은행금액(원)", "은행금액"], desc: ["거래 설명(가상)", "거래 설명", "적요"], row: ["원본행ID"] },
} as const;
const OPTIONAL = new Set(["desc", "kind", "maker", "approver", "input", "reverses", "row"]);

const str = (v: CellValue | undefined) => (v === null || v === undefined ? "" : String(v).trim());
const num = (v: CellValue | undefined) => {
  if (typeof v === "number") return v;
  const n = Number(str(v).replace(/[,\s원]/g, ""));
  return Number.isFinite(n) ? n : NaN;
};
/** Excel 날짜 일련번호 또는 'YYYY-MM-DD'·'YYYY.MM.DD'·'YYYY/MM/DD' */
const date = (v: CellValue | undefined): string | null => {
  if (typeof v === "number" && v > 0) return new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000).toISOString().slice(0, 10);
  const m = str(v).match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
  return m ? `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` : null;
};

export class InputError extends Error {
  problems: string[];
  constructor(problems: string[]) {
    super(problems.join("\n"));
    this.problems = problems;
  }
}

function table<K extends keyof typeof SPEC>(sheets: Sheets, name: K, problems: string[]) {
  const rows = sheets[name];
  if (!rows) {
    problems.push(`‘${name}’ 시트가 없어요`);
    return null;
  }
  const head = (rows[0] ?? []).map(str);
  const idx: Record<string, number> = {};
  for (const [key, labels] of Object.entries(SPEC[name])) {
    const i = head.findIndex((h) => (labels as readonly string[]).includes(h));
    if (i < 0 && !OPTIONAL.has(key)) problems.push(`‘${name}’ 시트에 ‘${(labels as readonly string[])[0]}’ 열이 없어요`);
    idx[key] = i;
  }
  const body = rows.slice(1).filter((r) => r.some((c) => str(c) !== ""));
  return { idx, body, at: (r: CellValue[], k: string) => (idx[k] >= 0 ? r[idx[k]] : undefined) };
}

export function toReconInput(sheets: Sheets): ReconInput {
  const problems: string[] = [];
  const tv = table(sheets, "전표원본", problems);
  const tg = table(sheets, "분개원본", problems);
  const te = table(sheets, "증빙원본", problems);
  const tb = table(sheets, "은행원본", problems);
  if (problems.length || !tv || !tg || !te || !tb) throw new InputError(problems);

  const bad: string[] = [];
  const vouchers: SampleVoucher[] = tv.body.map((r, i) => {
    const expected = num(tv.at(r, "expected"));
    if (Number.isNaN(expected)) bad.push(`전표원본 ${i + 2}행: 은행예상액이 숫자가 아니에요`);
    return {
      id: str(tv.at(r, "id")),
      date: date(tv.at(r, "date")),
      doc: str(tv.at(r, "doc")),
      desc: str(tv.at(r, "desc")),
      kind: str(tv.at(r, "kind")) || "일반",
      expected: Number.isNaN(expected) ? 0 : expected,
      maker: str(tv.at(r, "maker")),
      approver: str(tv.at(r, "approver")),
      input: str(tv.at(r, "input")),
      reverses: str(tv.at(r, "reverses")) || null,
      row: str(tv.at(r, "row")) || `전표원본 ${i + 2}행`,
    };
  });
  const gl: SampleGL[] = tg.body.map((r, i) => {
    const amount = num(tg.at(r, "amount"));
    if (Number.isNaN(amount)) bad.push(`분개원본 ${i + 2}행: 금액이 숫자가 아니에요`);
    const side = str(tg.at(r, "side"));
    if (side !== "차변" && side !== "대변") bad.push(`분개원본 ${i + 2}행: 차/대는 ‘차변’ 또는 ‘대변’이어야 해요`);
    return { voucher: str(tg.at(r, "voucher")), side, amount: Number.isNaN(amount) ? 0 : amount, row: str(tg.at(r, "row")) || `분개원본 ${i + 2}행` };
  });
  const evidence: SampleEvidence[] = te.body.map((r, i) => {
    const amount = num(te.at(r, "amount"));
    if (Number.isNaN(amount)) bad.push(`증빙원본 ${i + 2}행: 증빙금액이 숫자가 아니에요`);
    return { doc: str(te.at(r, "doc")), voucher: str(te.at(r, "voucher")), amount: Number.isNaN(amount) ? 0 : amount, row: str(te.at(r, "row")) || `증빙원본 ${i + 2}행` };
  });
  const bank: SampleBank[] = tb.body.map((r, i) => {
    const amount = num(tb.at(r, "amount"));
    if (Number.isNaN(amount)) bad.push(`은행원본 ${i + 2}행: 은행금액이 숫자가 아니에요`);
    return { id: str(tb.at(r, "id")), date: date(tb.at(r, "date")), voucher: str(tb.at(r, "voucher")), amount: Number.isNaN(amount) ? 0 : amount, desc: str(tb.at(r, "desc")), row: str(tb.at(r, "row")) || `은행원본 ${i + 2}행` };
  });
  if (!vouchers.length) bad.push("전표원본에 자료가 없어요");
  const ids = new Set<string>();
  for (const v of vouchers) {
    if (!v.id) bad.push(`${v.row}: 전표ID가 비어 있어요`);
    else if (ids.has(v.id)) bad.push(`${v.row}: 전표ID ${v.id}가 두 번 나와요`);
    ids.add(v.id);
  }
  if (bad.length) throw new InputError(bad.slice(0, 8).concat(bad.length > 8 ? [`외 ${bad.length - 8}건`] : []));
  return { vouchers, gl, evidence, bank };
}
