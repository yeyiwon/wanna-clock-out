// 오늘 할 일 — 순수 함수만 둔다 (저장·화면은 컴포넌트가 맡음). 날짜는 한국시간 'YYYY-MM-DD'.

export type Priority = "high" | "normal" | "low";

export interface Todo {
  id: string;
  title: string;
  priority: Priority;
  due: string | null; // 없으면 오늘 할 일로 본다
  done: boolean;
  doneAt: string | null; // 완료한 날짜 (YYYY-MM-DD)
  createdAt: string;
  carried: number; // 이월된 횟수
  held?: boolean; // 보류 — 오늘 목록·진행률·이월에서 빠짐
}

export const PRIORITY_LABEL: Record<Priority, string> = { high: "중요", normal: "보통", low: "여유" };
const RANK: Record<Priority, number> = { high: 0, normal: 1, low: 2 };

export function todayKST(now = Date.now()): string {
  return new Date(now + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

/** 지난 날짜에 남은 미완료 항목을 오늘로 옮긴다. 바뀐 개수도 돌려준다 */
export function rollover(list: Todo[], today: string): { list: Todo[]; moved: number } {
  let moved = 0;
  const next = list.map((t) => {
    if (!t.done && !t.held && t.due && t.due < today) {
      moved++;
      return { ...t, due: today, carried: t.carried + 1 };
    }
    return t;
  });
  return { list: next, moved };
}

const byImportance = (a: Todo, b: Todo) =>
  RANK[a.priority] - RANK[b.priority] || (a.due ?? "").localeCompare(b.due ?? "") || a.createdAt.localeCompare(b.createdAt);

export function sections(list: Todo[], today: string) {
  const todayList = list.filter((t) => !t.done && !t.held && (!t.due || t.due <= today)).sort(byImportance);
  const upcoming = list.filter((t) => !t.done && !t.held && t.due && t.due > today).sort((a, b) => a.due!.localeCompare(b.due!) || RANK[a.priority] - RANK[b.priority]);
  const held = list.filter((t) => !t.done && t.held).sort(byImportance);
  const done = list.filter((t) => t.done).sort((a, b) => (b.doneAt ?? "").localeCompare(a.doneAt ?? "") || b.createdAt.localeCompare(a.createdAt));
  const doneToday = done.filter((t) => t.doneAt === today).length;
  const total = todayList.length + doneToday;
  return { today: todayList, upcoming, held, done, doneToday, progress: total ? doneToday / total : 0, total };
}

export function newTodo(title: string, priority: Priority, due: string | null, id: string, nowIso: string): Todo {
  return { id, title: title.trim().slice(0, 120), priority, due, done: false, doneAt: null, createdAt: nowIso, carried: 0 };
}

export function toggle(list: Todo[], id: string, today: string): Todo[] {
  return list.map((t) => (t.id === id ? { ...t, done: !t.done, doneAt: t.done ? null : today } : t));
}

/** 회사 기밀로 보이는 입력 경고 (막지는 않음) */
export function looksConfidential(title: string): string | null {
  if (/\d[\d,]{6,}\s*원?/.test(title)) return "금액";
  if (/\d{2,6}-\d{2,6}-\d{2,8}/.test(title)) return "계좌·전화번호";
  if (/(주식회사|㈜|\(주\))/.test(title)) return "회사명";
  return null;
}

/** 보류 ↔ 다시 진행 */
export function toggleHold(list: Todo[], id: string): Todo[] {
  return list.map((t) => (t.id === id ? { ...t, held: !t.held } : t));
}

/** 내일로 미루기 (이월 횟수는 세지 않음 — 직접 미룬 것) */
export function postpone(list: Todo[], id: string, today: string): Todo[] {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  const tomorrow = d.toISOString().slice(0, 10);
  return list.map((t) => (t.id === id ? { ...t, due: tomorrow, held: false } : t));
}
