import { apiUser, json, sameOrigin } from "@/lib/http";
import { reflect, type Reflection } from "@/lib/rooms";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await apiUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => null)) as { value?: unknown } | null;
  const ok = await reflect(user.id, id, String(body?.value ?? "") as Reflection);
  return ok ? json({ ok: true }) : json({ error: "not_found" }, 404);
}
