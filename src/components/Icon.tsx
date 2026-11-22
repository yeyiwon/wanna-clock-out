// 한 가지 선 굵기(1.6)로 그린 아이콘 세트. 상태 표시와 버튼에 공통으로 쓴다.
const PATHS = {
  check: "M3.5 8.5l3 3 6-7",
  delay: "M8 2.8L14 13H2L8 2.8z M8 6.8v3",
  fail: "M4 4l8 8 M12 4l-8 8",
  holiday: "M6 3.5v9 M10 3.5v9",
  external: "M9 3h4v4 M13 3L7.5 8.5 M11 9.5V13H3V5h3.5",
  copy: "M5.5 5.5h7v7h-7z M3.5 10.5v-7h7",
  arrow: "M3 8h10 M9 4l4 4-4 4",
  chevron: "M6 3.5L10.5 8 6 12.5",
  back: "M10 3.5L5.5 8l4.5 4.5",
  note: "M4 2.5h6l2.5 2.5v8.5H4z M6.5 7.5h4 M6.5 10h4",
  dot: "M8 8m-2.2 0a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0",
  na: "M8 8m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0 M4.5 11.5l7-7",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 16, className, title }: { name: IconName; size?: number; className?: string; title?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
    >
      {title && <title>{title}</title>}
      <path d={PATHS[name]} />
    </svg>
  );
}
