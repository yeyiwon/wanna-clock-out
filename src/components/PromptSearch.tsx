"use client";

import { useMemo, useState } from "react";
import { PROMPTS, type PromptGroup } from "@/lib/prompts";
import { CopyBlock } from "./CopyBlock";
import { Icon } from "./Icon";
import { parseJSON, useStoredRaw, writeStored } from "./useStored";

const FAV_KEY = "pfi_fav_prompts";

const GROUPS: PromptGroup[] = ["BEST 6", "심화 예제", "정기 알림", "개인 설정", "Notion 기록"];

function norm(s: string) {
  return s.toLowerCase().replace(/\s+/g, "");
}

export function PromptSearch({ initialQ = "", initialG = "" }: { initialQ?: string; initialG?: string }) {
  const [q, setQ] = useState(initialQ);
  const [g, setG] = useState<PromptGroup | "all" | "fav">(GROUPS.includes(initialG as PromptGroup) ? (initialG as PromptGroup) : "all");
  const [open, setOpen] = useState<string | null>(null);
  const favRaw = useStoredRaw(FAV_KEY);
  const favs = useMemo(() => parseJSON<string[]>(favRaw, []), [favRaw]);

  const list = useMemo(() => {
    const words = q.trim().split(/\s+/).filter(Boolean).map(norm);
    return PROMPTS.filter((p) => g === "all" || (g === "fav" ? favs.includes(p.id) : p.group === g)).filter((p) => {
      const hay = norm(`${p.title} ${p.group} ${p.text} ${p.check ?? ""}`);
      return words.every((w) => hay.includes(w));
    });
  }, [q, g, favs]);

  return (
    <div className="psearch">
      <div className="psearch-bar">
        <label className="search">
          <span className="sr-only">프롬프트 검색</span>
          <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5L14 14" />
          </svg>
          <input
            type="search"
            value={q}
            placeholder="예: 전표, 엑셀 취합, 현금흐름, 공시"
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <div className="chips" role="group" aria-label="분류">
          {(["all", "fav", ...GROUPS] as const).map((k) => (
            <button key={k} type="button" className="chip-btn" aria-pressed={g === k} onClick={() => setG(k)}>
              {k === "all" ? "전체" : k === "fav" ? `★ 즐겨찾기 ${favs.length}` : k}
            </button>
          ))}
        </div>
      </div>
      <p className="psearch-count" aria-live="polite">
        {list.length}개
      </p>
      {list.length === 0 ? (
        <div className="empty">
          <p>찾는 문장이 없어요.</p>
          <p className="dim">{g === "fav" ? "목록에서 ☆를 누르면 여기에 모여요." : "‘엑셀’, ‘결산’, ‘알림’처럼 짧은 단어로 찾아보거나 분류를 ‘전체’로 바꿔 보세요."}</p>
        </div>
      ) : (
        <ul className="plist">
          {list.map((p) => {
            const isOpen = open === p.id;
            return (
              <li key={p.id} className={isOpen ? "pitem open" : "pitem"}>
                <div className="pitem-row">
                <button type="button" className="pitem-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : p.id)}>
                  <span className="pitem-main">
                    <span className="pitem-title">{p.title}</span>
                    <span className="pitem-preview">{p.text.split("\n")[0]}</span>
                  </span>
                  <span className="pitem-tags">
                    <span className="tag">{p.group}</span>
                    <span className={`tag tool-${p.tool}`}>{p.tool === "claude" ? "Claude" : "ChatGPT"}</span>
                  </span>
                  <Icon name="chevron" className="pitem-chev" />
                </button>
                <button
                  type="button"
                  className={favs.includes(p.id) ? "star on" : "star"}
                  aria-pressed={favs.includes(p.id)}
                  aria-label={favs.includes(p.id) ? `${p.title} 즐겨찾기 해제` : `${p.title} 즐겨찾기`}
                  onClick={() => {
                    const on = favs.includes(p.id);
                    writeStored(FAV_KEY, JSON.stringify(on ? favs.filter((x) => x !== p.id) : [...favs, p.id]));
                  }}
                >
                  {favs.includes(p.id) ? "★" : "☆"}
                </button>
                </div>
                {isOpen && (
                  <div className="pitem-body">
                    <CopyBlock p={p} compact />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
