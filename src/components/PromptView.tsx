"use client";

import { useState, type ReactNode } from "react";
import { displayText } from "@/lib/prompts";

// 프롬프트 해부 보기: 평평한 글 대신 뼈대를 보여 준다.
// - [요청] · <task> 같은 구역 머리 → 왼쪽 레일의 구역 표
// - 아직 안 채운 [빈칸] → 점선 칩, 사용자가 넣은 값 → 밑줄 강조
// - 목록 → 깔끔한 표시
// - 입력이 바뀌면 바뀐 줄만 잠깐 빛난다 (줄 내용으로 key를 잡아 바뀐 줄만 다시 그려짐)

const TAG_NAME: Record<string, string> = {
  instructions: "내 업무 지침",
  task: "요청",
  context: "참고 상황",
  quality: "품질 기준",
};

type Line = { kind: "text" | "item" | "gap"; marker?: string; body: string };
type Section = { name: string | null; lines: Line[] };

function parse(text: string): Section[] {
  const out: Section[] = [{ name: null, lines: [] }];
  for (const raw of displayText(text).split("\n")) {
    const t = raw.trim();
    const bracket = t.match(/^\[([^\]]{1,20})\]$/);
    const open = t.match(/^<([a-z_]+)>$/i);
    if (bracket || open) {
      out.push({ name: bracket ? bracket[1] : (TAG_NAME[open![1].toLowerCase()] ?? open![1]), lines: [] });
      continue;
    }
    if (/^<\/[a-z_]+>$/i.test(t)) continue;
    const sec = out[out.length - 1];
    if (!t) {
      if (sec.lines.length && sec.lines[sec.lines.length - 1].kind !== "gap") sec.lines.push({ kind: "gap", body: "" });
      continue;
    }
    const m = t.match(/^([-•·]|\d{1,2}[.)]|[①-⑩])\s*(.*)$/);
    if (m && m[2]) sec.lines.push({ kind: "item", marker: /^[-•·]$/.test(m[1]) ? "" : m[1], body: m[2] });
    else sec.lines.push({ kind: "text", body: t });
  }
  for (const s of out) while (s.lines.length && s.lines[s.lines.length - 1].kind === "gap") s.lines.pop();
  return out.filter((s) => s.name || s.lines.length);
}

const lineKey = (l: Line) => `${l.kind}:${l.marker ?? ""}:${l.body}`;
const keysOf = (text: string) => new Set(parse(text).flatMap((s) => s.lines.map(lineKey)));

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** 한 줄 안의 [빈칸]과 사용자가 넣은 값을 표시 */
function inline(body: string, fills: string[]): ReactNode[] {
  const parts = body.split(/(\[[^\]\n]{1,30}\])/g);
  const fillRe = fills.length ? new RegExp(`(${fills.map(esc).join("|")})`, "g") : null;
  return parts.flatMap((part, i) => {
    if (/^\[[^\]]+\]$/.test(part)) {
      return [
        <span key={i} className="pv-blank" title="아직 채우지 않은 빈칸">
          {part.slice(1, -1)}
        </span>,
      ];
    }
    if (!fillRe) return [part];
    return part.split(fillRe).map((seg, j) =>
      fills.includes(seg) ? (
        <mark key={`${i}-${j}`} className="pv-fill">
          {seg}
        </mark>
      ) : (
        seg
      ),
    );
  });
}

export function PromptView({ text, fills = [], label, sweep = 0 }: { text: string; fills?: string[]; label: string; sweep?: number }) {
  // 직전 글을 상태로 들고 있다가, 글이 바뀐 순간의 '새로 생긴 줄'만 표시한다 (렌더 중 파생 상태 패턴)
  const [snap, setSnap] = useState<{ text: string; prev: Set<string> | null }>({ text, prev: null });
  if (snap.text !== text) setSnap({ text, prev: keysOf(snap.text) });

  const sections = parse(text);
  const cleanFills = [...new Set(fills.map((f) => f.trim()).filter((f) => f.length >= 2))].sort((a, b) => b.length - a.length);
  const blanks = (text.match(/\[[^\]\n]{1,30}\]/g) ?? []).filter((b) => !/^\[(내 업무 지침|요청|참고 상황|품질 기준)\]$/.test(b)).length;

  return (
    <div className="pv" role="document" aria-label={label} tabIndex={0}>
      <div className="pv-meta" aria-hidden>
        <span>{sections.filter((s) => s.name).length || 1}개 구역</span>
        <span className="num">{text.length.toLocaleString("ko-KR")}자</span>
        {blanks > 0 && <span className="pv-meta-blank">빈칸 {blanks}</span>}
      </div>
      {sections.map((s, si) => (
        <section key={`${si}-${s.name ?? ""}`} className={`pv-sec${s.name ? "" : " is-intro"}`} style={{ "--k": si } as React.CSSProperties}>
          {s.name && <h4 className="pv-tag">{s.name}</h4>}
          <div className="pv-body">
            {s.lines.map((l, li) => {
              const fresh = snap.prev !== null && l.kind !== "gap" && !snap.prev.has(lineKey(l));
              if (l.kind === "gap") return <div key={`${li}-gap`} className="pv-gap" />;
              return (
                <p key={`${li}:${l.marker ?? ""}:${l.body}`} className={`pv-line${l.kind === "item" ? " is-item" : ""}${fresh ? " is-fresh" : ""}`}>
                  {l.kind === "item" && <span className="pv-mark">{l.marker || ""}</span>}
                  <span>{inline(l.body, cleanFills)}</span>
                </p>
              );
            })}
          </div>
        </section>
      ))}
      {sweep > 0 && <span key={sweep} className="pv-sweep" aria-hidden />}
    </div>
  );
}
