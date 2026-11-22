import { authConfigured } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "로그인 · 조간 대사표" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="login wrap">
      <div className="login-box">
        <p className="kicker">개인 전용</p>
        <h1>조간 대사표</h1>
        <p className="meta">경제·금융 브리핑과 회계 업무 도구함. 등록된 사용자만 들어올 수 있습니다.</p>
        {authConfigured() ? (
          <LoginForm next={next ?? "/"} />
        ) : (
          <p className="note fail">
            서버 환경변수 <code>APP_PASSWORD</code>(8자 이상)와 <code>AUTH_SECRET</code>(32자 이상)이 설정되지 않아 로그인할 수 없습니다. README의 배포 절차를
            확인하세요.
          </p>
        )}
      </div>
    </main>
  );
}
