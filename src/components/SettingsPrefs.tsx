"use client";

import { useState } from "react";
import { OUTPUT_FORMATS } from "@/lib/builder";
import { parseJSON, useStoredRaw, writeStored } from "./useStored";

const PREFS_KEY = "pfi_prefs";
const KEYS = ["pfi_todos", "pfi_memo", "pfi_notes", "pfi_builder_last", "pfi_builder_presets", "pfi_fav_prompts", "pfi_prefs", "pfi_seen_news", "pfi_intro_done"];

/** AI 도우미 기본값 — 이 기기에만 저장 */
export function SettingsPrefs() {
  const prefs = parseJSON<{ tool?: string; format?: string }>(useStoredRaw(PREFS_KEY), {});
  const set = (patch: Record<string, string>) => writeStored(PREFS_KEY, JSON.stringify({ ...prefs, ...patch }));
  const tool = prefs.tool ?? "auto";
  const format = prefs.format ?? OUTPUT_FORMATS[0];
  return (
    <dl className="prefs">
      <div>
        <dt>먼저 열 AI</dt>
        <dd className="seg" role="radiogroup" aria-label="먼저 열 AI">
          {[
            ["auto", "업무별 추천"],
            ["chatgpt", "ChatGPT"],
            ["claude", "Claude"],
          ].map(([k, label]) => (
            <button key={k} type="button" role="radio" aria-checked={tool === k} aria-current={tool === k ? "true" : undefined} onClick={() => set({ tool: k })}>
              {label}
            </button>
          ))}
        </dd>
      </div>
      <div>
        <dt>결과 형식</dt>
        <dd className="chips">
          {OUTPUT_FORMATS.map((f) => (
            <button key={f} type="button" className="chip-btn" aria-pressed={format === f} onClick={() => set({ format: f })}>
              {f}
            </button>
          ))}
        </dd>
      </div>
    </dl>
  );
}

/** 이 기기에 저장된 할 일·메모·노트·설정 지우기 (확인 후) */
export function ClearLocalData() {
  const [msg, setMsg] = useState("");
  return (
    <div className="clear-data">
      <button
        type="button"
        className="btn ghost"
        onClick={() => {
          if (!window.confirm("이 기기에 저장된 할 일·메모·노트·제조기 설정을 모두 지울까요? 되돌릴 수 없어요.")) return;
          for (const k of KEYS) writeStored(k, null);
          setMsg("지웠어요.");
        }}
      >
        이 기기 데이터 지우기
      </button>
      <span className="dim small" aria-live="polite">
        {msg}
      </span>
    </div>
  );
}
