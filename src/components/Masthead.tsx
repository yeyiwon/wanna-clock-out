import Link from "next/link";
import { logout } from "@/app/login/actions";
import { cookies } from "next/headers";
import { Nav } from "./Nav";
import { ThemeToggle } from "./ThemeToggle";
import { Buddy } from "./Buddy";
import { Icon } from "./Icon";
import { SideCollapse } from "./SideCollapse";


/** 데스크톱: 왼쪽에 떠 있는 리퀴드 글래스 사이드바 / 휴대폰: 위 얇은 바 + 아래 떠 있는 탭 바 */
export async function Masthead() {
  const jar = await cookies();
  const t = jar.get("theme")?.value;
  const mode = t === "light" || t === "dark" ? t : "system";
  const collapsed = jar.get("side")?.value === "c";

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
