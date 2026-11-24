// 전표·증빙·은행 3-way 대사 — Excel MVP(회계재무_전표증빙은행대사_가상MVP.xlsx)의 수식 규칙을 그대로 옮긴 순수 함수.
// 웹에서는 가상 예제 미리보기에만 쓴다. 실제 회사 자료를 받거나 올리는 기능은 없다.
// 테스트(tests/recon.test.ts)가 이 결과를 Excel의 기대 판정·계산 결과와 대조한다.
import type { SampleBank, SampleEvidence, SampleGL, SampleVoucher } from "./recon-sample";

export type Verdict = "정상 일치" | "검토 필요" | "미일치";

export interface ReconRow {
  voucher: string;
  desc: string;
  sourceRow: string;
  voucherVerdict: Exclude<Verdict, "미일치">;
  bankVerdict: Verdict;
  final: Verdict;
  voucherReason: string;
  bankReason: string;
  expected: number;
  bankTotal: number;
  date: string | null;
  debit: number;
  credit: number;
  evidenceDiff: number;
  bankCount: number;
  docUse: number;
}

const dayDiff = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / 86400000;
/** Excel WEEKDAY(날짜,2) > 5 — 토·일. 날짜가 비어 있으면 주말 여부를 판단하지 않는다 */
const isWeekend = (d: string | null) => {
  if (!d) return false;
  const w = new Date(`${d}T00:00:00Z`).getUTCDay();
  return w === 0 || w === 6;
};

export function reconcile(vouchers: SampleVoucher[], gl: SampleGL[], evidence: SampleEvidence[], bank: SampleBank[]): ReconRow[] {
  return vouchers.map((v) => {
    // 전표검사 시트 (C~O열)
    const debit = gl.filter((g) => g.voucher === v.id && g.side === "차변").reduce((s, g) => s + g.amount, 0);
    const credit = gl.filter((g) => g.voucher === v.id && g.side === "대변").reduce((s, g) => s + g.amount, 0);
    const diff = debit - credit;
    const evCount = evidence.filter((e) => e.voucher === v.id).length;
    const docUse = v.doc ? vouchers.filter((x) => x.doc === v.doc).length : 0; // 빈 증빙번호는 중복으로 세지 않음
    const sod = v.maker === v.approver ? "오류" : "정상";
    const flag = v.input === "수기" || isWeekend(v.date) || v.kind === "역분개" || v.kind === "환불";
    const evDiff = evCount === 0 ? 0 : evidence.filter((e) => e.voucher === v.id).reduce((s, e) => s + e.amount, 0) - Math.abs(v.expected);
    const voucherVerdict = !v.date || diff !== 0 || evCount === 0 || docUse > 1 || sod === "오류" || flag || evDiff !== 0 ? "검토 필요" : "정상 일치";
    const voucherReason = !v.date
      ? "거래일 누락"
      : diff !== 0
        ? "차대 불일치"
        : evCount === 0
          ? "증빙 누락"
          : docUse > 1
            ? "증빙번호 중복"
            : sod === "오류"
              ? "승인분리 오류"
              : evDiff !== 0
                ? "증빙금액 불일치"
                : flag
                  ? "수기/주말/역분개/환불"
                  : "정상";

    // 은행대사 시트 (D~I열)
    const hits = bank.filter((b) => b.voucher === v.id);
    const bankTotal = hits.reduce((s, b) => s + b.amount, 0);
    const amountGap = v.expected - bankTotal;
    const late = hits.filter((b) => v.date && b.date && dayDiff(b.date, v.date) > 2).length;
    const bankVerdict: Verdict = hits.length === 0 ? "미일치" : amountGap !== 0 || hits.length > 1 || late > 0 ? "검토 필요" : "정상 일치";
    const bankReason = hits.length === 0 ? "은행 미매칭" : amountGap !== 0 ? "은행 금액 불일치" : hits.length > 1 ? "분할 입출금" : late > 0 ? "날짜 시차 초과" : "정상";

    // 최종검토 시트 D열
    const final: Verdict = bankVerdict === "미일치" ? "미일치" : voucherVerdict === "검토 필요" || bankVerdict === "검토 필요" ? "검토 필요" : "정상 일치";
    return {
      voucher: v.id, desc: v.desc, sourceRow: v.row, voucherVerdict, bankVerdict, final, voucherReason, bankReason,
      expected: v.expected, bankTotal, date: v.date, debit, credit, evidenceDiff: evDiff, bankCount: hits.length, docUse,
    };
  });
}

/** 요약 시트: 건수·합계 검산 */
export function summarize(rows: ReconRow[], vouchers: SampleVoucher[], gl: SampleGL[], evidence: SampleEvidence[], bank: SampleBank[]) {
  const ids = new Set(vouchers.map((v) => v.id));
  return {
    total: rows.length,
    ok: rows.filter((r) => r.final === "정상 일치").length,
    review: rows.filter((r) => r.final === "검토 필요").length,
    unmatched: rows.filter((r) => r.final === "미일치").length,
    glLines: gl.length,
    evidenceLines: evidence.length,
    bankLines: bank.length,
    bankOnly: bank.filter((b) => !ids.has(b.voucher)).length,
    expectedSum: vouchers.reduce((s, v) => s + v.expected, 0),
    bankSum: bank.reduce((s, b) => s + b.amount, 0),
    debitSum: gl.filter((g) => g.side === "차변").reduce((s, g) => s + g.amount, 0),
    creditSum: gl.filter((g) => g.side === "대변").reduce((s, g) => s + g.amount, 0),
  };
}
