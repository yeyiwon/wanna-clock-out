"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, authConfigured, checkPassword, createSession } from "@/lib/auth";

export interface LoginState {
  error: string | null;
}

function safeNext(raw: FormDataEntryValue | null): string {
  const s = typeof raw === "string" ? raw : "/";
  // 외부 주소로 보내는 오픈 리다이렉트 방지
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
}

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  if (!authConfigured()) {
    return { error: "서버에 APP_PASSWORD·AUTH_SECRET 환경변수가 설정되지 않아 로그인할 수 없습니다." };
  }
  const ok = await checkPassword(String(form.get("password") ?? ""));
  if (!ok) {
    await new Promise((r) => setTimeout(r, 800)); // 무차별 대입 속도 저하
    return { error: "비밀번호가 맞지 않습니다." };
  }
  const { value, maxAge } = await createSession();
  (await cookies()).set(SESSION_COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  redirect(safeNext(form.get("next")));
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
