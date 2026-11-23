"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/** 페이지 안 목차. 스크롤하면 위에 유리 캡슐로 '주차'되고, 지금 보고 있는 섹션 뒤로 물방울이 따라간다 */
export function SubNav({ items, label }: { items: { id: string; label: string }[]; label: string }) {
  const [stuck, setStuck] = useState(false);
  const [current, setCurrent] = useState(items[0]?.id ?? "");
  const sentinel = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const drop = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);

  // 위에 닿았는지: 바로 위 1px 표식이 화면 밖으로 나가면 고정 상태
  useEffect(() => {
    const s = sentinel.current;
    if (!s) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting), { rootMargin: "-14px 0px 0px 0px" });
    io.observe(s);
    return () => io.disconnect();
  }, []);

  // 지금 보고 있는 섹션 (화면 위쪽 1/3 지점을 지나는 섹션)
  useEffect(() => {
    const els = items.map((it) => document.getElementById(it.id)).filter((e): e is HTMLElement => !!e);
    const on = () => {
      const line = window.innerHeight * 0.3;
      let cur = els[0]?.id ?? "";
      for (const el of els) if (el.getBoundingClientRect().top <= line) cur = el.id;
      setCurrent(cur);
    };
    const raf = requestAnimationFrame(on);
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
    };
  }, [items]);

  useLayoutEffect(() => {
    const d = drop.current;
    const el = track.current?.querySelector<HTMLElement>(`[data-id="${current}"]`);
    if (!d || !el) return;
    if (!placed.current) d.style.transition = "none";
    d.style.width = `${el.offsetWidth}px`;
    d.style.transform = `translateX(${el.offsetLeft}px)`;
    d.style.opacity = "1";
    if (!placed.current) {
      void d.offsetWidth;
      d.style.transition = "";
      placed.current = true;
    }
  }, [current, stuck]);

  return (
    <>
      <div ref={sentinel} className="subnav-sentinel" aria-hidden />
      <div className={`subnav-dock${stuck ? " is-stuck" : ""}`}>
        <nav className="subnav2" aria-label={label}>
          <div className="subnav2-track" ref={track}>
            <span className="subnav2-drop" ref={drop} aria-hidden />
            {items.map((it) => (
              <a
                key={it.id}
                href={`#${it.id}`}
                data-id={it.id}
                aria-current={current === it.id ? "location" : undefined}
                onClick={(e) => {
                  const el = document.getElementById(it.id);
                  if (!el) return;
                  e.preventDefault();
                  setCurrent(it.id);
                  el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
                  history.replaceState(null, "", `#${it.id}`);
                }}
              >
                {it.label}
              </a>
            ))}
          </div>
        </nav>
      </div>
    </>
  );
}
