import { apiUser, json } from "@/lib/http";
import { getIntroState, unopenedRooms } from "@/lib/matches";
import { deferAfter } from "@/lib/defer";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await apiUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  return json({ state: await getIntroState(user, { defer: deferAfter }), opened: await unopenedRooms(user.id) });
}
