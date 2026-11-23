import { test } from "node:test";
import assert from "node:assert/strict";
import { reconcile, summarize } from "../src/lib/recon.ts";
import { BANK, EVIDENCE, EXCEL_RESULT, EXPECTED, GL_LINES, VOUCHERS } from "../src/lib/recon-sample.ts";

const rows = reconcile(VOUCHERS, GL_LINES, EVIDENCE, BANK);

test("웹 판정이 Excel '테스트정답'의 기대 판정과 17건 모두 같다", () => {
  assert.equal(rows.length, 17);
  for (const e of EXPECTED) assert.equal(rows.find((r) => r.voucher === e.voucher)?.final, e.expected, e.voucher);
});

test("판정 사유도 Excel '최종검토' 계산 결과와 같다", () => {
  for (const x of EXCEL_RESULT) {
    const r = rows.find((r) => r.voucher === x.voucher)!;
    assert.equal(r.final, x.final, `${x.voucher} 최종`);
    assert.equal(r.voucherReason, x.voucherReason, `${x.voucher} 전표 사유`);
    assert.equal(r.bankReason, x.bankReason, `${x.voucher} 은행 사유`);
  }
});

test("요약 시트 검산값과 같다 (3·13·1건, 행 수, 합계)", () => {
  const s = summarize(rows, VOUCHERS, GL_LINES, EVIDENCE, BANK);
  assert.deepEqual([s.ok, s.review, s.unmatched], [3, 13, 1]);
  assert.deepEqual([s.glLines, s.evidenceLines, s.bankLines, s.bankOnly], [34, 16, 18, 1]);
  assert.deepEqual([s.expectedSum, s.bankSum, s.debitSum, s.creditSum], [-5804000, -5403000, 7334000, 7324000]);
});
