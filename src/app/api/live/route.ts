import { liveSnapshot } from "@/lib/live/realtime";

// 로그인한 사용자만 (proxy.ts 가 막음). 실시간 지수 묶음을 돌려준다.
export const dynamic = "force-dynamic";

export async function GET() {
  const snap = await liveSnapshot();
  return Response.json(snap, { headers: { "Cache-Control": "no-store" } });
}
