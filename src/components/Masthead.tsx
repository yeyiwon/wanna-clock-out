import Link from "next/link";
import { logout } from "@/app/login/actions";
import { cookies } from "next/headers";
import { Nav } from "./Nav";
import { ThemeToggle } from "./ThemeToggle";
import { Buddy } from "./Buddy";
import { Icon } from "./Icon";
import { SideCollapse } from "./SideCollapse";
import { Sparkline } from "./Sparkline";
import { TASKS } from "@/lib/builder";
import { compare, ensureData, findIndicator, refDate, seriesOf } from "@/lib/data";
import { fmtDelta, fmtValue, signClass } from "@/lib/format";

const FAVS = ["voucher", "excel", "close"];
const DOTS = ["dot-lime", "dot-glacier", "dot-apricot"];

/** 데스크톱: 왼쪽에 떠 있는 리퀴드 글래스 사이드바 / 휴대폰: 위 얇은 바 + 아래 떠 있는 탭 바 */
export async function Masthead() {
  const jar = await cookies();
  const t = jar.get("theme")?.value;
  const mode = t === "light" || t === "dark" ? t : "system";
  const collapsed = jar.get("side")?.value === "c";

  await ensureData();
  const kospi = compare(findIndicator("kospi")!, refDate(), "D");
  const kd = fmtDelta(kospi.indicator, kospi.delta, kospi.pct);
  const spark = seriesOf("kospi").slice(-30).map((o) => o.value);

  const wordmark = (
    <Link href="/" className="wordmark" aria-label="퇴근하자 홈">
      <span className="wordmark-ava">
        <Buddy size={30} />
      </span>
      <span className="wordmark-text">
        퇴근하자
        <span className="wordmark-sub">프롬프트 제조기</span>
      </span>
    </Link>
  );
  const out = (
    <form action={logout}>
      <button className="side-out" type="submit" aria-label="로그아웃" title="로그아웃">
        <Icon name="logout" size={16} />
        <span>로그아웃</span>
      </button>
    </form>
  );
  return (
    <>
      <aside className={`side${collapsed ? " is-collapsed" : ""}`} aria-label="사이트 메뉴">
        <div className="side-glass">
          <div className="side-head">
            {wordmark}
            <SideCollapse initial={collapsed} />
          </div>

          <form action="/prompts" role="search" className="side-search">
            <label>
              <span className="sr-only">가이드 검색</span>
              <Icon name="search" size={16} />
              <input type="search" name="q" placeholder="가이드 검색" />
            </label>
          </form>

          <Nav variant="side" />

          <div className="side-section">
            <p className="side-cap">자주 쓰는 업무</p>
            <ul className="side-favs">
              {FAVS.map((id, i) => {
                const task = TASKS.find((x) => x.id === id)!;
                return (
                  <li key={id}>
                    <Link href={`/builder?task=${id}`} title={task.name}>
                      <span className={`side-dot ${DOTS[i]}`} aria-hidden />
                      <span className="nav-label">{task.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <Link href="/briefing" className="side-market" title="코스피 — 경제 화면으로">
            <span className="sm-top">
              <span className="sm-name">KOSPI</span>
              {kospi.current && <span className={`sm-d num ${signClass(kd.sign)}`}>{kd.main}</span>}
            </span>
            <span className="sm-val num">{kospi.current ? fmtValue(kospi.indicator, kospi.current.value) : "확인 불가"}</span>
            <span className="sm-spark">
              <Sparkline values={spark} width={180} height={28} label="코스피 최근 추세" />
            </span>
          </Link>

          <div className="side-foot">
            <ThemeToggle initial={mode} />
            {out}
          </div>
        </div>
      </aside>
      <header className="mtop">
        {wordmark}
        <div className="mtop-acts">
          <ThemeToggle initial={mode} />
          {out}
        </div>
      </header>
      <div className="dock">
        <Nav variant="dock" />
      </div>
    </>
  );
}
