import Link from "next/link";
import { logout } from "@/app/login/actions";
import { Dragon } from "./Dragon";
import { Nav } from "./Nav";

export function Masthead() {
  return (
    <header className="topbar">
      <div className="topbar-row">
        <Link href="/" className="wordmark" aria-label="조간 대사표 홈">
          <Dragon size={30} />
          <span>
            조간 대사표 <span className="wordmark-sub">AI 업무 수첩</span>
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
