import { apiUser, json } from "@/lib/http";
import { getIntroState, unopenedRooms } from "@/lib/matches";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await apiUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  return json({ state: getIntroState(user), opened: unopenedRooms(user.id) });
}
