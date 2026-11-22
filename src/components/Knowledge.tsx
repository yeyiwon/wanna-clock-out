"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { TASKS, looksSensitive } from "@/lib/builder";
import { PROMPTS } from "@/lib/prompts";
import { CopyBlock } from "./CopyBlock";
import { CopyButton } from "./CopyButton";
import { petSay } from "./pet-bus";
import { parseJSON, useStoredRaw, writeStored } from "./useStored";

// 개인 지식: 모두 이 브라우저(localStorage)에만 저장. 회사 실제 자료는 저장하지 않는다.
export const FAV_KEY = "pfi_fav_prompts";
const PRESET_KEY = "pfi_builder_presets";
const METHOD_KEY = "pfi_methods";
const MEMO_KEY = "pfi_memos";

interface Preset {
  id: string;
  name: string;
  task: string;
  tool: string;
}
interface Method {
  id: string;
  title: string;
  conclusion: string;
  how: string;
  source: string;
  checkedOn: string;
}
interface Memo {
  id: string;
  text: string;
  at: string;
}

const today = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
const toNotion = (m: Method) => `## ${m.title}\n\n**결론:** ${m.conclusion}\n\n**재사용 방법:**\n${m.how}\n\n**출처·확인일:** ${m.source} (${m.checkedOn})`;

export function Knowledge() {
  const presets = parseJSON<Preset[]>(useStoredRaw(PRESET_KEY), []);
  const favRaw = useStoredRaw(FAV_KEY);
  const favs = useMemo(() => parseJSON<string[]>(favRaw, []), [favRaw]);
  const methods = parseJSON<Method[]>(useStoredRaw(METHOD_KEY), []);
  const memos = parseJSON<Memo[]>(useStoredRaw(MEMO_KEY), []);
  const [memo, setMemo] = useState("");
  const [m, setM] = useState({ title: "", conclusion: "", how: "", source: "" });
  const warnMemo = looksSensitive(memo);
  const warnMethod = looksSensitive(`${m.title} ${m.conclusion} ${m.how}`);

  return (
    <div className="know">
      <p className="b-privacy">이 화면의 내용은 이 기기 브라우저에만 저장돼요. 회사 실제 장부·거래처·금액·계좌는 적지 마세요.</p>

      <section className="know-sec" aria-labelledby="k1">
        <h2 id="k1">자주 쓰는 템플릿</h2>
        {presets.length === 0 ? (
          <p className="know-empty">
            프롬프트 제조기에서 ‘설정 저장’을 누르면 여기에 모여요. <Link href="/builder">제조기로 가기</Link>
          </p>
        ) : (
          <ul className="know-list">
            {presets.map((p) => (
              <li key={p.id}>
                <Link href={`/builder?preset=${p.id}`} className="know-link">
                  <b>{p.name}</b>
                  <span>
                    {TASKS.find((t) => t.id === p.task)?.name} · {p.tool === "claude" ? "Claude" : "ChatGPT"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="know-sec" aria-labelledby="k2">
        <h2 id="k2">즐겨찾는 Notion 문장</h2>
        {favs.length === 0 ? (
          <p className="know-empty">
            가이드의 프롬프트 모음에서 ☆를 누르면 여기에 모여요. <Link href="/prompts">프롬프트 모음</Link>
          </p>
        ) : (
          <div className="know-favs">
            {favs
              .map((id) => PROMPTS.find((p) => p.id === id))
              .filter(Boolean)
              .map((p) => (
                <article key={p!.id}>
                  <div className="know-fav-head">
                    <h3>{p!.title}</h3>
                    <button type="button" className="linklike" onClick={() => writeStored(FAV_KEY, JSON.stringify(favs.filter((x) => x !== p!.id)))}>
                      즐겨찾기 해제
                    </button>
                  </div>
                  <CopyBlock p={p!} compact />
                </article>
              ))}
          </div>
        )}
      </section>

      <section className="know-sec" aria-labelledby="k3">
        <h2 id="k3">검증된 업무 방법</h2>
        <form
          className="know-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!m.title.trim() || !m.conclusion.trim()) return;
            const item: Method = { id: crypto.randomUUID(), ...m, checkedOn: today() };
            if (writeStored(METHOD_KEY, JSON.stringify([item, ...methods].slice(0, 100)))) {
              setM({ title: "", conclusion: "", how: "", source: "" });
              petSay("happy", "검증된 방법으로 남겨 뒀어요!", 2200);
            }
          }}
        >
          <input className="input" placeholder="이름 (예: 월말 외화환산 환율 확인 순서)" value={m.title} maxLength={80} onChange={(e) => setM({ ...m, title: e.target.value })} aria-label="방법 이름" />
          <input className="input" placeholder="결론 한 줄" value={m.conclusion} maxLength={200} onChange={(e) => setM({ ...m, conclusion: e.target.value })} aria-label="결론" />
          <textarea className="input soft" rows={3} placeholder="재사용 방법 (순서·수식·검산 기준)" value={m.how} maxLength={2000} onChange={(e) => setM({ ...m, how: e.target.value })} aria-label="재사용 방법" />
          <div className="know-row">
            <input className="input" placeholder="출처 (공식 문서·직접 검증)" value={m.source} maxLength={200} onChange={(e) => setM({ ...m, source: e.target.value })} aria-label="출처" />
            <button className="btn primary" type="submit" disabled={!m.title.trim() || !m.conclusion.trim()}>
              저장
            </button>
          </div>
          {warnMethod && <p className="b-warn">{warnMethod}처럼 보이는 내용이 있어요. 실제 회사 정보라면 지워 주세요.</p>}
        </form>
        {methods.length > 0 && (
          <ul className="know-list">
            {methods.map((x) => (
              <li key={x.id} className="know-method">
                <details>
                  <summary>
                    <b>{x.title}</b>
                    <span>
                      {x.conclusion} · {x.checkedOn}
                    </span>
                  </summary>
                  <pre className="code">{toNotion(x)}</pre>
                  <div className="btn-row">
                    <CopyButton text={toNotion(x)} label="Notion 형식 복사" icon />
                    <button type="button" className="linklike" onClick={() => confirm(`‘${x.title}’을 지울까요?`) && writeStored(METHOD_KEY, JSON.stringify(methods.filter((y) => y.id !== x.id)))}>
                      삭제
                    </button>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="know-sec" aria-labelledby="k4">
        <h2 id="k4">메모</h2>
        <form
          className="know-memo"
          onSubmit={(e) => {
            e.preventDefault();
            if (!memo.trim()) return;
            if (writeStored(MEMO_KEY, JSON.stringify([{ id: crypto.randomUUID(), text: memo.trim().slice(0, 1000), at: today() }, ...memos].slice(0, 200)))) setMemo("");
          }}
        >
          <textarea className="input soft" rows={2} placeholder="떠오른 것 짧게 적기" value={memo} onChange={(e) => setMemo(e.target.value)} aria-label="메모" />
          <button className="btn" type="submit" disabled={!memo.trim()}>
            메모 추가
          </button>
        </form>
        {warnMemo && <p className="b-warn">{warnMemo}처럼 보이는 내용이 있어요.</p>}
        {memos.length > 0 && (
          <ul className="know-memos">
            {memos.map((x) => (
              <li key={x.id}>
                <p>{x.text}</p>
                <span className="dim small">{x.at}</span>
                <button type="button" className="icon-btn" aria-label="메모 삭제" onClick={() => writeStored(MEMO_KEY, JSON.stringify(memos.filter((y) => y.id !== x.id)))}>
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
                    <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
