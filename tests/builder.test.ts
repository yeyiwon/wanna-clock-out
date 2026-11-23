import assert from "node:assert/strict";
import { test } from "node:test";
import { TASKS, compose, fillBase, initialValues, looksSensitive, missingRequired, profileLines, savableValues } from "../src/lib/builder.ts";
import { PROMPTS } from "../src/lib/prompts.ts";

const find = (id: string) => PROMPTS.find((p) => p.id === id);

test("모든 빈칸 구절이 Notion 원문에 정확히 한 번 있다", () => {
  for (const t of TASKS) {
    const src = find(t.base);
    assert.ok(src, `${t.id}: 기본 프롬프트 ${t.base} 없음`);
    for (const s of t.slots) {
      const n = src!.text.split(s.find).length - 1;
      assert.equal(n, 1, `${t.id}.${s.key}: '${s.find}' 가 ${n}번 나옴`);
    }
    if (t.checkFrom) assert.ok(find(t.checkFrom)?.check, `${t.id}: 검수 기준 ${t.checkFrom} 없음`);
  }
});

test("기본값만으로 채우면 Notion 원문과 같다 (기본값이 원문 구절과 일치)", () => {
  for (const id of ["voucher", "close", "econ", "cash", "recon", "variance", "standards"]) {
    const t = TASKS.find((x) => x.id === id)!;
    const norm = (x: string) => x.replace(/\s+/g, " ");
    assert.equal(norm(fillBase(t, find(t.base)!, initialValues(t))), norm(find(t.base)!.text), id);
  }
});

test("입력값은 지정 위치에만 들어간다", () => {
  const t = TASKS.find((x) => x.id === "automate")!;
  const out = fillBase(t, find(t.base)!, { steps: "내려받기 → 붙이기", freq: "2", mins: "40" });
  assert.equal(out.split("\n")[0], "내가 반복하는 작업은 내려받기 → 붙이기이고 주 2회, 한 번에 40분 걸려.");
  assert.equal(out.split("\n").slice(1).join("\n"), find("b5-time")!.text.split("\n").slice(1).join("\n"));
});

test("빈 필수값은 자리표시로 남고 안내된다", () => {
  const t = TASKS.find((x) => x.id === "voucher")!;
  const v = { ...initialValues(t), focus: "" };
  assert.deepEqual(missingRequired(t, v), ["무엇을 검사할까요?"]);
  assert.match(fillBase(t, find(t.base)!, v), /\[무엇을 검사할까요\?\]/);
});

test("ChatGPT·Claude 형식과 공통 지침·검수 기준 포함", () => {
  const t = TASKS.find((x) => x.id === "voucher")!;
  const v = { ...initialValues(t), cols: "전표번호, 일자" };
  const c = compose({ task: t, values: v, tool: "claude", format: "단계별 순서", find });
  assert.match(c, /^<instructions>\n역할: 회계·재무 실무자의 개인 자동화 설계·검수 도우미\./);
  assert.match(c, /<context>\n- 입력 열: 전표번호, 일자\n<\/context>/);
  assert.match(c, /검수: 원본 건수·금액 합계/);
  const g = compose({ task: t, values: initialValues(t), tool: "chatgpt", format: "표와 3줄 요약", find });
  assert.match(g, /^\[내 업무 지침\]\n역할: 회계·재무 실무자의 개인 리서치/);
  assert.doesNotMatch(g, /\[참고 상황\]/); // 선택 항목이 비면 섹션 자체를 생략
  assert.equal(profileLines("chatgpt", find).length, 7);
  assert.equal(profileLines("claude", find).length, 8);
});

test("민감정보 경고와 저장 제외", () => {
  assert.ok(looksSensitive("계좌 110-123-456789"));
  assert.ok(looksSensitive("hong@example.com"));
  assert.equal(looksSensitive("엑셀 3개 붙이기"), null);
  const t = TASKS.find((x) => x.id === "automate")!;
  assert.deepEqual(savableValues(t, { steps: "비밀 흐름", freq: "2", mins: "40" }), { freq: "2", mins: "40" });
});

import { qualityChecks } from "../src/lib/builder.ts";

test("좋은 프롬프트 체크: 완성본은 모두 통과, 빠진 요소는 잡아냄", () => {
  for (const t of TASKS) {
    const v = { ...initialValues(t) };
    for (const s of t.slots) if (s.required && !v[s.key]) v[s.key] = s.kind === "number" ? "2" : "가상 흐름";
    for (const tool of ["chatgpt", "claude"] as const) {
      const out = compose({ task: t, values: v, tool, format: "표와 3줄 요약", find });
      const failed = qualityChecks(out).filter((c) => !c.ok).map((c) => c.label);
      assert.deepEqual(failed, [], `${t.id}/${tool}: ${failed.join(", ")}`);
    }
  }
  const weak = qualityChecks("엑셀 정리해줘 [작업 순서]");
  assert.ok(weak.filter((c) => !c.ok).length >= 6);
});
