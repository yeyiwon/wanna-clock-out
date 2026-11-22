"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { petSay } from "./pet-bus";

export const NAV_ITEMS = [
  { href: "/", label: "홈", tip: "오늘 할 일부터 봐요.", match: ["/"] },
  { href: "/builder", label: "프롬프트 제조기", tip: "작업을 고르고 빈칸만 채우면 완성돼요.", match: ["/builder"] },
  { href: "/setup", label: "AI 설정", tip: "ChatGPT·Claude 개인 지침을 복사해요.", match: ["/setup"] },
  { href: "/guide", label: "가이드", tip: "Notion 매뉴얼 검색·열람.", match: ["/guide", "/prompts", "/automation"] },
  { href: "/notes", label: "내 지식", tip: "즐겨찾기·검증된 방법·메모.", match: ["/notes"] },
  { href: "/briefing", label: "경제", tip: "공식 통계와 경제 소식을 봐요.", match: ["/briefing"] },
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
