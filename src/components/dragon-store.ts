"use client";

// 드래곤 육성 상태. 이 브라우저(localStorage)에만 저장하고 서버로 보내지 않는다.
// 시간이 지나도 배고픔·체력이 깎이는 패널티는 없다. 웹을 쓸수록 간식과 경험치가 쌓일 뿐이다.
import { useMemo } from "react";
import { BLOCKED, parseJSON, useStoredRaw, writeStored } from "./useStored";

export const DRAGON_KEY = "pfi_dragon";

export interface DragonState {
  v: 1;
  name: string;
  xp: number;
  treats: number;
  pets: number;
  meals: number;
  prompts: number; // 제조기로 만든 프롬프트 수
  copies: number;
  bornAt: string;
  lastVisit: string; // YYYY-MM-DD (하루 첫 방문 간식용)
}

export const STAGES = [
  { min: 0, name: "아기", scale: 0.78 },
  { min: 40, name: "꼬마", scale: 0.9 },
  { min: 120, name: "어린 용", scale: 1.02 },
  { min: 300, name: "어른 용", scale: 1.14 },
] as const;

export function stageOf(xp: number) {
  let i = 0;
  for (let k = 0; k < STAGES.length; k++) if (xp >= STAGES[k].min) i = k;
  const next = STAGES[i + 1];
  return { index: i, ...STAGES[i], next: next?.min ?? null, progress: next ? (xp - STAGES[i].min) / (next.min - STAGES[i].min) : 1 };
}

function fresh(): DragonState {
  const now = new Date().toISOString();
  return { v: 1, name: "모찌", xp: 0, treats: 3, pets: 0, meals: 0, prompts: 0, copies: 0, bornAt: now, lastVisit: "" };
}

function read(): DragonState {
  try {
    const raw = localStorage.getItem(DRAGON_KEY);
    const s = raw ? (JSON.parse(raw) as Partial<DragonState>) : null;
    return s && s.v === 1 ? { ...fresh(), ...s } : fresh();
  } catch {
    return fresh();
  }
}

function save(s: DragonState) {
  return writeStored(DRAGON_KEY, JSON.stringify(s));
}

export type Earn = "copy" | "build" | "save";

/** 웹을 쓰면 간식·경험치가 생긴다. 반환값: 단계가 올랐는지 */
export function earn(kind: Earn): boolean {
  if (typeof window === "undefined") return false;
  const s = read();
  const before = stageOf(s.xp).index;
  if (kind === "copy") {
    s.copies++;
    s.xp += 2;
    s.treats += 1;
  } else if (kind === "build") {
    s.prompts++;
    s.xp += 3;
    s.treats += 1;
  } else {
    s.xp += 5;
  }
  save(s);
  return stageOf(s.xp).index > before;
}

export function pet(): boolean {
  const s = read();
  const before = stageOf(s.xp).index;
  s.pets++;
  s.xp += 1;
  save(s);
  return stageOf(s.xp).index > before;
}

export function feed(): "fed" | "empty" | "grew" {
  const s = read();
  if (s.treats <= 0) return "empty";
  const before = stageOf(s.xp).index;
  s.treats--;
  s.meals++;
  s.xp += 4;
  save(s);
  return stageOf(s.xp).index > before ? "grew" : "fed";
}

export function rename(name: string) {
  const s = read();
  s.name = name.trim().slice(0, 12) || s.name;
  save(s);
}

/** 하루 첫 방문이면 간식 2개 (빠진 날에 대한 불이익은 없음) */
export function dailyVisit(today: string): boolean {
  const s = read();
  if (s.lastVisit === today) return false;
  s.lastVisit = today;
  s.treats += 2;
  save(s);
  return true;
}

export function resetDragon() {
  save(fresh());
}

export function useDragon() {
  const raw = useStoredRaw(DRAGON_KEY);
  const state = useMemo(() => (raw === undefined ? null : raw === BLOCKED || !raw ? fresh() : { ...fresh(), ...parseJSON<Partial<DragonState>>(raw, {}) }), [raw]);
  return { state, blocked: raw === BLOCKED, loaded: raw !== undefined };
}
