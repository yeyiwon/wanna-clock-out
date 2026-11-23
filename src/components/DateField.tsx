"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DayPicker } from "@daypicker/react";
import { ko } from "@daypicker/react/locale";
import "@daypicker/react/style.css";

// 마감일 고르기. 값은 한국시간 'YYYY-MM-DD', 빈 문자열이면 '오늘(마감 없음)'.
// 패널은 body로 띄운다 — 글래스 패널의 backdrop-filter 안에서는 fixed 위치가 틀어지기 때문.

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

function toDate(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function toKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function addDays(key: string, n: number): string {
  const d = toDate(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}
function short(key: string) {
  const d = toDate(key);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEK[d.getDay()]})`;
}

function quickPicks(today: string) {
  const dow = toDate(today).getDay();
  const toFri = (5 - dow + 7) % 7 || 7; // 오늘이 금요일이면 다음 주 금요일
  const toMon = (1 - dow + 7) % 7 || 7;
  const fri = addDays(today, toFri);
  const mon = addDays(today, toMon);
  const picks = [
    { label: "오늘", value: "" },
    { label: "내일", value: addDays(today, 1) },
    { label: dow >= 1 && dow <= 4 ? "이번 주 금" : "다음 주 금", value: fri },
    { label: "다음 주 월", value: mon },
  ];
  // 내일이 금/월과 겹치면 하나만 남긴다
  return picks.filter((p, i) => picks.findIndex((q) => q.value === p.value) === i);
}

interface Props {
  value: string;
  onChange: (v: string) => void;
  today: string;
  label?: string;
  compact?: boolean;
}

export function DateField({ value, onChange, today, label = "마감일", compact }: Props) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; up: boolean } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const id = useId();
  const shown = value && value !== today ? value : "";

  const place = useCallback(() => {
    const r = trigger.current?.getBoundingClientRect();
    if (!r) return;
    const w = 324;
    const h = pop.current?.offsetHeight ?? 420;
    const up = r.bottom + 8 + h > window.innerHeight && r.top - 8 - h > 0;
    const left = Math.max(12, Math.min(r.left, window.innerWidth - w - 12));
    setPos({ top: up ? r.top - 8 - h : r.bottom + 8, left, up });
  }, []);

  const close = useCallback((refocus = true) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (pop.current?.contains(t) || trigger.current?.contains(t)) return;
      close(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, close, place]);

  const pick = (v: string) => {
    onChange(v);
    close();
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={`date-trigger${shown ? " has-value" : ""}${compact ? " compact" : ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={`${label}: ${shown ? short(shown) : "오늘"} — 바꾸기`}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden>
          <rect x="2.2" y="3.2" width="11.6" height="10.6" rx="2.6" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M2.4 6.6h11.2M5.4 1.8v2.6M10.6 1.8v2.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <span>{shown ? short(shown) : "오늘까지"}</span>
      </button>

      {open &&
        createPortal(
          <>
            <div className="date-scrim" aria-hidden onClick={() => close(false)} />
            <div
              ref={pop}
              id={id}
              role="dialog"
              aria-label={`${label} 고르기`}
              className={`date-pop${pos?.up ? " up" : ""}`}
              style={pos ? { top: pos.top, left: pos.left } : { visibility: "hidden" }}
            >
              <div className="date-pop-head">
                <b>{label}</b>
                <span>{shown ? short(shown) : "오늘까지"}</span>
              </div>
              <div className="date-quick" role="group" aria-label="빠른 선택">
                {quickPicks(today).map((p) => {
                  const on = (p.value || "") === shown;
                  return (
                    <button key={p.label} type="button" className="chip-btn" aria-pressed={on} onClick={() => pick(p.value)}>
                      {p.label}
                      {p.value && <span className="date-quick-d">{Number(p.value.slice(5, 7))}/{Number(p.value.slice(8))}</span>}
                    </button>
                  );
                })}
              </div>
              <DayPicker
                mode="single"
                locale={ko}
                autoFocus
                showOutsideDays
                fixedWeeks
                navLayout="after"
                today={toDate(today)}
                defaultMonth={toDate(shown || today)}
                startMonth={toDate(today)}
                selected={shown ? toDate(shown) : toDate(today)}
                disabled={{ before: toDate(today) }}
                modifiers={{ weekend: { dayOfWeek: [0, 6] } }}
                modifiersClassNames={{ weekend: "is-weekend" }}
                onSelect={(d) => d && pick(toKey(d) === today ? "" : toKey(d))}
              />
            </div>
          </>,
          document.body,
        )}
    </>
  );
}
