"use client";

import { useMemo, useState } from "react";
import { NOTION_PAGES, PROMPTS, type PromptGroup } from "@/lib/prompts";
import { CopyButton } from "./CopyButton";
import { Handoff } from "./Handoff";

const GROUPS: PromptGroup[] = ["BEST 6", "심화 예제", "정기 알림", "개인 설정", "Notion 기록"];

export function PromptLibrary() {
  const [q, setQ] = useState("");
  const [g, setG] = useState<PromptGroup | "all">("all");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return PROMPTS.filter((p) => (g === "all" || p.group === g) && (!s || (p.title + " " + p.text + " " + (p.check ?? "")).toLowerCase().includes(s)));
  }, [q, g]);
  return (
    <div className="plib">
      <div className="plib-bar">
        <div className="field grow">
          <label htmlFor="pq">프롬프트 검색</label>
          <input id="pq" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="예: 대사, 현금흐름, Power Query, 공시" type="search" />
        </div>
        <div className="seg" role="group" aria-label="분류">
          {(["all", ...GROUPS] as const).map((k) => (
            <button key={k} type="button" aria-current={g === k ? "true" : undefined} onClick={() => setG(k)}>
              {k === "all" ? "전체" : k}
            </button>
          ))}
        </div>
      </div>
      <p className="meta" aria-live="polite">
        {list.length}개
      </p>
      <ul className="plib-list">
        {list.map((p) => (
          <li key={p.id}>
            <details>
              <summary>
                <span className="kicker">{p.group}</span>
                <span className="issue-title">{p.title}</span>
                <span className="meta">{p.tool === "claude" ? "Claude" : "ChatGPT"}용</span>
              </summary>
              <div className="issue-detail">
                <pre className="code">{p.text}</pre>
                {p.check && <p className="meta">검수 기준: {p.check}</p>}
                <div className="btn-row">
                  <CopyButton text={p.text} />
                  <Handoff tool={p.tool} text={p.text} id={`lib:${p.id}`} compact />
                  <a className="meta" href={NOTION_PAGES[p.page]} target="_blank" rel="noreferrer">
                    Notion 원문 ↗
                  </a>
                </div>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
