"use client";

import { useMemo, useRef, useState } from "react";
import { OUTPUT_FORMATS, TASKS, compose, initialValues, looksSensitive, missingRequired, qualityChecks, savableValues, type Task, type Tool, type Values } from "@/lib/builder";
import { NOTION_PAGES, PROMPTS } from "@/lib/prompts";
import { CopyButton } from "./CopyButton";
import { PromptView } from "./PromptView";
import { Handoff } from "./Handoff";
import { Icon } from "./Icon";
import { parseJSON, useStoredRaw, writeStored } from "./useStored";

// 저장하는 것: 작업 유형 · 선택형 값 · 추천 AI · 결과 형식. 자유 입력(작업 순서·참고 상황)은 저장하지 않는다.
const LAST_KEY = "pfi_builder_last";
const PRESET_KEY = "pfi_builder_presets";
export const PREFS_KEY = "pfi_prefs"; // 설정 화면의 기본 AI·결과 형식

interface Setting {
  task: string;
  tool: Tool;
  format: string;
  values: Values;
}
interface Preset extends Setting {
  id: string;
  name: string;
}

const findPrompt = (id: string) => PROMPTS.find((p) => p.id === id);

export function Builder({ initialTask, initialPreset }: { initialTask?: string; initialPreset?: string }) {
  const lastRaw = useStoredRaw(LAST_KEY);
  const prefs = parseJSON<{ tool?: string; format?: string }>(useStoredRaw(PREFS_KEY), {});
  const presetRaw = useStoredRaw(PRESET_KEY);
  const last = useMemo(() => parseJSON<Record<string, Setting>>(lastRaw, {}), [lastRaw]);
  const presets = useMemo(() => parseJSON<Preset[]>(presetRaw, []), [presetRaw]);

  const [taskId, setTaskId] = useState(TASKS.some((t) => t.id === initialTask) ? initialTask! : TASKS[0].id);
  const task = TASKS.find((t) => t.id === taskId)!;
  const [byTask, setByTask] = useState<Record<string, { values: Values; tool: Tool; format: string }>>({});
  const cur = byTask[taskId] ?? {
    values: { ...initialValues(task), ...(last[taskId]?.values ?? {}) },
    tool: last[taskId]?.tool ?? (prefs.tool === "chatgpt" || prefs.tool === "claude" ? prefs.tool : task.recommended),
    format: last[taskId]?.format ?? (prefs.format && OUTPUT_FORMATS.includes(prefs.format) ? prefs.format : OUTPUT_FORMATS[0]),
  };
  const [edited, setEdited] = useState<string | null>(null);
  const [stale, setStale] = useState(false); // 직접 고친 뒤 입력이 바뀌었는지
  const [editing, setEditing] = useState(false); // 해부 보기 ↔ 직접 고치기
  const [sweep, setSweep] = useState(0); // 복사 성공 때 결과 위로 빛이 한 번 지나감
  const [presetName, setPresetName] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const complete = useRef<Record<string, boolean>>({});
  const [presetApplied, setPresetApplied] = useState(false);
  // 내 지식에서 고른 설정을 한 번만 불러온다 (저장소를 읽은 뒤)
  if (initialPreset && !presetApplied && presetRaw !== undefined) {
    const p = presets.find((x) => x.id === initialPreset);
    const t = p && TASKS.find((x) => x.id === p.task);
    setPresetApplied(true);
    if (p && t) {
      setTaskId(t.id);
      setByTask((all) => ({ ...all, [t.id]: { values: { ...initialValues(t), ...p.values }, tool: p.tool, format: p.format } }));
    }
  }

  const generated = useMemo(() => compose({ task, values: cur.values, tool: cur.tool, format: cur.format, find: findPrompt }), [task, cur.values, cur.tool, cur.format]);
  const output = edited ?? generated;
  const checks = useMemo(() => qualityChecks(output), [output]);
  const passed = checks.filter((c) => c.ok).length;
  const missing = missingRequired(task, cur.values);
  const freeText = [...task.slots.filter((s) => s.kind === "area" || s.kind === "text").map((s) => cur.values[s.key] ?? ""), ...(task.context ?? []).map((c) => cur.values[c.key] ?? "")].join(" ");
  const warn = looksSensitive(freeText);

  const update = (patch: Partial<{ values: Values; tool: Tool; format: string }>) => {
    const next = { ...cur, ...patch };
    setByTask((all) => ({ ...all, [taskId]: next }));
    if (edited !== null) setStale(true); // 직접 고친 내용은 지우지 않고, 새로 만들지 묻는다
    const nowMissing = missingRequired(task, next.values).length;
    if (nowMissing === 0 && !complete.current[taskId]) {
      complete.current[taskId] = true;
    }
    if (nowMissing > 0) complete.current[taskId] = false;
  };
  const onCopied = (ok: boolean) => {
    if (!ok) return;
    rememberLast();
    setSweep((n) => n + 1);
  };
  const setVal = (k: string, val: string) => update({ values: { ...cur.values, [k]: val } });

  const rememberLast = () => {
    const s: Setting = { task: taskId, tool: cur.tool, format: cur.format, values: savableValues(task, cur.values) };
    writeStored(LAST_KEY, JSON.stringify({ ...last, [taskId]: s }));
  };

  const choose = (t: Task) => {
    setTaskId(t.id);
    setEdited(null);
    setStale(false);
  };

  const base = findPrompt(task.base)!;

  return (
    <div className="builder">
      <div className="task-picker" role="radiogroup" aria-label="작업 유형">
        {TASKS.map((t) => (
          <button key={t.id} type="button" role="radio" aria-checked={t.id === taskId} className="task-pill" onClick={() => choose(t)}>
            <b>{t.name}</b>
            <span>{t.blurb}</span>
          </button>
        ))}
      </div>

      <div className="b-grid">
        <section className="b-input" aria-labelledby="b-in">
          <h2 id="b-in" className="b-h">빈칸 채우기</h2>
          <p className="b-privacy">
            <Icon name="check" size={14} /> 브라우저 안에서만 조립돼요. 실제 회사명·거래처·금액은 넣지 마세요.
          </p>

          {task.slots.map((s) => (
            <div className="field" key={`${taskId}-${s.key}`}>
              {s.kind === "multi" || s.kind === "choice" ? (
                <fieldset className="fs">
                  <legend className="label">
                    {s.label}
                    {s.required && <span className="req">필수</span>}
                  </legend>
                  <div className="chips">
                    {s.options!.map((o) => {
                      const val = cur.values[s.key] ?? "";
                      const list = val.split("|").filter(Boolean);
                      const on = s.kind === "multi" ? list.includes(o) : val === o;
                      return (
                        <button
                          key={o}
                          type="button"
                          className="chip-btn"
                          aria-pressed={on}
                          onClick={() => setVal(s.key, s.kind === "multi" ? (on ? list.filter((x) => x !== o) : [...list, o]).join("|") : o)}
                        >
                          {o}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ) : (
                <>
                  <label htmlFor={`s-${s.key}`}>
                    {s.label}
                    {s.required && <span className="req">필수</span>}
                  </label>
                  {s.kind === "area" ? (
                    <textarea id={`s-${s.key}`} className="input soft" rows={3} placeholder={s.placeholder} value={cur.values[s.key] ?? ""} onChange={(e) => setVal(s.key, e.target.value)} />
                  ) : (
                    <input
                      id={`s-${s.key}`}
                      className="input"
                      inputMode={s.kind === "number" ? "numeric" : undefined}
                      placeholder={s.placeholder}
                      value={cur.values[s.key] ?? ""}
                      onChange={(e) => setVal(s.key, s.kind === "number" ? e.target.value.replace(/[^\d]/g, "").slice(0, 3) : e.target.value)}
                    />
                  )}
                  {s.hint && <span className="hint">{s.hint}</span>}
                </>
              )}
            </div>
          ))}

          {(task.context ?? []).map((c) => (
            <div className="field" key={`${taskId}-${c.key}`}>
              <label htmlFor={`c-${c.key}`}>{c.label}</label>
              <input id={`c-${c.key}`} className="input" placeholder={c.placeholder} value={cur.values[c.key] ?? ""} onChange={(e) => setVal(c.key, e.target.value)} />
            </div>
          ))}

          <fieldset className="fs">
            <legend className="label">결과를 어떻게 받을까요?</legend>
            <div className="chips">
              {OUTPUT_FORMATS.map((f) => (
                <button key={f} type="button" className="chip-btn" aria-pressed={cur.format === f} onClick={() => update({ format: f })}>
                  {f}
                </button>
              ))}
            </div>
          </fieldset>

          {warn && (
            <p className="b-warn" role="alert">
              {warn}가 보여요. 실제 정보라면 지우고 가상 값으로 바꿔 주세요. (이 칸은 기기에 저장되지 않아요)
            </p>
          )}

          <p className="b-source">
            {base.local ? (
              <>바탕: 퇴근하자 기본 템플릿 &lsquo;{base.title}&rsquo;</>
            ) : (
              <>
                바탕: Notion &lsquo;
                <a href={NOTION_PAGES[base.page]} target="_blank" rel="noreferrer">
                  {base.title}
                </a>
                &rsquo;
              </>
            )}
          </p>
        </section>

        <section className="b-result" aria-labelledby="b-out">
          <div className="b-result-head">
            <h2 id="b-out" className="b-h">완성된 프롬프트</h2>
            <div className="seg" role="group" aria-label="어느 AI용으로 만들까요">
              {(["chatgpt", "claude"] as Tool[]).map((x) => (
                <button key={x} type="button" aria-current={cur.tool === x ? "true" : undefined} onClick={() => update({ tool: x })}>
                  {x === "claude" ? "Claude" : "ChatGPT"}
                  {task.recommended === x && <span className="rec">추천</span>}
                </button>
              ))}
            </div>
          </div>
          <p className="b-why">{task.why}</p>

          {missing.length > 0 && <p className="b-missing">‘{missing.join("’, ‘")}’을 채우면 [ ] 자리가 완성돼요.</p>}

          {editing ? (
            <>
              <label htmlFor="b-text" className="sr-only">
                완성된 프롬프트 직접 고치기
              </label>
              <textarea id="b-text" className="b-text" value={output} onChange={(e) => setEdited(e.target.value)} spellCheck={false} autoFocus />
            </>
          ) : (
            <PromptView
              text={output}
              label="완성된 프롬프트"
              sweep={sweep}
              fills={Object.values(cur.values).filter((v): v is string => typeof v === "string")}
            />
          )}
          <div className="b-view-toggle">
            <button type="button" className="chip-btn" aria-pressed={editing} onClick={() => setEditing((e) => !e)}>
              {editing ? "다 고쳤어요 · 보기로" : "직접 고치기"}
            </button>
          </div>
          <div className="b-edit-state">
            {edited !== null ? (
              <>
                <span className="tag tool-claude">{stale ? "입력이 바뀌었어요" : "직접 수정함"}</span>
                <button
                  type="button"
                  className="linklike"
                  onClick={() => {
                    setEdited(null);
                    setStale(false);
                  }}
                >
                  {stale ? "새 입력으로 다시 만들기 (수정 내용 버림)" : "원래대로 되돌리기"}
                </button>
              </>
            ) : (
              <span className="dim small">입력하는 대로 바로 바뀌고, 바뀐 줄은 잠깐 빛나요. 점선은 아직 안 채운 빈칸이에요.</span>
            )}
          </div>

          <section className="qc" aria-label="좋은 프롬프트 체크">
            <p className="qc-head">
              좋은 프롬프트 체크 <span className="qc-score">{passed} / {checks.length}</span>
            </p>
            <ul>
              {checks.map((c) => (
                <li key={c.id} className={c.ok ? "ok" : "no"}>
                  <b aria-hidden>{c.ok ? "✓" : "!"}</b>
                  <span>
                    {c.label}
                    <span className="sr-only">{c.ok ? " 들어 있음" : " 빠짐"}</span>
                    <small>{c.why}</small>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <div className="b-actions">
            <CopyButton
              text={output}
              label="복사하기"
              className="btn primary"
              icon
              onDone={onCopied}
            />
            <Handoff tool="chatgpt" text={output} label={task.recommended === "chatgpt" ? "ChatGPT 열기 (추천)" : "ChatGPT 열기"} onDone={onCopied} />
            <Handoff tool="claude" text={output} label={task.recommended === "claude" ? "Claude 열기 (추천)" : "Claude 열기"} onDone={onCopied} />
          </div>
          <p className="dim small">‘열기’를 누르면 복사한 뒤 새 탭에서 앱만 열어요. 입력창에 붙여넣기(⌘V / Ctrl+V) 하세요.</p>

          <form
            className="b-preset"
            onSubmit={(e) => {
              e.preventDefault();
              const name = presetName.trim() || `${task.name} 설정`;
              const p: Preset = { id: crypto.randomUUID(), name, task: taskId, tool: cur.tool, format: cur.format, values: savableValues(task, cur.values) };
              const ok = writeStored(PRESET_KEY, JSON.stringify([p, ...presets].slice(0, 30)));
              setNote(ok ? `‘${name}’ 저장 — 선택 항목만 저장했어요` : "이 브라우저가 저장을 막고 있어요");
              setPresetName("");
              setTimeout(() => setNote(null), 3500);
            }}
          >
            <label htmlFor="p-name" className="sr-only">
              설정 이름
            </label>
            <input id="p-name" className="input" placeholder="이 설정에 이름 붙이기 (예: 월말 전표 점검)" value={presetName} maxLength={30} onChange={(e) => setPresetName(e.target.value)} />
            <button className="btn" type="submit">
              설정 저장
            </button>
            <span className="small dim" aria-live="polite">
              {note}
            </span>
          </form>
        </section>
      </div>

      {presets.length > 0 && (
        <section className="b-presets" aria-labelledby="pr-h">
          <h2 id="pr-h" className="b-h">
            내 설정 <span className="badge-local">이 기기에만 저장 · 자유 입력 제외</span>
          </h2>
          <ul>
            {presets.map((p) => {
              const t = TASKS.find((x) => x.id === p.task);
              if (!t) return null;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    className="preset-load"
                    onClick={() => {
                      setTaskId(t.id);
                      setByTask((all) => ({ ...all, [t.id]: { values: { ...initialValues(t), ...p.values }, tool: p.tool, format: p.format } }));
                      setEdited(null);
                    }}
                  >
                    <b>{p.name}</b>
                    <span>
                      {t.name} · {p.tool === "claude" ? "Claude" : "ChatGPT"}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="linklike"
                    aria-label={`${p.name} 삭제`}
                    onClick={() => {
                      if (confirm(`‘${p.name}’ 설정을 지울까요?`)) writeStored(PRESET_KEY, JSON.stringify(presets.filter((x) => x.id !== p.id)));
                    }}
                  >
                    삭제
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
