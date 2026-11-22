import Link from "next/link";
import { logout } from "@/app/login/actions";
import { availability, refDate } from "@/lib/data";
import { fmtDate } from "@/lib/calendar";
import { SOURCES } from "@/lib/registry";
import type { SourceId } from "@/lib/types";
import { Nav } from "./Nav";
import { Tick } from "./Tick";

const SHORT: Record<SourceId, string> = {
  ecos: "한은",
  koreaexim: "수출입은행",
  krx: "거래소",
  dart: "DART",
  fred: "FRED",
  fsc: "기관발표",
};

export function Masthead() {
  const ref = refDate();
  const ids = Object.keys(SOURCES) as SourceId[];
  const av = ids.map((id) => availability(id, ref));
  const bad = av.filter((a) => a.display === "failed" || a.display === "delayed").length;
  return (
    <header className="masthead">
      <div className="wrap mast-top">
        <Link href="/" className="wordmark">
          조간 대사표
        </Link>
        <p className="mast-date">
          <span>{fmtDate(ref)}</span>
          <span className="meta">08:30 브리핑</span>
        </p>
        <Link href="/ops" className="mast-status" aria-label={`수집 상태: ${ids.length}개 소스 중 ${bad}개 이상`}>
          {av.map((a) => (
            <Tick key={a.sourceId} status={a.display} label={SHORT[a.sourceId]} hideText />
          ))}
        </Link>
        <form action={logout} className="mast-logout">
          <button className="linklike" type="submit">
            로그아웃
          </button>
        </form>
      </div>
      <div className="wrap">
        <Nav />
      </div>
    </header>
  );
}
