"use client";

import { useEffect, useState } from "react";
import type { LiveQuote, LiveSnapshot } from "@/lib/live/realtime";

/** 실시간이 끊겼을 때 대신 보여줄 일별 확정치 */
export interface DailyFallback {
  id: LiveQuote["id"];
  name: string;
  price: number | null;
  change: number | null;
  pct: number | null;
  date: string | null; // YYYY-MM-DD
}

const fmt = (n: number) => n.toLocaleString("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const sign = (n: number) => (n > 0 ? "up" : n < 0 ? "down" : "flat");
const arrow = (n: number) => (n > 0 ? "▲" : n < 0 ? "▼" : "");

function when(q: LiveQuote) {
  if (q.open) return q.delayMin > 0 ? `${q.delayMin}분 지연` : "실시간";
  const m = q.tradedAt.match(/^\d{4}-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  return m ? `마감 ${Number(m[1])}/${Number(m[2])}` : "마감";
}

interface Row {
  id: LiveQuote["id"];
  name: string;
  price: number;
  change: number;
  pct: number;
  live: boolean;
  open: boolean;
  label: string;
  dir: "up" | "down" | null; // 직전 갱신 대비 방향 (깜빡임용)
}

function rows(snap: LiveSnapshot | null, fallback: DailyFallback[], prev: Record<string, number>): Row[] {
  return fallback.flatMap((f): Row[] => {
    const q = snap?.quotes.find((x) => x.id === f.id);
    if (q) {
      const before = prev[f.id];
      return [{ id: f.id, name: f.name, price: q.price, change: q.change, pct: q.pct, live: true, open: q.open, label: when(q), dir: before == null || before === q.price ? null : q.price > before ? "up" : "down" }];
    }
    if (f.price == null || f.change == null) return [];
    const d = f.date ? `${Number(f.date.slice(5, 7))}/${Number(f.date.slice(8))}` : "";
    return [{ id: f.id, name: f.name, price: f.price, change: f.change, pct: f.pct ?? 0, live: false, open: false, label: `일별 ${d}`, dir: null }];
  });
}

/** 지수 카드. 장중에는 10초, 아니면 60초마다 새로 받는다 (탭이 보일 때만) */
export function LiveMarket({
  initial,
  fallback,
  rowsFallback = [],
  children,
  variant = "cards",
}: {
  initial: LiveSnapshot | null;
  fallback: DailyFallback[];
  /** 카드 아래 한 줄씩: 정규장이 끝나도 움직이는 선물·환율 */
  rowsFallback?: DailyFallback[];
  /** 줄 목록 끝에 붙일 고정 행 (예: 국고채) */
  children?: React.ReactNode;
  variant?: "cards" | "mini";
}) {
  const [state, setState] = useState<{ snap: LiveSnapshot | null; prev: Record<string, number>; tick: number }>({ snap: initial, prev: {}, tick: 0 });
  const anyOpen = !!state.snap?.quotes.some((q) => q.open);

  useEffect(() => {
    let stop = false;
    const pull = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const r = await fetch("/api/live", { cache: "no-store" });
        if (!r.ok) return;
        const snap = (await r.json()) as LiveSnapshot;
        if (stop) return;
        setState((s) => ({ snap, prev: Object.fromEntries((s.snap?.quotes ?? []).map((q) => [q.id, q.price])), tick: s.tick + 1 }));
      } catch {
        /* 네트워크 오류: 직전 값 유지 */
      }
    };
    const t = setInterval(pull, anyOpen ? 10_000 : 60_000);
    const onVis = () => document.visibilityState === "visible" && pull();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [anyOpen]);

  const list = rows(state.snap, fallback, state.prev);
  const extra = rows(state.snap, rowsFallback, state.prev);
  const domesticClosed = list.some((r) => (r.id === "kospi" || r.id === "kosdaq") && r.live && !r.open);

  if (variant === "mini") {
    const k = list[0];
    if (!k) return <span className="sm-val">확인 불가</span>;
    return (
      <>
        <span className="sm-top">
          <span className="sm-name">
            {k.open && <i className="live-dot" aria-hidden />}
            {k.name}
          </span>
          <span className={`sm-d num ${sign(k.change)}`}>
            {arrow(k.change)}
            {fmt(Math.abs(k.change))}
          </span>
        </span>
        <span key={`${k.price}-${state.tick}`} className={`sm-val num${k.dir ? ` flash-${k.dir}` : ""}`}>
          {fmt(k.price)}
        </span>
        <span className="sm-when">{k.label}</span>
      </>
    );
  }

  return (
    <>
      <ul className="econ-cards live-cards" aria-live="off">
        {list.map((r) => (
          <li key={r.id}>
            <span className="ec-top">
              <span className="ec-name">{r.name}</span>
              <span className={`ec-when${r.open ? " is-open" : ""}`}>
                {r.open && <i className="live-dot" aria-hidden />}
                {r.label}
              </span>
            </span>
            <span key={`${r.price}-${state.tick}`} className={`ec-val num${r.dir ? ` flash-${r.dir}` : ""}`}>
              {fmt(r.price)}
            </span>
            <span className={`ec-d num ${sign(r.change)}`}>
              {arrow(r.change)}
              {fmt(Math.abs(r.change))} <small>({r.pct > 0 ? "+" : ""}
              {r.pct.toFixed(2)}%)</small>
            </span>
          </li>
        ))}
      </ul>
      {domesticClosed && <p className="ec-note">코스피·코스닥 지수는 정규장(09:00~15:30)에만 계산돼요. 장 마감 뒤 움직임은 아래 선물·환율에서 보세요.</p>}
      {(extra.length > 0 || children) && (
        <ul className="econ-extra live-rows">
          {extra.map((r) => (
            <li key={r.id}>
              <span className="ec-name">
                {r.name}
                <span className={`ec-when${r.open ? " is-open" : ""}`}>
                  {r.open && <i className="live-dot" aria-hidden />}
                  {r.label}
                </span>
              </span>
              <span key={`${r.price}-${state.tick}`} className={`num${r.dir ? ` flash-${r.dir}` : ""}`}>
                {fmt(r.price)}
              </span>
              <span className={`num ${sign(r.change)}`}>
                {arrow(r.change)}
                {fmt(Math.abs(r.change))} <small>({r.pct > 0 ? "+" : ""}
                {r.pct.toFixed(2)}%)</small>
              </span>
            </li>
          ))}
          {children}
        </ul>
      )}
      {state.snap?.error && [...list, ...extra].some((r) => !r.live) && <p className="ec-src">실시간 일부 수집 실패 — 해당 항목은 일별 확정치로 표시</p>}
    </>
  );
}
