import { authConfigured } from "@/lib/auth";
import { Dragon } from "@/components/Dragon";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "로그인 · AI 업무 수첩" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="login wrap">
      <div className="login-box">
        <Dragon mood="wave" size={110} title="인사하는 아기 드래곤" />
        <h1>AI 업무 수첩</h1>
        <p className="lede">회계·재무 일에 바로 쓰는 AI 활용 가이드예요. 받은 비밀번호로 들어와 주세요.</p>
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
