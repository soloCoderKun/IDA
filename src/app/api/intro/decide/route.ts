import { apiUser, json, sameOrigin } from "@/lib/http";
import { decide } from "@/lib/matches";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await apiUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  const body = (await req.json().catch(() => null)) as { matchId?: unknown; decision?: unknown } | null;
  if (!body || typeof body.matchId !== "string" || (body.decision !== "yes" && body.decision !== "skip")) {
    return json({ error: "bad_request" }, 400);
  }
  const result = await decide(user.id, body.matchId, body.decision);
  if (result.kind === "notFound") return json({ error: "not_found" }, 404);
  return json(result);
}
