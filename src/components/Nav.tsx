"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { petSay } from "./pet-bus";

export const NAV_ITEMS = [
  { href: "/", label: "홈", tip: "오늘 할 일을 한눈에 봐요.", match: ["/"] },
  { href: "/builder", label: "프롬프트 제조기", tip: "작업을 고르고 빈칸만 채우면 프롬프트가 완성돼요.", match: ["/builder"] },
  { href: "/dragon", label: "드래곤 둥지", tip: "저를 쓰다듬고 간식을 줄 수 있는 곳이에요!", match: ["/dragon"] },
  { href: "/guide", label: "가이드", tip: "Notion 매뉴얼: 시작 설정, 프롬프트, 자동화.", match: ["/guide", "/setup", "/prompts", "/automation"] },
  { href: "/briefing", label: "경제 한눈에", tip: "공식 통계로 환율·금리·지수를 봐요.", match: ["/briefing"] },
];

export function Nav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="주 메뉴">
      {NAV_ITEMS.map((it) => {
        const active = it.href === "/" ? path === "/" : it.match.some((m) => path.startsWith(m));
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            onMouseEnter={() => petSay("guide", it.tip, 2400)}
            onFocus={() => petSay("guide", it.tip, 2400)}
          >
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
