import Link from "next/link";
import { logout } from "@/app/login/actions";
import { Nav } from "./Nav";
import { Buddy } from "./Buddy";

export function Masthead() {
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
        <form action={logout} className="topbar-logout">
          <button className="linklike" type="submit">
            로그아웃
          </button>
        </form>
      </div>
    </header>
  );
}
