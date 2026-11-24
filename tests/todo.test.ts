import assert from "node:assert/strict";
import { test } from "node:test";
import { newTodo, rollover, sections, todayKST, toggle, looksConfidential } from "../src/lib/todo.ts";

const t = (id: string, p: "high" | "normal" | "low", due: string | null) => newTodo(`일 ${id}`, p, due, id, `2026-11-2${id}T00:00:00Z`);

test("한국시간 날짜: UTC 15:00 이후는 다음 날", () => {
  assert.equal(todayKST(Date.parse("2026-11-23T14:59:00Z")), "2026-11-23");
  assert.equal(todayKST(Date.parse("2026-11-23T15:00:00Z")), "2026-11-24");
});

test("미완료 지난 항목만 오늘로 이월, 횟수 기록", () => {
  const list = [t("1", "normal", "2026-11-22"), { ...t("2", "high", "2026-11-21"), done: true, doneAt: "2026-11-21" }, t("3", "low", "2026-11-25")];
  const r = rollover(list, "2026-11-23");
  assert.equal(r.moved, 1);
  assert.equal(r.list[0].due, "2026-11-23");
  assert.equal(r.list[0].carried, 1);
  assert.equal(r.list[1].due, "2026-11-21"); // 완료 항목은 그대로
  assert.equal(r.list[2].due, "2026-11-25"); // 미래 항목은 그대로
  assert.equal(rollover(r.list, "2026-11-23").moved, 0); // 같은 날 두 번 돌려도 변화 없음
});

test("구분과 정렬: 중요한 일 위, 완료는 따로, 진행률", () => {
  let list = [t("1", "low", null), t("2", "high", "2026-11-23"), t("3", "normal", "2026-11-24"), t("4", "normal", null)];
  list = toggle(list, "4", "2026-11-23");
  const s = sections(list, "2026-11-23");
  assert.deepEqual(s.today.map((x) => x.id), ["2", "1"]);
  assert.deepEqual(s.upcoming.map((x) => x.id), ["3"]);
  assert.deepEqual(s.done.map((x) => x.id), ["4"]);
  assert.equal(s.progress, 1 / 3);
  assert.equal(sections(toggle(list, "4", "2026-11-23"), "2026-11-23").done.length, 0); // 완료 취소
});

test("기밀처럼 보이는 입력 경고", () => {
  assert.equal(looksConfidential("㈜한빛 미수금 확인"), "회사명");
  assert.equal(looksConfidential("12,500,000원 송금 확인"), "금액");
  assert.equal(looksConfidential("운동 30분"), null);
});

import { postpone, toggleHold } from "../src/lib/todo.ts";

test("보류: 오늘 목록·진행률·이월에서 빠지고, 다시 진행하면 돌아온다", () => {
  let list = [t("1", "normal", "2026-11-22"), t("2", "high", null)];
  list = toggleHold(list, "1");
  const s = sections(list, "2026-11-23");
  assert.deepEqual(s.today.map((x) => x.id), ["2"]);
  assert.deepEqual(s.held.map((x) => x.id), ["1"]);
  assert.equal(rollover(list, "2026-11-23").moved, 0); // 보류는 이월하지 않음
  list = toggleHold(list, "1");
  assert.equal(rollover(list, "2026-11-23").moved, 1);
});

test("내일로 미루기: 마감이 다음 날이 되고 이월 횟수는 그대로", () => {
  const list = postpone([t("1", "normal", null)], "1", "2026-11-30");
  assert.equal(list[0].due, "2026-12-01");
  assert.equal(list[0].carried, 0);
  assert.deepEqual(sections(list, "2026-11-30").upcoming.map((x) => x.id), ["1"]);
});
