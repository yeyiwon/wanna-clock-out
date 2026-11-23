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
  user: "M8 7.5m-2.6 0a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0 M3 14c.6-2.4 2.6-3.8 5-3.8s4.4 1.4 5 3.8",
  home: "M2.5 7.2L8 2.8l5.5 4.4 M4 6.2v7.3h3V10h2v3.5h3V6.2",
  spark: "M8 2v3 M8 11v3 M2 8h3 M11 8h3 M4.2 4.2l1.8 1.8 M10 10l1.8 1.8 M4.2 11.8L6 10 M10 6l1.8-1.8",
  grid: "M2.5 2.5h4.5v4.5H2.5z M9 2.5h4.5v4.5H9z M2.5 9h4.5v4.5H2.5z M9 9h4.5v4.5H9z",
  sliders: "M3 4.5h5 M11 4.5h2 M3 11.5h2 M8 11.5h5 M9.5 3v3 M6.5 10v3",
  book: "M3 3.5h4a1.5 1.5 0 0 1 1 .4 1.5 1.5 0 0 1 1-.4h4v9H9a1 1 0 0 0-1 1 1 1 0 0 0-1-1H3z M8 4v9.5",
  bookmark: "M4.5 2.5h7v11L8 11l-3.5 2.5z",
  chart: "M2.5 13.5h11 M4.5 11V8 M7.5 11V5 M10.5 11V7 M13 4.5l-2.5 2-2-1.5-4 3",
  logout: "M6.5 3H3.5v10h3 M10 5l3 3-3 3 M13 8H6.5",
  search: "M7 7m-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0 M10.5 10.5L14 14",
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
