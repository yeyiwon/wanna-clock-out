// 단일 사용자용 세션. 비밀번호와 서명 키는 서버 환경변수에만 둔다.
//   APP_PASSWORD  — 로그인 비밀번호 (12자 이상 권장)
//   AUTH_SECRET   — 세션 서명 키 (32자 이상 무작위 문자열)
// 쿠키 값: "<만료 epoch초>.<HMAC-SHA256(만료)>" — 내용에 개인정보 없음.

export const SESSION_COOKIE = "pfi_session";
export const SESSION_DAYS = 14;

const enc = new TextEncoder();

function b64url(buf: ArrayBuffer): string {
  let s = "";
  for (const b of new Uint8Array(buf)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(msg)));
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export function authConfigured(): boolean {
  return (process.env.APP_PASSWORD ?? "").length >= 8 && (process.env.AUTH_SECRET ?? "").length >= 32;
}

export async function createSession(): Promise<{ value: string; maxAge: number }> {
  const maxAge = SESSION_DAYS * 86400;
  const exp = String(Math.floor(Date.now() / 1000) + maxAge);
  return { value: `${exp}.${await hmac(process.env.AUTH_SECRET!, exp)}`, maxAge };
}

export async function verifySession(value: string | undefined): Promise<boolean> {
  if (!value || !authConfigured()) return false;
  const [exp, sig] = value.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp)) return false;
  if (Number(exp) < Date.now() / 1000) return false;
  return safeEqual(sig, await hmac(process.env.AUTH_SECRET!, exp));
}

/** 길이 차이로 정보가 새지 않도록 양쪽을 HMAC 한 뒤 비교 */
export async function checkPassword(input: string): Promise<boolean> {
  if (!authConfigured()) return false;
  const secret = process.env.AUTH_SECRET!;
  const [a, b] = await Promise.all([hmac(secret, "pw:" + input), hmac(secret, "pw:" + process.env.APP_PASSWORD!)]);
  return safeEqual(a, b);
}
