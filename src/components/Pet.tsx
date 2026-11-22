"use client";

import { useEffect, useRef, useState } from "react";
import { Buddy } from "./Buddy";
import type { PetEvent, PetMood } from "./pet-bus";
import { parseJSON, useStoredRaw, writeStored } from "./useStored";

// 오른쪽 아래에 작게 머무는 드래곤 '모찌'. 콘텐츠를 가리지 않도록 말풍선은 짧게만 뜬다.
const HIDE_KEY = "pfi_pet_hidden";

export function Pet() {
  const [mood, setMood] = useState<PetMood>("idle");
  const [text, setText] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hidden = parseJSON<boolean>(useStoredRaw(HIDE_KEY), false);

  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<PetEvent>).detail;
      setMood(d.mood);
      setText(d.text ?? null);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        setMood("idle");
        setText(null);
      }, Math.min(d.ms ?? 2600, 3600));
    };
    window.addEventListener("pet", on);
    const greet = setTimeout(() => {
      const h = new Date(Date.now() + 9 * 3600 * 1000).getUTCHours();
      on(new CustomEvent("pet", { detail: { mood: "wave", text: h < 11 ? "좋은 아침이에요!" : h < 18 ? "오늘도 같이 해요." : "오늘 하루 수고했어요.", ms: 3000 } }));
    }, 700);
    return () => {
      window.removeEventListener("pet", on);
      clearTimeout(greet);
    };
  }, []);

  if (hidden) {
    return (
      <button type="button" className="pet-recall" onClick={() => writeStored(HIDE_KEY, "false")} aria-label="드래곤 다시 부르기">
        <Buddy size={30} />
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
      <div className="pet-avatar">
        <Buddy size={64} mood={mood} />
      </div>
      <button type="button" className="pet-hide" onClick={() => writeStored(HIDE_KEY, "true")} aria-label="드래곤 잠시 숨기기">
        숨기기
      </button>
    </div>
  );
}
