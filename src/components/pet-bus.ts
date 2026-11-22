// 드래곤 펫에게 말을 거는 통로. 어느 컴포넌트에서든 petSay() 로 반응을 일으킨다.
export type PetMood = "idle" | "happy" | "think" | "guide" | "worry" | "wave";

export interface PetEvent {
  mood: PetMood;
  text?: string;
  ms?: number;
}

export function petSay(mood: PetMood, text?: string, ms = 2600) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<PetEvent>("pet", { detail: { mood, text, ms } }));
}
