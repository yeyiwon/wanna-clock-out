"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { Icon, type IconName } from "./Icon";
import { petSay } from "./pet-bus";

export const NAV_ITEMS: { href: string; label: string; short: string; icon: IconName; tip: string; match: string[] }[] = [
  { href: "/", label: "홈", short: "홈", icon: "home", tip: "오늘 할 일부터 봐요.", match: ["/"] },
  { href: "/builder", label: "프롬프트 제조기", short: "제조기", icon: "spark", tip: "작업을 고르고 빈칸만 채우면 완성돼요.", match: ["/builder"] },
  { href: "/setup", label: "AI 설정", short: "AI 설정", icon: "sliders", tip: "ChatGPT·Claude 개인 지침을 복사해요.", match: ["/setup"] },
  { href: "/guide", label: "가이드", short: "가이드", icon: "book", tip: "Notion 매뉴얼 검색·열람.", match: ["/guide", "/prompts", "/automation"] },
  { href: "/notes", label: "내 지식", short: "내 지식", icon: "bookmark", tip: "즐겨찾기·검증된 방법·메모.", match: ["/notes"] },
  { href: "/briefing", label: "경제", short: "경제", icon: "chart", tip: "공식 통계와 경제 소식을 봐요.", match: ["/briefing"] },
];

const isActive = (path: string, it: (typeof NAV_ITEMS)[number]) =>
  it.href === "/" ? path === "/" : it.match.some((m) => path.startsWith(m));

/** 주 메뉴. 선택된 항목 아래로 '물방울'이 미끄러져 따라간다.
 *  side = 데스크톱 왼쪽 세로 메뉴, dock = 휴대폰 아래 떠 있는 탭 바 */
export function Nav({ variant }: { variant: "side" | "dock" }) {
  const path = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const drop = useRef<HTMLSpanElement>(null);

  // 물방울을 a 요소 위치로 옮긴다 (state 없이 스타일만 바꿔 리렌더를 만들지 않음)
  const moveTo = useCallback((el: Element | null | undefined, instant = false) => {
    const d = drop.current;
    if (!d || !(el instanceof HTMLElement)) {
      if (d) d.style.opacity = "0";
      return;
    }
    if (instant) d.style.transition = "none";
    d.style.opacity = "1";
    d.style.width = `${el.offsetWidth}px`;
    d.style.height = `${el.offsetHeight}px`;
    d.style.transform = `translate(${el.offsetLeft}px, ${el.offsetTop}px)`;
    if (instant) {
      void d.offsetWidth;
      d.style.transition = "";
    }
  }, []);

  const first = useRef(true);
  useLayoutEffect(() => {
    moveTo(box.current?.querySelector('[aria-current="page"]'), first.current);
    first.current = false;
  }, [path, moveTo]);

  useEffect(() => {
    const on = () => moveTo(box.current?.querySelector('[aria-current="page"]'), true);
    window.addEventListener("resize", on);
    document.fonts?.ready.then(on).catch(() => {});
    return () => window.removeEventListener("resize", on);
  }, [moveTo]);

  return (
    <nav className={`nav nav-${variant}`} aria-label="주 메뉴">
      <div className="nav-track" ref={box}>
        <span className="nav-drop" ref={drop} aria-hidden />
        {NAV_ITEMS.map((it) => {
          const active = isActive(path, it);
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={active ? "page" : undefined}
              onClick={(e) => moveTo(e.currentTarget)}
              onMouseEnter={() => variant === "side" && petSay("guide", it.tip, 2400)}
              onFocus={() => petSay("guide", it.tip, 2400)}
            >
              <Icon name={it.icon} size={variant === "dock" ? 20 : 18} />
              <span>{variant === "dock" ? it.short : it.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
