"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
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
  const body = useRef<HTMLSpanElement>(null);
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
      } else if (body.current && last.current) {
        // 이동 거리만큼 진행 방향으로 늘어났다가, 도착하면 살짝 출렁이며 제자리
        const dist = variant === "side" ? Math.abs(y - last.current.y) : Math.abs(x - last.current.x);
        const k = Math.min(0.14, 0.04 + dist / 2400);
        const s = (a: number, b: number) => (variant === "side" ? `scale(${b}, ${a})` : `scale(${a}, ${b})`);
        body.current.animate(
          [
            { transform: "scale(1, 1)" },
            { transform: s(1 + k, 1 - k * 0.55), offset: 0.35 },
            { transform: s(1 - k * 0.35, 1 + k * 0.3), offset: 0.72 },
            { transform: s(1 + k * 0.08, 1 - k * 0.06), offset: 0.88 },
            { transform: "scale(1, 1)" },
          ],
          { duration: 640, easing: "cubic-bezier(0.3, 0.7, 0.3, 1)" },
        );
      }
      last.current = { x, y };
    },
    [variant],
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
          <span className="nav-drop-body" ref={body} />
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
              onMouseEnter={() => variant === "side" && petSay("guide", it.tip, 2400)}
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
