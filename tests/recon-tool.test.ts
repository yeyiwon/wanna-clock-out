import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readXlsx } from "../src/lib/xlsx-read.ts";
import { InputError, toReconInput } from "../src/lib/recon-input.ts";
import { reconcile, summarize } from "../src/lib/recon.ts";
import { aiPrompt, briefing, nextActions } from "../src/lib/recon-advice.ts";

const load = async (p: string) => {
  const b = readFileSync(p);
  return toReconInput(await readXlsx(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)));
};
const run = (i: Awaited<ReturnType<typeof load>>) => {
  const rows = reconcile(i.vouchers, i.gl, i.evidence, i.bank);
  return { rows, s: summarize(rows, i.vouchers, i.gl, i.evidence, i.bank) };
};

test("도구: 배포하는 가상 자료 xlsx를 읽어 바로 대사 (12·16·2, 은행 단독 2)", async () => {
  const { rows, s } = run(await load("public/downloads/recon-sample-new.xlsx"));
  assert.equal(rows.length, 30);
  assert.deepEqual([s.ok, s.review, s.unmatched, s.bankOnly], [12, 16, 2, 2]);
  assert.equal(rows.find((r) => r.voucher === "N012")?.final, "정상 일치"); // 2일 시차는 허용
  assert.equal(rows.find((r) => r.voucher === "N005")?.date, null); // 빈 거래일 그대로
});

test("도구: Excel 자동화 파일(기본 17건)을 넣어도 같은 결과 (3·13·1)", async () => {
  const { s } = run(await load("public/downloads/recon-automation.xlsx"));
  assert.deepEqual([s.total, s.ok, s.review, s.unmatched, s.bankOnly], [17, 3, 13, 1, 1]);
});

test("도구: 원래 MVP 파일(공유 문자열 형식)도 읽는다", async () => {
  const { s } = run(await load("scripts/source/recon-mvp.xlsx"));
  assert.deepEqual([s.ok, s.review, s.unmatched], [3, 13, 1]);
});

test("도구: 시트가 빠지면 무엇이 없는지 알려 준다", async () => {
  const b = readFileSync("public/downloads/recon-sample-new.xlsx");
  const sheets = await readXlsx(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  delete sheets["은행원본"];
  assert.throws(() => toReconInput(sheets), (e: unknown) => e instanceof InputError && e.problems.includes("‘은행원본’ 시트가 없어요"));
});

test("다음 행동: 미일치가 먼저, 부호 반대·차액을 구체적으로", async () => {
  const { rows, s } = run(await load("public/downloads/recon-sample-new.xlsx"));
  const acts = nextActions(rows);
  assert.equal(acts.length, 18);
  assert.deepEqual(acts.slice(0, 2).map((a) => a.verdict), ["미일치", "미일치"]);
  assert.match(acts.find((a) => a.voucher === "N020")!.steps.join(), /방향이 반대/);
  assert.match(acts.find((a) => a.voucher === "N009")!.steps.join(), /차액 1,500원/);
  assert.match(briefing(rows, s.bankOnly), /미일치 2건/);
  const p = aiPrompt(rows, s.bankOnly);
  assert.doesNotMatch(p, /N0\d\d|\d{2,3},\d{3}/); // 전표ID·금액은 AI 문장에 넣지 않음
});
