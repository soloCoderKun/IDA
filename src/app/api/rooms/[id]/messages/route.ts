import { apiUser, json, sameOrigin } from "@/lib/http";
import { listMessages, sendMessage } from "@/lib/rooms";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  const { id } = await ctx.params;
  const after = Number(new URL(req.url).searchParams.get("after") ?? 0) || 0;
  const messages = listMessages(user.id, id, after);
  if (!messages) return json({ error: "not_found" }, 404);
  return json({ messages });
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await apiUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => null)) as { body?: unknown; clientMsgId?: unknown } | null;
  if (!body || typeof body.body !== "string" || typeof body.clientMsgId !== "string") return json({ error: "bad_request" }, 400);
  const res = sendMessage(user.id, id, body.body, body.clientMsgId);
  if (res.kind === "notFound") return json({ error: "not_found" }, 404);
  if (res.kind === "invalid") return json({ error: "invalid" }, 400);
  return json({ message: res.message });
}
