"use client";

import { useMemo, useState } from "react";
import { TASKS, compose, initialValues, missingRequired, type TaskType, type Values } from "@/lib/builder";
import { NOTION_PAGES, PROMPTS, type Tool } from "@/lib/prompts";
import { CopyButton } from "./CopyButton";
import { earn } from "./dragon-store";
import { Handoff } from "./Handoff";
import { Icon } from "./Icon";
import { petSay } from "./pet-bus";
import { parseJSON, useStoredRaw, writeStored } from "./useStored";

const SAVED_KEY = "pfi_builder_templates";

interface Saved {
  id: string;
  name: string;
  task: string;
  tool: Tool;
  values: Values;
  extra: string;
  savedAt: string;
}

export function Builder() {
  const [taskId, setTaskId] = useState(TASKS[0].id);
  const task = TASKS.find((t) => t.id === taskId)!;
  const [values, setValues] = useState<Record<string, Values>>({});
  const [tool, setTool] = useState<Tool>(TASKS[0].recommended);
  const [extra, setExtra] = useState("");
  const [name, setName] = useState("");
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const v = values[taskId] ?? initialValues(task);
  const out = useMemo(() => compose(task, v, tool, extra), [task, v, tool, extra]);
  const missing = missingRequired(task, v);
  const savedRaw = useStoredRaw(SAVED_KEY);
  const saved = useMemo(() => parseJSON<Saved[]>(savedRaw, []), [savedRaw]);

  const set = (k: string, val: string | string[]) => setValues((all) => ({ ...all, [taskId]: { ...v, [k]: val } }));
  const pick = (t: TaskType) => {
    setTaskId(t.id);
    setTool(t.recommended);
    petSay("think", `${t.name}! 빈칸만 채워 주세요.`, 2200);
  };

  return (
    <div className="builder">
      <section className="b-types" aria-label="작업 유형">
        <h2 className="b-step">
          <span className="step-n">1</span> 어떤 일인가요?
        </h2>
        <div className="types" role="radiogroup" aria-label="작업 유형">
          {TASKS.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={t.id === taskId} className="type" onClick={() => pick(t)}>
              <b>{t.name}</b>
              <span>{t.blurb}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="b-main">
        <section className="b-form" aria-labelledby="b2">
          <h2 className="b-step" id="b2">
            <span className="step-n">2</span> 빈칸 채우기
          </h2>
          <p className="b-privacy">
            <Icon name="check" size={14} /> 입력한 내용은 이 브라우저 밖으로 보내지 않아요. 실제 회사 이름·금액·거래처는 넣지 마세요.
          </p>
          {task.fields.map((f) => (
            <div className="field" key={`${taskId}-${f.key}`}>
              {f.kind === "multi" ? (
                <fieldset className="multi">
                  <legend className="label">{f.label}</legend>
                  <div className="chips">
                    {f.options.map((o) => {
                      const cur = (v[f.key] as string[]) ?? [];
                      const on = cur.includes(o);
                      return (
                        <button key={o} type="button" className="chip-btn" aria-pressed={on} onClick={() => set(f.key, on ? cur.filter((x) => x !== o) : [...cur, o])}>
                          {o}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ) : f.kind === "choice" ? (
                <fieldset className="multi">
                  <legend className="label">{f.label}</legend>
                  <div className="chips">
                    {f.options.map((o) => (
                      <button key={o} type="button" className="chip-btn" aria-pressed={v[f.key] === o} onClick={() => set(f.key, o)}>
                        {o}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ) : (
                <>
                  <label htmlFor={`f-${f.key}`}>
                    {f.label}
                    {f.required && <span className="req"> 필수</span>}
                  </label>
                  {f.kind === "area" ? (
                    <textarea id={`f-${f.key}`} className="input plain" rows={3} placeholder={f.placeholder} value={(v[f.key] as string) ?? ""} onChange={(e) => set(f.key, e.target.value)} />
                  ) : (
                    <input id={`f-${f.key}`} className="input" placeholder={f.placeholder} value={(v[f.key] as string) ?? ""} onChange={(e) => set(f.key, e.target.value)} />
                  )}
                  {f.hint && <span className="dim small">{f.hint}</span>}
                </>
              )}
            </div>
          ))}
          <div className="field">
            <label htmlFor="f-extra">더 바라는 점 (선택)</label>
            <input id="f-extra" className="input" placeholder="예: 표는 5행 이내로, 쉬운 말로" value={extra} onChange={(e) => setExtra(e.target.value)} />
          </div>
          <p className="dim small">
            바탕이 된 Notion 문장:{" "}
            {task.basedOn.map((id, i) => {
              const p = PROMPTS.find((x) => x.id === id);
              return p ? (
                <a key={id} href={NOTION_PAGES[p.page]} target="_blank" rel="noreferrer">
                  {i > 0 && ", "}
                  {p.title}
                </a>
              ) : null;
            })}
          </p>
        </section>

        <section className="b-out" aria-labelledby="b3">
          <div className="b-out-head">
            <h2 className="b-step" id="b3">
              <span className="step-n">3</span> 완성!
            </h2>
            <div className="seg" role="group" aria-label="어디에 쓸까요">
              {(["chatgpt", "claude"] as Tool[]).map((x) => (
                <button key={x} type="button" aria-current={tool === x ? "true" : undefined} onClick={() => setTool(x)}>
                  {x === "claude" ? "Claude용" : "ChatGPT용"}
                  {task.recommended === x && <span className="rec">추천</span>}
                </button>
              ))}
            </div>
          </div>
          {missing.length > 0 && <p className="b-missing">‘{missing.join(", ")}’을(를) 채우면 [ ] 자리가 완성돼요.</p>}
          <pre className="b-preview" tabIndex={0} aria-label="완성된 프롬프트" aria-live="polite">
            {out}
          </pre>
          <div className="b-actions">
            <CopyButton text={out} label="복사하기" className="btn primary" icon earnKind="build" />
            <Handoff tool={tool} text={out} earnKind="build" />
          </div>
          <form
            className="b-save"
            onSubmit={(e) => {
              e.preventDefault();
              const nm = name.trim() || `${task.name} ${saved.filter((x) => x.task === task.id).length + 1}`;
              const item: Saved = { id: crypto.randomUUID(), name: nm, task: task.id, tool, values: v, extra, savedAt: new Date().toISOString() };
              const ok = writeStored(SAVED_KEY, JSON.stringify([item, ...saved].slice(0, 50)));
              if (ok) {
                const grew = earn("save");
                setSaveMsg(`‘${nm}’ 저장했어요`);
                petSay("happy", grew ? "템플릿 저장! 저도 쑥 컸어요!" : "내 템플릿에 넣어 뒀어요!", 3000);
                setName("");
              } else setSaveMsg("이 브라우저가 저장을 막고 있어요");
              setTimeout(() => setSaveMsg(null), 3500);
            }}
          >
            <label htmlFor="tpl-name" className="sr-only">
              템플릿 이름
            </label>
            <input id="tpl-name" className="input" placeholder="내 템플릿 이름 (예: 월말 전표 점검)" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} />
            <button className="btn" type="submit">
              내 템플릿으로 저장
            </button>
            <span className="dim small" aria-live="polite">
              {saveMsg}
            </span>
          </form>
        </section>
      </div>

      <section className="b-saved" aria-labelledby="saved-h">
        <div className="block-head">
          <h2 id="saved-h">내 템플릿</h2>
          <span className="badge-local">이 브라우저에만 저장</span>
        </div>
        {savedRaw !== undefined && saved.length === 0 ? (
          <p className="dim">아직 저장한 템플릿이 없어요. 자주 쓰는 조합을 저장해 두면 다음엔 한 번에 불러와요.</p>
        ) : (
          <ul className="saved">
            {saved.map((x) => {
              const t = TASKS.find((tt) => tt.id === x.task);
              if (!t) return null;
              return (
                <li key={x.id}>
                  <button
                    type="button"
                    className="saved-load"
                    onClick={() => {
                      setTaskId(t.id);
                      setValues((all) => ({ ...all, [t.id]: { ...initialValues(t), ...x.values } }));
                      setTool(x.tool);
                      setExtra(x.extra);
                      petSay("happy", `‘${x.name}’ 불러왔어요!`, 2200);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    <b>{x.name}</b>
                    <span className="dim small">
                      {t.name} · {x.tool === "claude" ? "Claude" : "ChatGPT"}용 · {x.savedAt.slice(0, 10)}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="linklike"
                    onClick={() => {
                      if (confirm(`‘${x.name}’ 템플릿을 지울까요? 되돌릴 수 없어요.`)) writeStored(SAVED_KEY, JSON.stringify(saved.filter((y) => y.id !== x.id)));
                    }}
                  >
                    삭제
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
