import "server-only";
import { cookies } from "next/headers";
import { SETTINGS_COOKIE, parseSettings, type Settings } from "./settings";

export async function getSettings(): Promise<Settings> {
  return parseSettings((await cookies()).get(SETTINGS_COOKIE)?.value);
}
