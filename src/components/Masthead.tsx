import Link from "next/link";
import { logout } from "@/app/login/actions";
import { ensureData, refDate, sourceState } from "@/lib/data";
import { fmtDate } from "@/lib/calendar";
import { SOURCES } from "@/lib/registry";
import type { SourceId } from "@/lib/types";
import { Nav } from "./Nav";
import { Tick } from "./Tick";

const SHORT: Record<SourceId, string> = {
  ecos: "한국은행",
  fred: "FRED",
  krx: "거래소",
  dart: "DART",
  fsc: "기관발표",
};

export async function Masthead() {
  await ensureData();
  const ref = refDate();
  const ids = Object.keys(SOURCES) as SourceId[];
  const st = ids.map((id) => sourceState(id));
  const bad = st.filter((s) => s.status !== "ok");
  return (
    <header className="topbar">
      <div className="topbar-row">
        <Link href="/" className="wordmark" aria-label="조간 대사표 (임시 이름), 브리핑으로">
          조간 대사표
        </Link>
        <span className="topbar-date num">{fmtDate(ref)}</span>
        <Nav />
        <Link href="/ops" className="topbar-status" aria-label={`데이터 소스 ${ids.length}개 중 문제 ${bad.length}개. 운영 화면으로`}>
          {st.map((s) => (
            <Tick key={s.sourceId} status={s.status} label={SHORT[s.sourceId]} hideText />
          ))}
        </Link>
        <Link href="/ops" className="topbar-status-compact">
          소스 {ids.length} · 문제 <b className={bad.length ? "warn-text" : undefined}>{bad.length}</b>
        </Link>
        <form action={logout} className="topbar-logout">
          <button className="linklike" type="submit">
            로그아웃
          </button>
        </form>
      </div>
    </header>
  );
}
