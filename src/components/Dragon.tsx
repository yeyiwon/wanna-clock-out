import type { PetMood } from "./pet-bus";

/**
 * 아기 드래곤. 민트 몸·살구 배, 둥근 실루엣.
 * 기분(mood)에 따라 입·눈·소품이 바뀌고, 움직임은 CSS(.dragon[data-mood])가 맡는다.
 */
export function Dragon({ mood = "idle", size = 96, title }: { mood?: PetMood; size?: number; title?: string }) {
  return (
    <svg
      className="dragon"
      data-mood={mood}
      width={size}
      height={size}
      viewBox="0 0 140 140"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      <g className="d-all">
        {/* 꼬리 */}
        <g className="d-tail">
          <path d="M96 108c18 2 28-6 30-18" fill="none" stroke="var(--d-line)" strokeWidth="11" strokeLinecap="round" />
          <path d="M96 108c18 2 28-6 30-18" fill="none" stroke="var(--d-body)" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M121 86l11-6-3 12z" fill="var(--d-belly)" stroke="var(--d-line)" strokeWidth="2.2" strokeLinejoin="round" />
        </g>
        {/* 날개 */}
        <g className="d-wing d-wing-l">
          <path d="M44 84C30 80 22 66 26 56c7 6 13 6 18 4-1 8 2 16 8 21z" fill="var(--d-wing)" stroke="var(--d-line)" strokeWidth="2.4" strokeLinejoin="round" />
        </g>
        <g className="d-wing d-wing-r">
          <path d="M96 84c14-4 22-18 18-28-7 6-13 6-18 4 1 8-2 16-8 21z" fill="var(--d-wing)" stroke="var(--d-line)" strokeWidth="2.4" strokeLinejoin="round" />
        </g>
        {/* 몸 */}
        <ellipse cx="70" cy="100" rx="31" ry="27" fill="var(--d-body)" stroke="var(--d-line)" strokeWidth="2.6" />
        <ellipse cx="70" cy="105" rx="18.5" ry="17" fill="var(--d-belly)" />
        <path d="M60 99h20M58 106h24M61 113h18" stroke="var(--d-belly-line)" strokeWidth="1.6" strokeLinecap="round" />
        {/* 팔·발 */}
        <ellipse className="d-arm d-arm-l" cx="44" cy="100" rx="6" ry="8.5" fill="var(--d-body)" stroke="var(--d-line)" strokeWidth="2.2" />
        <ellipse className="d-arm d-arm-r" cx="96" cy="100" rx="6" ry="8.5" fill="var(--d-body)" stroke="var(--d-line)" strokeWidth="2.2" />
        <ellipse cx="57" cy="126" rx="10" ry="5.5" fill="var(--d-body)" stroke="var(--d-line)" strokeWidth="2.2" />
        <ellipse cx="83" cy="126" rx="10" ry="5.5" fill="var(--d-body)" stroke="var(--d-line)" strokeWidth="2.2" />
        {/* 머리 */}
        <g className="d-head">
          <path d="M50 34l-3-15 13 9z" fill="var(--d-horn)" stroke="var(--d-line)" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M90 34l3-15-13 9z" fill="var(--d-horn)" stroke="var(--d-line)" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M66 26l4-8 4 8z" fill="var(--d-wing)" stroke="var(--d-line)" strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="70" cy="56" rx="35" ry="29" fill="var(--d-body)" stroke="var(--d-line)" strokeWidth="2.6" />
          <ellipse cx="46" cy="66" rx="6" ry="3.8" fill="var(--d-cheek)" />
          <ellipse cx="94" cy="66" rx="6" ry="3.8" fill="var(--d-cheek)" />
          <g className="d-eyes">
            <g className="d-eye">
              <ellipse cx="56" cy="55" rx="5.6" ry="7" fill="var(--d-eye)" />
              <circle cx="58" cy="52" r="2" fill="#fff" />
            </g>
            <g className="d-eye">
              <ellipse cx="84" cy="55" rx="5.6" ry="7" fill="var(--d-eye)" />
              <circle cx="86" cy="52" r="2" fill="#fff" />
            </g>
          </g>
          <circle cx="66" cy="64" r="1" fill="var(--d-line)" />
          <circle cx="74" cy="64" r="1" fill="var(--d-line)" />
          {/* 입: 기분별 */}
          <path className="m m-idle" d="M64 69q6 5 12 0" fill="none" stroke="var(--d-line)" strokeWidth="2.2" strokeLinecap="round" />
          <path className="m m-happy" d="M62 68q8 10 16 0z" fill="var(--d-mouth)" stroke="var(--d-line)" strokeWidth="2.2" strokeLinejoin="round" />
          <ellipse className="m m-think" cx="72" cy="70" rx="2.6" ry="2.2" fill="var(--d-line)" />
          <path className="m m-worry" d="M63 71q3.5-3 7 0t7 0" fill="none" stroke="var(--d-line)" strokeWidth="2.2" strokeLinecap="round" />
        </g>
        {/* 소품 */}
        <g className="d-fx d-sparkle">
          <path d="M22 34l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z" fill="var(--d-horn)" stroke="var(--d-line)" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M118 22l1.8 4.2 4.2 1.8-4.2 1.8-1.8 4.2-1.8-4.2-4.2-1.8 4.2-1.8z" fill="var(--d-cheek)" stroke="var(--d-line)" strokeWidth="1.4" strokeLinejoin="round" />
        </g>
        <g className="d-fx d-dots">
          <circle cx="108" cy="30" r="3" fill="var(--d-line)" />
          <circle cx="118" cy="22" r="3" fill="var(--d-line)" />
          <circle cx="128" cy="14" r="3" fill="var(--d-line)" />
        </g>
        <path className="d-fx d-sweat" d="M104 40c3 5 5 8 5 10a5 5 0 0 1-10 0c0-2 2-5 5-10z" fill="#bfe3ff" stroke="var(--d-line)" strokeWidth="1.6" />
      </g>
    </svg>
  );
}
