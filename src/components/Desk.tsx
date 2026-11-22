"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fmtKST } from "@/lib/calendar";
import type { DeskItem } from "@/lib/desk";
import { CopyButton } from "./CopyButton";
import { Handoff } from "./Handoff";
import { Icon } from "./Icon";
import { Sparkline } from "./Sparkline";
import { Tick } from "./Tick";
import { parseJSON, useStoredRaw, writeStored } from "./useStored";

const IMP = ["", "보통", "중요", "매우 중요"];
const sign = (s: -1 | 0 | 1) => (s > 0 ? "up" : s < 0 ? "down" : "flat");

interface SavedMethod {
  id: string;
  title: string;
  conclusion: string;
  how: string;
  checkedOn: string;
}

export function Desk({ items, view, footnote }: { items: DeskItem[]; view: string; footnote: React.ReactNode }) {
  const [sel, setSel] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const panel = useRef<HTMLDivElement>(null);
  const item = items[sel];

  const choose = useCallback(
    (i: number, focus = false) => {
      const n = Math.max(0, Math.min(items.length - 1, i));
      setSel(n);
      if (focus) tabs.current[n]?.focus();
    },
    [items.length],
  );

  // j/k 또는 ↑/↓ 로 큐 이동 (입력창에 있을 때는 무시)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "j") choose(sel + 1, true);
      else if (e.key === "k") choose(sel - 1, true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sel, choose]);

  if (!item) {
    return (
      <div className="desk-empty">
        <p>설정한 중요도 기준을 넘는 새 변화가 없습니다.</p>
        {footnote}
      </div>
    );
  }

  return (
    <div className="desk">
      <div className="queue">
        <div className="queue-head">
          <h2>변화 큐</h2>
          <span className="hint">
            <kbd>J</kbd>
            <kbd>K</kbd> 이동
          </span>
        </div>
        <div role="tablist" aria-orientation="vertical" aria-label="중요도순 변화">
          {items.map((it, i) => (
            <button
              key={it.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              role="tab"
              id={`tab-${it.id}`}
              aria-selected={i === sel}
              aria-controls="desk-panel"
              tabIndex={i === sel ? 0 : -1}
              className="q-row"
              onClick={() => {
                choose(i);
                if (window.matchMedia("(max-width: 999px)").matches) {
                  requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  choose(i + 1, true);
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  choose(i - 1, true);
                }
              }}
            >
              <span className="q-rank num">{String(it.rank).padStart(2, "0")}</span>
              <span className="q-main">
                <span className="q-title">{it.title}</span>
                <span className="q-meta">
                  <span>{it.field}</span>
                  {it.stateLabel && <span className={it.isNew ? "chip new" : "chip"}>{it.stateLabel}</span>}
                  <span className="dim">{IMP[it.importance]}</span>
                </span>
              </span>
              {it.figure ? (
                <span className={`q-fig num ${sign(it.figure.sign)}`}>
                  {it.figure.delta}
                  {it.figure.sub && <span className="q-sub">{it.figure.sub}</span>}
                </span>
              ) : (
                <Icon name="chevron" className="q-chev" />
              )}
            </button>
          ))}
        </div>
        <div className="queue-foot">{footnote}</div>
      </div>

      <div className="panel" id="desk-panel" role="tabpanel" aria-labelledby={`tab-${item.id}`} ref={panel} tabIndex={-1}>
        <Panel key={item.id} item={item} view={view} />
      </div>
    </div>
  );
}

