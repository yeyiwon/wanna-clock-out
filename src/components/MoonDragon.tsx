import { useId } from "react";
import type { PetMood } from "./pet-bus";

/**
 * 모찌 — 달빛 수정 아기 드래곤 (직접 그린 벡터 캐릭터).
 * 진주빛 흰 몸, 라벤더 수정 날개·갈기, 깊은 보라 보석 눈.
 * 움직임은 CSS(.moon[data-mood])가 맡는다: 숨쉬기·깜빡임·날개·꼬리·반짝임.
 */
export function MoonDragon({ mood = "idle", size = 160, label }: { mood?: PetMood; size?: number; label?: string }) {
  const u = useId().replace(/:/g, "");
  const id = (n: string) => `${n}-${u}`;
  return (
    <svg className="moon" data-mood={mood} width={size} height={size} viewBox="0 0 200 200" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        <radialGradient id={id("pearl")} cx="42%" cy="35%" r="70%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#f6f1ff" />
          <stop offset="1" stopColor="#ddd0ff" />
        </radialGradient>
        <radialGradient id={id("belly")} cx="50%" cy="40%" r="65%">
          <stop offset="0" stopColor="#fffaf6" />
          <stop offset="1" stopColor="#f3e9ff" />
        </radialGradient>
        <linearGradient id={id("crystal")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6efff" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="#cdb8ff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#9c7cf2" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id={id("wing")} x1="1" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#efe6ff" stopOpacity="0.9" />
          <stop offset="0.55" stopColor="#c9b2ff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#a98af5" stopOpacity="0.7" />
        </linearGradient>
        <radialGradient id={id("eye")} cx="50%" cy="62%" r="62%">
          <stop offset="0" stopColor="#d7c2ff" />
          <stop offset="0.35" stopColor="#8a5ff0" />
          <stop offset="0.75" stopColor="#3f1d8a" />
          <stop offset="1" stopColor="#1d0b45" />
        </radialGradient>
        <linearGradient id={id("gem")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3e8ff" />
          <stop offset="1" stopColor="#a777ff" />
        </linearGradient>
        <filter id={id("soft")} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
      </defs>

      {/* 바닥 그림자 */}
      <ellipse cx="102" cy="186" rx="52" ry="7" fill="#2a1d66" opacity="0.18" filter={`url(#${id("soft")})`} />

      <g className="m-all">
        {/* 꼬리 */}
        <g className="m-tail">
          <path d="M128 168c22 6 42 0 46-16 3-11-4-20-12-18" fill="none" stroke="#d9ccff" strokeWidth="17" strokeLinecap="round" />
          <path d="M128 168c22 6 42 0 46-16 3-11-4-20-12-18" fill="none" stroke={`url(#${id("pearl")})`} strokeWidth="14" strokeLinecap="round" />
          <path d="M160 133l14-12-2 16z" fill={`url(#${id("crystal")})`} stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
          <path d="M150 170q6-4 10 0M162 162q5-5 9-1" fill="none" stroke="#c4b0ff" strokeWidth="1.6" strokeLinecap="round" />
        </g>

        {/* 날개 (뒤) — 어깨 높이에서 펼쳐지도록 아래로 */}
        <g transform="translate(0 20)">
          <g className="m-wing m-wing-l">
            <path d="M76 120C56 104 34 98 16 70c14 4 22 2 30-4-1 10 5 17 14 20-4 7-2 14 4 18-3 6 2 11 12 16z" fill={`url(#${id("wing")})`} stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M74 116L22 72M70 106L46 70M68 96L60 66" stroke="#ffffff" strokeWidth="1.1" opacity="0.75" strokeLinecap="round" />
          </g>
          <g className="m-wing m-wing-r">
            <path d="M124 120c20-16 42-22 60-50-14 4-22 2-30-4 1 10-5 17-14 20 4 7 2 14-4 18 3 6-2 11-12 16z" fill={`url(#${id("wing")})`} stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M126 116l52-44M130 106l24-36M132 96l8-30" stroke="#ffffff" strokeWidth="1.1" opacity="0.75" strokeLinecap="round" />
          </g>
        </g>

        {/* 몸 */}
        <g className="m-body">
          <path d="M66 176c-10-18-8-44 6-60 16-17 44-17 58 1 13 16 13 42 4 59-12 6-56 6-68 0z" fill={`url(#${id("pearl")})`} stroke="#d4c4ff" strokeWidth="1.4" />
          <ellipse cx="100" cy="150" rx="21" ry="24" fill={`url(#${id("belly")})`} />
          <path d="M88 138q12 5 24 0M86 150q14 6 28 0M88 162q12 5 24 0" fill="none" stroke="#eadcff" strokeWidth="1.4" strokeLinecap="round" />
          {/* 엉덩이 비늘 */}
          <path d="M128 150q5-5 10 0q5-5 10 0M126 160q5-5 10 0q5-5 10 0M130 170q5-5 10 0" fill="none" stroke="#c9b6ff" strokeWidth="1.5" strokeLinecap="round" opacity="0.9" />
          {/* 앞발 */}
          <g className="m-paws">
            <ellipse cx="84" cy="176" rx="12" ry="8" fill={`url(#${id("pearl")})`} stroke="#d4c4ff" strokeWidth="1.2" />
            <ellipse cx="117" cy="176" rx="12" ry="8" fill={`url(#${id("pearl")})`} stroke="#d4c4ff" strokeWidth="1.2" />
            <path d="M77 181l1 3M84 182v3M91 181l-1 3M110 181l1 3M117 182v3M124 181l-1 3" stroke="#a98af5" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        </g>

        {/* 머리 */}
        <g className="m-head">
          {/* 수정 갈기 (뒤) */}
          <g className="m-mane">
            <path d="M52 72L30 56l26 4z" fill={`url(#${id("crystal")})`} stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
            <path d="M54 56L40 32l24 14z" fill={`url(#${id("crystal")})`} stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
            <path d="M146 56l14-24-24 14z" fill={`url(#${id("crystal")})`} stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
            <path d="M148 72l22-16-26 4z" fill={`url(#${id("crystal")})`} stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
            <path d="M50 88L30 84l20-8z" fill={`url(#${id("crystal")})`} stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
            <path d="M150 88l20-4-20-8z" fill={`url(#${id("crystal")})`} stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
          </g>
          {/* 뿔 */}
          <path className="m-horn" d="M74 38C70 24 74 12 84 6c-2 10 0 20 6 28z" fill={`url(#${id("crystal")})`} stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
          <path className="m-horn" d="M126 38c4-14 0-26-10-32 2 10 0 20-6 28z" fill={`url(#${id("crystal")})`} stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
          {/* 얼굴 */}
          <ellipse cx="100" cy="78" rx="54" ry="47" fill={`url(#${id("pearl")})`} stroke="#d4c4ff" strokeWidth="1.4" />
          {/* 귀 지느러미 */}
          <path d="M48 70c-10-4-16-12-16-20 9 3 15 3 22 8z" fill={`url(#${id("crystal")})`} stroke="#fff" strokeWidth="1" />
          <path d="M152 70c10-4 16-12 16-20-9 3-15 3-22 8z" fill={`url(#${id("crystal")})`} stroke="#fff" strokeWidth="1" />
          {/* 이마 보석 */}
          <path d="M100 38l7 8-7 9-7-9z" fill={`url(#${id("gem")})`} stroke="#e9d9a6" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M97 44l3-3" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
          {/* 볼 */}
          <ellipse cx="64" cy="96" rx="10" ry="6" fill="#ffb3c8" opacity="0.55" />
          <ellipse cx="136" cy="96" rx="10" ry="6" fill="#ffb3c8" opacity="0.55" />
          {/* 눈 */}
          <g className="m-eyes">
            {[
              [78, 80],
              [122, 80],
            ].map(([cx, cy], i) => (
              <g key={i} className="m-eye" style={{ transformOrigin: `${cx}px ${cy}px` }}>
                <ellipse cx={cx} cy={cy + 2} rx="9.5" ry="11.5" fill={`url(#${id("eye")})`} />
                <circle cx={cx - 3} cy={cy - 3} r="3.6" fill="#fff" />
                <circle cx={cx + 3.5} cy={cy + 6} r="1.6" fill="#fff" opacity="0.85" />
              </g>
            ))}
          </g>
          <g className="m-happy-eyes">
            <path d="M68 84q8-9 16 0" fill="none" stroke="#3a1d78" strokeWidth="3" strokeLinecap="round" />
            <path d="M116 84q8-9 16 0" fill="none" stroke="#3a1d78" strokeWidth="3" strokeLinecap="round" />
          </g>
          {/* 코·입 */}
          <circle cx="95" cy="100" r="1.4" fill="#b59ad8" />
          <circle cx="105" cy="100" r="1.4" fill="#b59ad8" />
          <path className="mo mo-idle" d="M92 106q8 6 16 0" fill="none" stroke="#6b4aa8" strokeWidth="2" strokeLinecap="round" />
          <path className="mo mo-open" d="M90 105q10 14 20 0z" fill="#ff8fa8" stroke="#6b4aa8" strokeWidth="1.8" strokeLinejoin="round" />
          <path className="mo mo-o" d="M100 104m-3 0a3 3.4 0 1 0 6 0a3 3.4 0 1 0-6 0" fill="#6b4aa8" />
          <path className="mo mo-worry" d="M91 108q4.5-4 9 0t9 0" fill="none" stroke="#6b4aa8" strokeWidth="2" strokeLinecap="round" />
        </g>

        {/* 반짝임 */}
        <g className="m-sparks" fill="#ffffff">
          <path d="M30 120l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
          <path d="M176 100l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" />
          <path d="M160 30l1.4 3.4 3.4 1.4-3.4 1.4-1.4 3.4-1.4-3.4-3.4-1.4 3.4-1.4z" />
          <circle cx="44" cy="30" r="1.8" />
          <circle cx="182" cy="150" r="1.6" />
        </g>
        <path className="m-sweat" d="M150 52c3 5 5 8 5 10a5 5 0 0 1-10 0c0-2 2-5 5-10z" fill="#cfe6ff" stroke="#8fb2ff" strokeWidth="1" />
        <g className="m-dots" fill="#b9a2ff">
          <circle cx="158" cy="40" r="3" />
          <circle cx="168" cy="30" r="3" />
          <circle cx="178" cy="20" r="3" />
        </g>
      </g>
    </svg>
  );
}
