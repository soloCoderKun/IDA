import { after } from "next/server";
import type { Defer } from "./matches.ts";

/** レスポンス後に処理を続ける（Node では after、Cloudflare では waitUntil として動く） */
export const deferAfter: Defer = (task) => after(() => task().catch(() => undefined));
