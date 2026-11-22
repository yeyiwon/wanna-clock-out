"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { HABITS } from "@/lib/guide";
import { Dragon } from "./Dragon";
import type { PetEvent, PetMood } from "./pet-bus";
import { parseJSON, useStoredRaw, writeStored } from "./useStored";

const GREETING: Record<string, string> = {
  "/": "안녕하세요! 무엇이든 검색해 보세요.",
  "/setup": "처음 한 번만 설정하면 돼요. 위에서부터 차례로!",
  "/prompts": "업무 이름으로 찾아보세요. 복사 한 번이면 끝!",
  "/automation": "알림은 하나만 먼저 걸어 보는 게 좋아요.",
  "/tools": "실제 회사 파일 말고 가상 데이터로 연습해요.",
  "/briefing": "공식 통계만 보여줘요. 없는 값은 비워 둬요.",
};

const HIDE_KEY = "pfi_pet_hidden";

export function Pet() {
  const path = usePathname();
  const [mood, setMood] = useState<PetMood>("wave");
  const [text, setText] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tip = useRef(0);
  const hidden = parseJSON<boolean>(useStoredRaw(HIDE_KEY), false);

  const show = (m: PetMood, t: string | null, ms = 2600) => {
    setMood(m);
    setText(t);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setMood("idle");
      setText(null);
    }, ms);
  };

  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<PetEvent>).detail;
      show(d.mood, d.text ?? null, d.ms);
    };
    window.addEventListener("pet", on);
    return () => window.removeEventListener("pet", on);
  }, []);

  // 화면이 바뀌면 짧게 인사 (외부 이벤트에 맞춘 상태 갱신이므로 타이머로 넘긴다)
  useEffect(() => {
    const key = "/" + (path.split("/")[1] ?? "");
    const t = setTimeout(() => show("wave", GREETING[key] ?? null, 3200), 250);
    return () => clearTimeout(t);
  }, [path]);

  if (hidden) {
    return (
      <button type="button" className="pet-recall" onClick={() => writeStored(HIDE_KEY, "false")} aria-label="드래곤 다시 부르기">
        <Dragon mood="idle" size={34} />
      </button>
    );
  }

  return (
    <div className="pet" data-mood={mood}>
      {text && (
        <p className="pet-bubble" role="status">
          {text}
        </p>
      )}
      <button
        type="button"
        className="pet-btn"
        aria-label="드래곤에게 사용 팁 듣기"
        onClick={() => {
          show("happy", HABITS[tip.current % HABITS.length], 4200);
          tip.current++;
        }}
      >
        <Dragon mood={mood} size={92} />
      </button>
      <button type="button" className="pet-hide" onClick={() => writeStored(HIDE_KEY, "true")} aria-label="드래곤 잠시 숨기기">
        숨기기
      </button>
    </div>
  );
}
