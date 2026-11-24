"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { PRIORITY_LABEL, looksConfidential, newTodo, postpone, rollover, sections, todayKST, toggle, toggleHold, type Priority, type Todo } from "@/lib/todo";
import { BLOCKED, parseJSON, useStoredRaw, writeStored } from "./useStored";
import { DateField } from "./DateField";

// 할 일은 이 브라우저(localStorage)에만 저장한다. 서버로 보내지 않는다.
const KEY = "pfi_todos";

function dueLabel(due: string | null, today: string) {
  if (!due || due === today) return "오늘";
  const d = (Date.parse(due) - Date.parse(today)) / 86400000;
  if (d === 1) return "내일";
  if (d === 2) return "모레";
  const [, m, day] = due.split("-");
  return `${Number(m)}/${Number(day)}`;
}

function subscribeDay(cb: () => void) {
  const on = () => document.visibilityState === "visible" && cb();
  document.addEventListener("visibilitychange", on);
  const t = setInterval(cb, 60_000); // 자정을 넘기면 다시 계산
  return () => {
    document.removeEventListener("visibilitychange", on);
    clearInterval(t);
  };
}

export function TodoPanel() {
  const raw = useStoredRaw(KEY);
  const list = useMemo(() => parseJSON<Todo[]>(raw, []), [raw]);
  const today = useSyncExternalStore(subscribeDay, () => todayKST(), () => null);
  const [tab, setTab] = useState<"today" | "upcoming" | "held" | "done">("today");
  const [title, setTitle] = useState("");
  const [prio, setPrio] = useState<Priority>("normal");
  const [due, setDue] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editDue, setEditDue] = useState("");
  const [undo, setUndo] = useState<{ item: Todo; index: number } | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const save = (next: Todo[]) => writeStored(KEY, JSON.stringify(next));

  // 지난 미완료 항목 이월 (처음 열 때, 날짜가 바뀌어 화면으로 돌아올 때)
  useEffect(() => {
    if (!today) return;
    try {
      const cur = JSON.parse(localStorage.getItem(KEY) ?? "[]") as Todo[];
      const r = rollover(cur, today);
      if (r.moved > 0) {
        writeStored(KEY, JSON.stringify(r.list));
      }
    } catch {
      /* 저장소 차단 */
    }
  }, [today]);

  if (!today || raw === undefined) return <div className="todo todo-loading" aria-busy="true" />;
  const s = sections(list, today);
  const warn = looksConfidential(title);
  const shown = tab === "today" ? s.today : tab === "upcoming" ? s.upcoming : tab === "held" ? s.held : s.done.slice(0, 30);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const t = newTodo(title, prio, due || null, crypto.randomUUID(), new Date().toISOString());
    save([...list, t]);
    setTitle("");
    setDue("");
    setPrio("normal");
    setTab(t.due && t.due > today ? "upcoming" : "today");
  };

  const onToggle = (t: Todo) => {
    save(toggle(list, t.id, today));
  };

  const remove = (t: Todo) => {
    const index = list.findIndex((x) => x.id === t.id);
    save(list.filter((x) => x.id !== t.id));
    setUndo({ item: t, index });
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 5000);
  };

  return (
    <div className="todo">
      <div className="todo-top">
        <div className="todo-progress" aria-label={`오늘 ${s.total}개 중 ${s.doneToday}개 완료`}>
          <svg viewBox="0 0 44 44" width="52" height="52" aria-hidden>
            <circle cx="22" cy="22" r="18" className="ring-bg" />
            <circle cx="22" cy="22" r="18" className="ring-fg" opacity={s.progress > 0 ? 1 : 0} strokeDasharray={`${(s.progress * 113.1).toFixed(1)} 113.1`} />
          </svg>
          <span className="num">{Math.round(s.progress * 100)}%</span>
        </div>
        <div>
          <p className="todo-count">
            오늘 <b className="num">{s.doneToday}</b> / <span className="num">{s.total}</span> 완료
          </p>
          <p className="hint">이 브라우저에만 저장돼요. 회사 기밀은 적지 마세요.</p>
        </div>
      </div>

      <form className="todo-add" onSubmit={add}>
        <label htmlFor="todo-title" className="sr-only">
          할 일
        </label>
        <input id="todo-title" className="input" placeholder="할 일 추가 (예: 엑셀 취합 프롬프트 써 보기)" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
        <div className="todo-add-row">
          <div className="seg small" role="radiogroup" aria-label="중요도">
            {(["high", "normal", "low"] as Priority[]).map((p) => (
              <button key={p} type="button" role="radio" aria-checked={prio === p} aria-current={prio === p ? "true" : undefined} onClick={() => setPrio(p)}>
                {PRIORITY_LABEL[p]}
              </button>
            ))}
          </div>
          <DateField value={due} onChange={setDue} today={today} />
          <button className="btn primary" type="submit" disabled={!title.trim()}>
            추가
          </button>
        </div>
        {warn && <p className="b-warn">{warn}처럼 보이는 내용이 있어요. 개인용 할 일만 적어 주세요.</p>}
      </form>

      <div className="todo-tabs" role="tablist" aria-label="할 일 구분">
        {(
          [
            ["today", "오늘", s.today.length],
            ["upcoming", "예정", s.upcoming.length],
            ["held", "보류", s.held.length],
            ["done", "완료", s.done.length],
          ] as const
        ).map(([k, label, n]) => (
          <button key={k} role="tab" aria-selected={tab === k} className="todo-tab" onClick={() => setTab(k)}>
            {label} <span className="num">{n}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="todo-empty">{tab === "today" ? "오늘 할 일이 없어요." : tab === "upcoming" ? "예정된 일이 없어요." : tab === "held" ? "보류한 일이 없어요." : "아직 완료한 일이 없어요."}</p>
      ) : (
        <ul className="todo-list" role="tabpanel">
          {shown.map((t) => (
            <li key={t.id} className={`todo-item p-${t.priority}${t.done ? " is-done" : ""}`}>
              <button type="button" className="todo-check" role="checkbox" aria-checked={t.done} aria-label={`${t.title} ${t.done ? "완료 취소" : "완료"}`} onClick={() => onToggle(t)}>
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
                  <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <div className="todo-body">
                {editing === t.id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      const nt = String(f.get("t") ?? "").trim();
                      const nd = editDue || null;
                      const np = (f.get("p") as Priority) ?? t.priority;
                      if (nt) save(list.map((x) => (x.id === t.id ? { ...x, title: nt.slice(0, 120), due: nd, priority: np } : x)));
                      setEditing(null);
                    }}
                    className="todo-edit"
                  >
                    <input name="t" className="input" defaultValue={t.title} autoFocus aria-label="할 일 수정" maxLength={120} />
                    <select name="p" className="input" defaultValue={t.priority} aria-label="중요도">
                      {(["high", "normal", "low"] as Priority[]).map((p) => (
                        <option key={p} value={p}>
                          {PRIORITY_LABEL[p]}
                        </option>
                      ))}
                    </select>
                    <DateField value={editDue} onChange={setEditDue} today={today} compact />
                    <button className="btn primary" type="submit">
                      저장
                    </button>
                    <button className="btn ghost" type="button" onClick={() => setEditing(null)}>
                      취소
                    </button>
                  </form>
                ) : (
                  <>
                    <span className="todo-title">{t.title}</span>
                    <span className="todo-meta">
                      {t.priority !== "normal" && <span className={`prio ${t.priority}`}>{PRIORITY_LABEL[t.priority]}</span>}
                      {!t.done && <span>{dueLabel(t.due, today)}</span>}
                      {t.done && t.doneAt && <span>{dueLabel(t.doneAt, today) === "오늘" ? "오늘 완료" : `${dueLabel(t.doneAt, today)} 완료`}</span>}
                      {t.carried > 0 && !t.done && <span className="carried">{t.carried}번 이월</span>}
                    </span>
                  </>
                )}
              </div>
              {editing !== t.id && (
                <div className="todo-acts">
                  {!t.done && (
                    <button type="button" className="txt-btn" onClick={() => save(toggleHold(list, t.id))}>
                      {t.held ? "다시 진행" : "보류"}
                    </button>
                  )}
                  {!t.done && !t.held && (
                    <button type="button" className="txt-btn" onClick={() => save(postpone(list, t.id, today))}>
                      내일로
                    </button>
                  )}
                  {!t.done && (
                    <button type="button" className="icon-btn" aria-label={`${t.title} 수정`} onClick={() => {
                        setEditDue(t.due && t.due !== today ? t.due : "");
                        setEditing(t.id);
                      }}>
                      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden>
                        <path d="M3 13l.6-2.6L10.8 3.2a1.3 1.3 0 0 1 1.9 0l.1.1a1.3 1.3 0 0 1 0 1.9L5.6 12.4z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                      </svg>
                    </button>
                  )}
                  <button type="button" className="icon-btn" aria-label={`${t.title} 삭제`} onClick={() => remove(t)}>
                    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden>
                      <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {undo && (
        <p className="todo-undo" role="status">
          ‘{undo.item.title}’ 삭제했어요
          <button
            type="button"
            className="linklike"
            onClick={() => {
              const next = [...list];
              next.splice(undo.index, 0, undo.item);
              save(next);
              setUndo(null);
            }}
          >
            되돌리기
          </button>
        </p>
      )}
      {raw === BLOCKED && <p className="b-warn">이 브라우저가 저장을 막고 있어 새로고침하면 목록이 사라져요.</p>}
    </div>
  );
}
