/** 퇴근하자 캐릭터 얼굴 — 동그란 얼굴, 점 눈, 볼터치, 작은 뿔 두 개(예전 드래곤의 흔적). 가끔 눈을 깜빡인다 */
export function Face({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={`face ${className ?? ""}`} role="img" aria-label="퇴근하자 캐릭터">
      <path d="M14.5 12.5 L12 5.5 L19 10.5 Z" fill="#b9d3ec" />
      <path d="M33.5 12.5 L36 5.5 L29 10.5 Z" fill="#b9d3ec" />
      <ellipse cx="24" cy="27" rx="18" ry="16.5" fill="#cfe3f5" />
      <ellipse cx="19" cy="18" rx="7" ry="3.5" fill="#fff" opacity="0.55" />
      <g className="face-eyes" fill="#1c1d1f">
        <ellipse cx="17.5" cy="27" rx="2.4" ry="2.9" />
        <ellipse cx="30.5" cy="27" rx="2.4" ry="2.9" />
      </g>
      <circle cx="18.3" cy="26" r="0.8" fill="#fff" />
      <circle cx="31.3" cy="26" r="0.8" fill="#fff" />
      <ellipse cx="12.5" cy="32" rx="3.2" ry="2" fill="#f4b183" opacity="0.7" />
      <ellipse cx="35.5" cy="32" rx="3.2" ry="2" fill="#f4b183" opacity="0.7" />
      <path d="M21.5 32.5 Q24 35 26.5 32.5" fill="none" stroke="#1c1d1f" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
