"use client";

import { useMemo, useState } from "react";
import { CopyButton } from "./CopyButton";
import { BLOCKED, parseJSON, useStoredRaw, writeStored } from "./useStored";

// Notion 매뉴얼의 원칙: 모든 대화가 아니라 '결론 / 재사용 방법 / 출처·확인일'만 남긴다.
// Notion API 연결 전에는 이 브라우저에 임시 보관하고, Notion에 붙여넣을 형식으로 복사한다.
const KEY = "pfi_methods";

interface Method {
  id: string;
  title: string;
  conclusion: string;
  how: string;
  source: string;
  checkedOn: string;
  createdAt: string;
}

function toNotion(m: Method) {
  return `## ${m.title}\n\n**결론:** ${m.conclusion}\n\n**재사용 방법:**\n${m.how}\n\n**출처·확인일:** ${m.source} (${m.checkedOn})`;
}

export function SavedMethods({ today }: { today: string }) {
  const raw = useStoredRaw(KEY);
  const items = useMemo(() => {
    const v = parseJSON<Method[]>(raw, []);
    return Array.isArray(v) ? v : [];
  }, [raw]);
  const loaded = raw !== undefined;
  const [writeFailed, setWriteFailed] = useState(false);
  const blocked = raw === BLOCKED || writeFailed;
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  const persist = (next: Method[]): boolean => {
    const ok = writeStored(KEY, JSON.stringify(next));
    setWriteFailed(!ok);
    return ok;
  };

  return (
    <div className="methods">
      <form
        className="method-form"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const m: Method = {
            id: crypto.randomUUID(),
            title: String(f.get("title")).trim(),
            conclusion: String(f.get("conclusion")).trim(),
            how: String(f.get("how")).trim(),
            source: String(f.get("source")).trim(),
            checkedOn: String(f.get("checkedOn")),
            createdAt: new Date().toISOString(),
          };
          if (persist([m, ...items])) {
            e.currentTarget.reset();
            setSaveMsg("이 브라우저에 저장했습니다. Notion에는 아직 저장되지 않았습니다 — 아래에서 복사해 붙여넣으세요.");
          } else setSaveMsg("저장하지 못했습니다 (브라우저 저장소 차단).");
          setTimeout(() => setSaveMsg(null), 6000);
        }}
      >
        <div className="field">
          <label htmlFor="mt">이름</label>
          <input id="mt" name="title" className="input" required maxLength={80} placeholder="예: 월말 외화환산 기준환율 확인 순서" />
        </div>
        <div className="field">
          <label htmlFor="mc">결론</label>
          <input id="mc" name="conclusion" className="input" required maxLength={200} />
        </div>
        <div className="field">
          <label htmlFor="mh">재사용 방법</label>
          <textarea id="mh" name="how" className="input" rows={4} required maxLength={2000} placeholder="순서·수식·검산 기준. 회사 실제 수치·거래처는 적지 마세요." />
        </div>
        <div className="method-row">
          <div className="field grow">
            <label htmlFor="ms">출처</label>
            <input id="ms" name="source" className="input" required maxLength={200} placeholder="공식 문서 또는 직접 검증" />
          </div>
          <div className="field">
            <label htmlFor="md">확인일</label>
            <input id="md" name="checkedOn" type="date" className="input" defaultValue={today} required />
          </div>
        </div>
        <div className="btn-row">
          <button className="btn solid" type="submit">
            검증된 방법 저장
          </button>
          <span className="meta" aria-live="polite">
            {saveMsg}
          </span>
        </div>
      </form>

      {blocked && <p className="note warn">브라우저 저장소를 쓸 수 없어 저장 기능이 동작하지 않습니다.</p>}
      {loaded && items.length === 0 && <p className="meta">아직 저장한 방법이 없습니다.</p>}
      <ul className="plib-list">
        {items.map((m) => (
          <li key={m.id}>
            <details>
              <summary>
                <span className="issue-title">{m.title}</span>
                <span className="meta">
                  {m.conclusion} · 확인 {m.checkedOn}
                </span>
              </summary>
              <div className="issue-detail">
                <pre className="code">{toNotion(m)}</pre>
                <div className="btn-row">
                  <CopyButton text={toNotion(m)} label="Notion 형식 복사" />
                  <button
                    type="button"
                    className="btn quiet"
                    onClick={() => {
                      if (confirm(`'${m.title}'을(를) 이 브라우저에서 삭제할까요? 되돌릴 수 없습니다.`)) persist(items.filter((x) => x.id !== m.id));
                    }}
                  >
                    삭제
                  </button>
                </div>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
