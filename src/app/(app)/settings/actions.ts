"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { SETTINGS_COOKIE, parseSettings } from "@/lib/settings";
import { FIELD_LABEL, type Field } from "@/lib/types";
import type { AlertKey } from "@/lib/settings";

export interface SaveState {
  saved: string | null;
  error: string | null;
  /** 오류 시 사용자가 입력한 값을 돌려줘 폼이 초기화되어도 입력이 사라지지 않게 한다 */
  values?: Record<string, string>;
}

export async function saveSettings(_: SaveState, form: FormData): Promise<SaveState> {
  const watch = String(form.get("watchlist") ?? "")
    .split(/[\s,]+/)
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  const invalid = watch.filter((c) => !/^[A-Z0-9]{6}$/.test(c));
  if (invalid.length) {
    const values: Record<string, string> = {};
    for (const [k, v] of form.entries()) if (typeof v === "string" && !k.startsWith("$")) values[k] = v;
    return { saved: null, error: `종목코드는 영문·숫자 6자리여야 합니다: ${invalid.join(", ")}`, values };
  }

  const fields = Object.fromEntries((Object.keys(FIELD_LABEL) as Field[]).map((f) => [f, form.get(`f_${f}`) === "on"]));
  const alerts = Object.fromEntries((["daily08", "close18", "weeklyMon", "monthly1"] as AlertKey[]).map((k) => [k, form.get(`a_${k}`) === "on"]));
  // 한 번 더 검증 함수를 통과시켜 허용된 값만 저장한다
  const s = parseSettings(
    JSON.stringify({
      watchlist: [...new Set(watch)],
      fields,
      alerts,
      importanceMin: Number(form.get("importanceMin")),
      leadCount: Number(form.get("leadCount")),
      compareDefault: form.get("compareDefault"),
      density: form.get("density"),
      theme: form.get("theme"),
    }),
  );
  (await cookies()).set(SETTINGS_COOKIE, JSON.stringify(s), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 400 * 86400,
  });
  revalidatePath("/", "layout");
  const kst = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(11, 16);
  return { saved: kst, error: null };
}
