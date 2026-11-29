import { apiUser, clientIp, json } from "@/lib/http";
import { getIntroState, unopenedRooms } from "@/lib/matches";
import { deferAfter } from "@/lib/defer";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await apiUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  return json({ state: await getIntroState(user, { defer: deferAfter, ip: clientIp(req.headers) }), opened: await unopenedRooms(user.id) });
}
