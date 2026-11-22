"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, { error: null });
  return (
    <form action={action} className="login-form">
      <input type="hidden" name="next" value={next} />
      <div className="field">
        <label htmlFor="pw">비밀번호</label>
        <input id="pw" name="password" type="password" className="input" autoComplete="current-password" required autoFocus />
      </div>
      {state.error && (
        <p className="note fail" role="alert">
          {state.error}
        </p>
      )}
      <button className="btn solid" type="submit" disabled={pending}>
        {pending ? "확인 중…" : "들어가기"}
      </button>
    </form>
  );
}
