import { Buddy } from "@/components/Buddy";
import { authConfigured } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "로그인 · 퇴근하자" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="login wrap">
      <div className="login-box">
        <Buddy size={112} className="login-buddy" />
        <h1>퇴근하자</h1>
        <p className="lede">빈칸만 채우면 프롬프트가 완성돼요. 받은 비밀번호로 들어와 주세요.</p>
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
