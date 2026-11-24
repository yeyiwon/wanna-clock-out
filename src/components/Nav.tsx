"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon, type IconName } from "./Icon";

export const NAV_ITEMS: { href: string; label: string; short: string; icon: IconName; tip: string; match: string[] }[] = [
  { href: "/", label: "오늘", short: "오늘", icon: "home", tip: "", match: ["/"] },
  { href: "/builder", label: "AI 도우미", short: "AI 도우미", icon: "spark", tip: "", match: ["/builder"] },
  { href: "/briefing", label: "브리핑", short: "브리핑", icon: "chart", tip: "", match: ["/briefing"] },
  { href: "/notes", label: "노트", short: "노트", icon: "bookmark", tip: "", match: ["/notes"] },
  { href: "/settings", label: "설정", short: "설정", icon: "sliders", tip: "", match: ["/settings"] },
];

function activeFor(path: string) {
  return NAV_ITEMS.find((it) => (it.href === "/" ? path === "/" : it.match.some((m) => path.startsWith(m))))?.href ?? null;
}

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 주 메뉴. 선택 항목 뒤로 '물방울'이 늘어났다 줄어들며 미끄러진다.
 *  누르는 즉시 선택 상태가 바뀌어 글자색과 물방울이 같은 박자로 움직인다 (페이지 로딩을 기다리지 않음).
 *  side = 데스크톱 왼쪽 메뉴, dock = 휴대폰 아래 탭 바 */
export function Nav({ variant }: { variant: "side" | "dock" }) {
  const path = usePathname();
  const [pending, setPending] = useState<{ from: string; to: string } | null>(null);
  const active = pending && pending.from === path ? pending.to : activeFor(path);

  const track = useRef<HTMLDivElement>(null);
  const drop = useRef<HTMLSpanElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);

  const place = useCallback(
    (animate: boolean) => {
      const d = drop.current;
      const el = track.current?.querySelector<HTMLElement>('[data-active="true"]');
      if (!d) return;
      if (!el) {
        d.style.opacity = "0";
        return;
      }
      const x = el.offsetLeft;
      const y = el.offsetTop;
      const move = animate && !reduced() && last.current;
      if (!move) d.style.transition = "none";
      d.style.opacity = "1";
      d.style.width = `${el.offsetWidth}px`;
      d.style.height = `${el.offsetHeight}px`;
      d.style.transform = `translate(${x}px, ${y}px)`;
      if (!move) {
        void d.offsetWidth;
        d.style.transition = "";
      }
      last.current = { x, y };
    },
    [],
  );

  useLayoutEffect(() => {
    place(true);
  }, [active, place]);

  // 사이드바 접기·창 크기·글꼴 로딩으로 위치가 바뀌면 애니메이션 없이 맞춘다
  useEffect(() => {
    const t = track.current;
    if (!t) return;
    const ro = new ResizeObserver(() => place(false));
    ro.observe(t);
    document.fonts?.ready.then(() => place(false)).catch(() => {});
    return () => ro.disconnect();
  }, [place]);

  return (
    <nav className={`nav nav-${variant}`} aria-label="주 메뉴">
      <div className="nav-track" ref={track}>
        <span className="nav-drop" ref={drop} aria-hidden>
          <span className="nav-drop-body" />
        </span>
        {NAV_ITEMS.map((it) => {
          const on = active === it.href;
          return (
            <Link
              key={it.href}
              href={it.href}
              data-active={on}
              aria-current={activeFor(path) === it.href ? "page" : undefined}
              title={variant === "side" ? it.label : undefined}
              onClick={() => {
                if (!on) setPending({ from: path, to: it.href });
              }}
            >
              <span className="nav-ico">
                <Icon name={it.icon} size={variant === "dock" ? 20 : 18} />
              </span>
              <span className="nav-label">{variant === "dock" ? it.short : it.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
