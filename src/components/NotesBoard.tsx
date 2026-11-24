"use client";

import Link from "next/link";
import { useState } from "react";
import { TASKS } from "@/lib/builder";
import { looksConfidential } from "@/lib/todo";
import { Icon } from "./Icon";
import { parseJSON, useStoredRaw, writeStored } from "./useStored";

// 개인 업무 노트 — 이 브라우저에만 저장. 회사 기밀은 적지 않는다.
const KEY = "pfi_notes";
type Item = { id: string; text: string; done?: boolean };
type LinkItem = { id: string; title: string; url: string };
type Notes = { guide: string; checks: Item[]; later: Item[]; links: LinkItem[] };
const EMPTY: Notes = { guide: "", checks: [], later: [], links: [] };

const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now() + Math.random()));
const safeUrl = (u: string) => {
  try {
    const x = new URL(u.trim());
    return x.protocol === "https:" || x.protocol === "http:" ? x.toString() : null;
  } catch {
    return null;
  }
};

function ItemList({ items, onChange, placeholder, label }: { items: Item[]; onChange: (next: Item[]) => void; placeholder: string; label: string }) {
  const [text, setText] = useState("");
  const warn = looksConfidential(text);
  return (
    <div className="nb-list">
      {items.length > 0 && (
        <ul>
          {items.map((it) => (
            <li key={it.id} className={it.done ? "is-done" : ""}>
              <label>
                <input type="checkbox" checked={!!it.done} onChange={() => onChange(items.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)))} />
                <span>{it.text}</span>
              </label>
              <button type="button" className="icon-btn" aria-label={`${it.text} 삭제`} onClick={() => onChange(items.filter((x) => x.id !== it.id))}>
                <Icon name="fail" size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="nb-add"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          onChange([...items, { id: uid(), text: text.trim().slice(0, 200) }]);
          setText("");
        }}
      >
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={label} maxLength={200} />
        <button className="btn" type="submit" disabled={!text.trim()}>
          추가
        </button>
      </form>
      {warn && <p className="b-warn">{warn}처럼 보이는 내용이 있어요. 회사 기밀은 적지 마세요.</p>}
    </div>
  );
}

export function NotesBoard({ notion }: { notion: { title: string; href: string }[] }) {
  const notes = { ...EMPTY, ...parseJSON<Partial<Notes>>(useStoredRaw(KEY), {}) };
  const presets = parseJSON<{ id: string; name: string; task: string }[]>(useStoredRaw("pfi_builder_presets"), []);
  const save = (patch: Partial<Notes>) => writeStored(KEY, JSON.stringify({ ...notes, ...patch }));
  const [lt, setLt] = useState("");
  const [lu, setLu] = useState("");
  const done = notes.checks.filter((c) => c.done).length;

  return (
    <div className="nb">
      <div className="nb-col">
        <section aria-labelledby="nb-g">
          <h2 id="nb-g">업무 지침</h2>
          <p className="nb-sub">매번 떠올리는 원칙·기준을 적어 두세요. 자동 저장돼요.</p>
          <textarea
            className="input nb-guide"
            value={notes.guide}
            onChange={(e) => save({ guide: e.target.value.slice(0, 4000) })}
            placeholder={"예: 결산 마감 D-3까지 미결 전표 정리\n보고 숫자는 원 단위 반올림 없이 원본 그대로"}
            aria-label="업무 지침"
          />
        </section>

        <section aria-labelledby="nb-c">
          <div className="nb-head">
            <h2 id="nb-c">체크리스트</h2>
            {notes.checks.length > 0 && (
              <span className="nb-count num">
                {done}/{notes.checks.length}
                {done > 0 && (
                  <button type="button" className="linklike" onClick={() => save({ checks: notes.checks.map((c) => ({ ...c, done: false })) })}>
                    모두 해제
                  </button>
                )}
              </span>
            )}
          </div>
          <p className="nb-sub">매달 반복해서 확인하는 항목. 다 쓰고 나면 ‘모두 해제’로 다시 써요.</p>
          <ItemList items={notes.checks} onChange={(checks) => save({ checks })} placeholder="예: 외화 환산 환율 기준일 확인" label="체크리스트 항목" />
        </section>
      </div>

      <div className="nb-col">
        <section aria-labelledby="nb-l">
          <h2 id="nb-l">나중에 확인</h2>
          <ItemList items={notes.later} onChange={(later) => save({ later })} placeholder="예: 리스 회계 개정안 시행일 확인" label="나중에 확인할 내용" />
        </section>

        <section aria-labelledby="nb-p">
          <h2 id="nb-p">자주 쓰는 요청문</h2>
          {presets.length === 0 ? (
            <p className="nb-sub">
              AI 도우미에서 ‘이 설정 저장’을 누르면 여기 모여요. <Link href="/builder">AI 도우미로</Link>
            </p>
          ) : (
            <ul className="link-rows">
              {presets.map((p) => (
                <li key={p.id}>
                  <Link href={`/builder?task=${p.task}&preset=${p.id}`}>
                    <b>{p.name}</b>
                    <span>{TASKS.find((t) => t.id === p.task)?.name ?? ""}</span>
                    <Icon name="arrow" size={14} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="nb-k">
          <h2 id="nb-k">공개 자료 링크</h2>
          {notes.links.length > 0 && (
            <ul className="link-rows">
              {notes.links.map((l) => (
                <li key={l.id}>
                  <a href={l.url} target="_blank" rel="noreferrer">
                    <b>{l.title}</b>
                    <span>{new URL(l.url).hostname}</span>
                    <Icon name="external" size={14} />
                  </a>
                  <button type="button" className="icon-btn" aria-label={`${l.title} 삭제`} onClick={() => save({ links: notes.links.filter((x) => x.id !== l.id) })}>
                    <Icon name="fail" size={13} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form
            className="nb-add nb-link"
            onSubmit={(e) => {
              e.preventDefault();
              const url = safeUrl(lu);
              if (!lt.trim() || !url) return;
              save({ links: [...notes.links, { id: uid(), title: lt.trim().slice(0, 60), url }] });
              setLt("");
              setLu("");
            }}
          >
            <input className="input" value={lt} onChange={(e) => setLt(e.target.value)} placeholder="이름 (예: K-IFRS 열람)" aria-label="링크 이름" maxLength={60} />
            <input className="input" value={lu} onChange={(e) => setLu(e.target.value)} placeholder="https://" aria-label="주소" inputMode="url" />
            <button className="btn" type="submit" disabled={!lt.trim() || !safeUrl(lu)}>
              추가
            </button>
          </form>
        </section>

        <section aria-labelledby="nb-n">
          <h2 id="nb-n">Notion 문서</h2>
          <ul className="link-rows">
            {notion.map((n) => (
              <li key={n.href}>
                <a href={n.href} target="_blank" rel="noreferrer">
                  <b>{n.title}</b>
                  <Icon name="external" size={14} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
