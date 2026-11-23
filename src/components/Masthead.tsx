import Link from "next/link";
import { logout } from "@/app/login/actions";
import { cookies } from "next/headers";
import { Nav } from "./Nav";
import { ThemeToggle } from "./ThemeToggle";
import { Buddy } from "./Buddy";

export async function Masthead() {
  const t = (await cookies()).get("theme")?.value;
  const mode = t === "light" || t === "dark" ? t : "system";
  return (
    <header className="topbar">
      <div className="topbar-row">
        <Link href="/" className="wordmark" aria-label="퇴근하자 홈">
          <Buddy size={30} />
          <span>
            퇴근하자 <span className="wordmark-sub">프롬프트 제조기</span>
          </span>
        </Link>
        <Nav />
        <div className="topbar-logout">
          <ThemeToggle initial={mode} />
        <form action={logout}>
          <button className="linklike" type="submit">
            로그아웃
          </button>
        </form>
        </div>
      </div>
    </header>
  );
}
