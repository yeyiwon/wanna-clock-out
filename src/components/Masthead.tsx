import Link from "next/link";
import { logout } from "@/app/login/actions";
import { cookies } from "next/headers";
import { Nav } from "./Nav";
import { ThemeToggle } from "./ThemeToggle";
import { Buddy } from "./Buddy";
import { Icon } from "./Icon";

/** 데스크톱: 왼쪽에 떠 있는 유리 사이드바 / 휴대폰: 위 얇은 바 + 아래 떠 있는 탭 바 */
export async function Masthead() {
  const t = (await cookies()).get("theme")?.value;
  const mode = t === "light" || t === "dark" ? t : "system";
  const wordmark = (
    <Link href="/" className="wordmark" aria-label="퇴근하자 홈">
      <Buddy size={34} />
      <span className="wordmark-text">
        퇴근하자
        <span className="wordmark-sub">프롬프트 제조기</span>
      </span>
    </Link>
  );
  const out = (
    <form action={logout}>
      <button className="side-out" type="submit" aria-label="로그아웃">
        <Icon name="logout" size={16} />
        <span>로그아웃</span>
      </button>
    </form>
  );
  return (
    <>
      <aside className="side" aria-label="사이트 메뉴">
        <div className="side-glass">
          {wordmark}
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
