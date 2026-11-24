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

import { NEW_BANK, NEW_EVIDENCE, NEW_GL, NEW_VOUCHERS } from "../src/lib/recon-sample-new.ts";

// 새 가상 자료 30건: 설계할 때 정한 의도 (구현과 따로 적은 기대값)
const INTENT: Record<string, string> = {
  N001: "정상 일치", N002: "정상 일치", N003: "검토 필요", N004: "검토 필요", N005: "검토 필요",
  N006: "검토 필요", N007: "검토 필요", N008: "검토 필요", N009: "검토 필요", N010: "검토 필요",
  N011: "검토 필요", N012: "정상 일치", N013: "검토 필요", N014: "미일치", N015: "정상 일치",
  N016: "정상 일치", N017: "검토 필요", N018: "검토 필요", N019: "검토 필요", N020: "검토 필요",
  N021: "검토 필요", N022: "정상 일치", N023: "미일치", N024: "정상 일치", N025: "정상 일치",
  N026: "정상 일치", N027: "검토 필요", N028: "정상 일치", N029: "정상 일치", N030: "정상 일치",
};

test("새 가상 자료 30건이 설계 의도대로 판정된다 (12·16·2건, 은행 단독 2건)", () => {
  const rows = reconcile(NEW_VOUCHERS, NEW_GL, NEW_EVIDENCE, NEW_BANK);
  assert.equal(rows.length, 30);
  for (const r of rows) assert.equal(r.final, INTENT[r.voucher], r.voucher);
  const s = summarize(rows, NEW_VOUCHERS, NEW_GL, NEW_EVIDENCE, NEW_BANK);
  assert.deepEqual([s.ok, s.review, s.unmatched, s.bankOnly], [12, 16, 2, 2]);
});

test("기존 17건 뒤에 30건을 이어 붙여도 각 건 판정이 그대로다 (47건)", () => {
  const all = reconcile([...VOUCHERS, ...NEW_VOUCHERS], [...GL_LINES, ...NEW_GL], [...EVIDENCE, ...NEW_EVIDENCE], [...BANK, ...NEW_BANK]);
  assert.equal(all.length, 47);
  for (const e of EXPECTED) assert.equal(all.find((r) => r.voucher === e.voucher)?.final, e.expected, e.voucher);
  for (const [id, v] of Object.entries(INTENT)) assert.equal(all.find((r) => r.voucher === id)?.final, v, id);
});