function Panel({ item, view }: { item: DeskItem; view: string }) {
  const raw = useStoredRaw("pfi_methods");
  const methods = useMemo(() => {
    const list = parseJSON<SavedMethod[]>(raw, []);
    if (!Array.isArray(list)) return [];
    return list.filter((m) => item.keywords.some((k) => `${m.title} ${m.conclusion} ${m.how}`.includes(k)));
  }, [raw, item.keywords]);

  const doneKey = `pfi_next_${view}_${item.id}`;
  const doneRaw = useStoredRaw(doneKey);
  const done = useMemo(() => parseJSON<boolean[]>(doneRaw, []), [doneRaw]);

  return (
    <article className="panel-body">
      <header className="p-head">
        <p className="p-tags">
          <span>{item.field}</span>
          {item.stateLabel && <span className={item.isNew ? "chip new" : "chip"}>{item.stateLabel}</span>}
          <span className="dim">{IMP[item.importance]}</span>
        </p>
        <h3 className="p-title">{item.title}</h3>
        {item.figure && (
          <p className="p-figure">
            <span className="p-value num">
              {item.figure.value}
              <span className="unit">{item.figure.unit}</span>
            </span>
            <span className={`p-delta num ${sign(item.figure.sign)}`}>
              {item.figure.delta}
              {item.figure.sub && <span className="p-sub"> {item.figure.sub}</span>}
            </span>
            <span className="dim">전일 대비</span>
          </p>
        )}
        {!item.figure && <p className="p-summary">{item.summary}</p>}
        <p className="p-source">
          <span>{item.source}</span>
          <span className="num">{item.stamp}</span>
          <Tick status={item.status} label={item.statusLabel} />
          {item.freshness && <span>{item.freshness}</span>}
          {item.fetchedAt && <span className="num">수집 {fmtKST(item.fetchedAt)}</span>}
        </p>
      </header>

      <section className="p-sec" aria-labelledby={`s1-${item.id}`}>
        <h4 id={`s1-${item.id}`}>무엇이 달라졌나</h4>
        {item.diffs.length > 0 ? (
          <div className="p-change">
            <table className="ledger compact">
              <thead>
                <tr>
                  <th>비교</th>
                  <th className="r">전기</th>
                  <th className="r">당기</th>
                  <th className="r">차이</th>
                </tr>
              </thead>
              <tbody>
                {item.diffs.map((d) => (
                  <tr key={d.period}>
                    <td>
                      {d.period} <span className="dim num">{d.priorDate}</span>
                    </td>
                    <td className="r num">{d.prior}</td>
                    <td className="r num">{d.current}</td>
                    <td className={`r num ${sign(d.sign)}`}>
                      {d.delta}
                      {d.sub && <span className="cell-sub">{d.sub}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <figure className="p-spark">
              <Sparkline values={item.spark} width={220} height={56} label={`${item.title} 최근 30영업일 추세`} />
              <figcaption className="dim">최근 30영업일</figcaption>
            </figure>
          </div>
        ) : (
          <ol className="timeline">
            {item.timeline.map((t) => (
              <li key={t.date + t.note}>
                <span className="num dim">{t.date}</span>
                <span>{t.note}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="p-sec" aria-labelledby={`s2-${item.id}`}>
        <h4 id={`s2-${item.id}`}>왜 중요한가</h4>
        <p className="p-why">{item.why}</p>
      </section>

      <section className="p-sec" aria-labelledby={`s3-${item.id}`}>
        <h4 id={`s3-${item.id}`}>
          관련 기록 <span className="h-note">Notion 사본 11/22 기준 · 실시간 검색 아님</span>
        </h4>
        <ul className="related">
          {item.related.map((r) => (
            <li key={r.title}>
              <span className="rel-main">
                <span className="rel-title">{r.title}</span>
                <span className="dim">{r.where}</span>
              </span>
              <span className="rel-act">
                {r.href ? (
                  <Link className="btn ghost" href={r.href}>
                    열기 <Icon name="arrow" size={14} />
                  </Link>
                ) : (
                  <a className="btn ghost" href={r.url} target="_blank" rel="noreferrer">
                    Notion <Icon name="external" size={14} />
                  </a>
                )}
                {r.prompt && <Handoff tool={r.prompt.tool} text={r.prompt.text} id={r.prompt.id} compact />}
              </span>
            </li>
          ))}
          {methods.map((m) => (
            <li key={m.id}>
              <span className="rel-main">
                <span className="rel-title">{m.title}</span>
                <span className="dim">
                  내가 저장한 방법 · 확인 {m.checkedOn} · {m.conclusion}
                </span>
              </span>
              <span className="rel-act">
                <Link className="btn ghost" href="/library#methods">
                  보기 <Icon name="arrow" size={14} />
                </Link>
              </span>
            </li>
          ))}
        </ul>
        {raw !== undefined && methods.length === 0 && (
          <p className="dim small">
            저장한 방법 중 관련 기록이 없습니다. 확인을 마치면 <Link href="/library#methods">라이브러리</Link>에 결론을 남겨 두세요.
          </p>
        )}
      </section>

      <section className="p-sec" aria-labelledby={`s4-${item.id}`}>
        <h4 id={`s4-${item.id}`}>다음 확인</h4>
        {item.next.length === 0 ? (
          <p className="dim">추가로 확인할 일이 없습니다.</p>
        ) : (
          <ul className="next">
            {item.next.map((n, i) => (
              <li key={n}>
                <label>
                  <input
                    type="checkbox"
                    checked={!!done[i]}
                    disabled={doneRaw === undefined}
                    onChange={() => {
                      const nx = [...done];
                      nx[i] = !nx[i];
                      writeStored(doneKey, JSON.stringify(nx));
                    }}
                  />
                  <span>{n}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="p-actions">
        <CopyButton text={item.record} label="Notion 기록 형식 복사" className="btn primary" icon />
        <Handoff tool={item.ask.tool} text={item.ask.text} id={`desk:ask:${item.id}`} />
      </footer>
    </article>
  );
}
