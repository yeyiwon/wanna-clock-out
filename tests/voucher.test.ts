import assert from "node:assert/strict";
import { test } from "node:test";
import { SAMPLE_VOUCHERS, checkVouchers, reviewCsv } from "../src/lib/voucher.ts";

test("가상 샘플 전표 판정", () => {
  const r = checkVouchers(SAMPLE_VOUCHERS);
  assert.ok(r.ok);
  if (!r.ok) return;
  const st = Object.fromEntries(r.vouchers.map((v) => [v.no, v.status]));
  assert.deepEqual(st, {
    "V-1101": "정상",
    "V-1102": "오류",
    "V-1103": "검토 필요",
    "V-1003": "검토 필요",
    "V-1104": "오류",
    "V-1105": "오류",
    "V-1106": "검토 필요",
    "V-1107": "검토 필요",
    "V-1108": "검토 필요",
  });
  assert.equal(r.inputRows, 18);
  assert.equal(r.rowCheck, true);
  assert.equal(r.totals.debit, 120000 + 45000 + 2200000 * 2 + 88000 + 30000 + 300000 - 500000);
  const v1103 = r.vouchers.find((v) => v.no === "V-1103")!;
  assert.match(v1103.reasons.join(), /정기 반복/);
  const v1106 = r.vouchers.find((v) => v.no === "V-1106")!;
  assert.doesNotMatch(v1106.reasons.join(), /정기 반복/); // 같은 달 재사용은 반복 거래로 보지 않음
  assert.match(r.vouchers.find((v) => v.no === "V-1102")!.reasons.join(), /차이 5,000/);
  assert.match(reviewCsv(r), /^﻿판정,전표번호/);
});

test("CSV 따옴표·쉼표 금액", () => {
  const r = checkVouchers('전표번호,일자,계정과목,차변,대변,증빙번호\nA1,2026.11.01,현금,"1,000",,X1\nA1,20261101,매출,,"1,000",X1');
  assert.ok(r.ok && r.vouchers[0].status === "정상" && r.delimiter === "comma");
});

test("필수 열 누락 시 명확한 오류", () => {
  const r = checkVouchers("전표번호\t일자\n1\t2026-01-01");
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.error, /계정과목/);
});

test("차대 동시 기재·금액 형식 오류", () => {
  const r = checkVouchers("전표번호\t일자\t계정과목\t차변\t대변\t증빙번호\nB\t2026-01-02\t현금\t10\t10\tZ\nB\t2026-01-02\t매출\tabc\t\tZ");
  assert.ok(r.ok);
  if (r.ok) {
    const txt = r.vouchers[0].reasons.join();
    assert.match(txt, /동시 기재/);
    assert.match(txt, /형식 오류/);
  }
});
