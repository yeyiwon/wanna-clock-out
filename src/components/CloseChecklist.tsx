"use client";

import { useMemo, useState } from "react";
import { CLOSE_CHECKLIST } from "@/lib/templates";
import { BLOCKED, parseJSON, useStoredRaw, writeStored } from "./useStored";

// 체크 상태는 이 브라우저에만 저장한다 (업무 내용·금액은 저장하지 않음, 완료 여부만)
const key = (month: string) => `pfi_close_${month}`;

export function CloseChecklist({ defaultMonth }: { defaultMonth: string }) {
  const [month, setMonth] = useState(defaultMonth);
  const [writeFailed, setWriteFailed] = useState(false);
  const raw = useStoredRaw(key(month));
  const done = useMemo(() => parseJSON<Record<string, boolean>>(raw, {}), [raw]);

  const toggle = (id: string) => {
    setWriteFailed(!writeStored(key(month), JSON.stringify({ ...done, [id]: !done[id] })));
  };

  const count = CLOSE_CHECKLIST.filter((c) => done[c.id]).length;
  return (
    <div className="checklist">
      <div className="checklist-head">
        <label className="meta" htmlFor="cl-month">
          결산월
        </label>
        <input id="cl-month" type="month" className="input" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        <span className="num">
          {count}/{CLOSE_CHECKLIST.length}
        </span>
      </div>
      {(raw === BLOCKED || writeFailed) && <p className="note warn">이 브라우저가 저장을 막고 있어 체크 상태를 저장할 수 없습니다.</p>}
      <ul>
        {CLOSE_CHECKLIST.map((c) => (
          <li key={c.id}>
            <label>
              <input type="checkbox" checked={!!done[c.id]} disabled={raw === undefined} onChange={() => toggle(c.id)} />
              <span className={done[c.id] ? "done" : undefined}>{c.text}</span>
            </label>
            {c.hint && <span className="meta">{c.hint}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
