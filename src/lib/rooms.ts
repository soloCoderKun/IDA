import { all, batch, newId, now, one, run, sql } from "./db.ts";
import { logEvent } from "./log.ts";

export const MAX_MESSAGE_LEN = 1000;

export type Reflection = "again" | "slow" | "done";
export const REFLECTIONS: Reflection[] = ["again", "slow", "done"];

export interface RoomSummary {
  roomId: string;
  otherNickname: string;
  otherIsFictional: boolean;
  lastBody: string | null;
  lastAt: number | null;
  createdAt: number;
  closed: boolean;
}

export interface RoomDetail extends RoomSummary {
  opener: string;
  origin: "intro" | "question";
  reflection: Reflection | null;
}

export interface Message {
  id: number;
  mine: boolean;
  body: string;
  createdAt: number;
}

/** 部屋の参加者でなければ undefined（第三者は中身も存在も分からない） */
export async function getRoomFor(userId: string, roomId: string): Promise<RoomDetail | undefined> {
  const r = await one<Record<string, string | number | null>>(
    `SELECT rm.room_id, rm.opener, rm.reflection, r.created_at, r.closed_at, r.origin, u.nickname, u.is_fictional FROM room_members rm
     JOIN rooms r ON r.id = rm.room_id
     JOIN room_members o ON o.room_id = rm.room_id AND o.user_id != rm.user_id
     JOIN users u ON u.id = o.user_id
     WHERE rm.room_id = ? AND rm.user_id = ?`,
    roomId,
    userId,
  );
  if (!r) return undefined;
  const last = await one<{ body: string; created_at: number }>(
    "SELECT body, created_at FROM messages WHERE room_id = ? ORDER BY id DESC LIMIT 1",
    roomId,
  );
  return {
    roomId,
    opener: r.opener as string,
    origin: (r.origin as RoomDetail["origin"]) ?? "intro",
    reflection: (r.reflection as Reflection | null) ?? null,
    otherNickname: r.nickname as string,
    otherIsFictional: r.is_fictional === 1,
    createdAt: r.created_at as number,
    closed: r.closed_at !== null,
    lastBody: last?.body ?? null,
    lastAt: last?.created_at ?? null,
  };
}

export async function listRooms(userId: string): Promise<RoomSummary[]> {
  const ids = await all<{ room_id: string }>(
    "SELECT rm.room_id FROM room_members rm JOIN rooms r ON r.id = rm.room_id WHERE rm.user_id = ? ORDER BY r.created_at DESC",
    userId,
  );
  const out: RoomSummary[] = [];
  for (const r of ids) {
    const d = await getRoomFor(userId, r.room_id);
    if (d) out.push(d);
  }
  return out;
}

export async function listMessages(userId: string, roomId: string, afterId = 0): Promise<Message[] | undefined> {
  if (!(await getRoomFor(userId, roomId))) return undefined;
  const rows = await all<{ id: number; sender_id: string; body: string; created_at: number }>(
    "SELECT id, sender_id, body, created_at FROM messages WHERE room_id = ? AND id > ? ORDER BY id LIMIT 200",
    roomId,
    afterId,
  );
  if (rows.length) {
    await run(
      "UPDATE room_members SET last_read_id = MAX(last_read_id, ?) WHERE room_id = ? AND user_id = ?",
      rows[rows.length - 1].id,
      roomId,
      userId,
    );
  } else {
    // 部屋を開いたことを記録（「会話がひらきました」の案内を消すため）
    await run("UPDATE room_members SET last_read_id = -1 WHERE room_id = ? AND user_id = ? AND last_read_id = 0", roomId, userId);
  }
  return rows.map((r) => ({ id: r.id, mine: r.sender_id === userId, body: r.body, createdAt: r.created_at }));
}

export type SendResult = { kind: "ok"; message: Message } | { kind: "notFound" } | { kind: "invalid" } | { kind: "closed" };

/** client_msg_id で再送を吸収する（二重送信しても 1 通） */
export async function sendMessage(userId: string, roomId: string, body: string, clientMsgId: string): Promise<SendResult> {
  const room = await getRoomFor(userId, roomId);
  if (!room) return { kind: "notFound" };
  if (room.closed) return { kind: "closed" };
  const text = body.replace(/\r\n/g, "\n").trim();
  if (!text || text.length > MAX_MESSAGE_LEN || !/^[\w-]{8,64}$/.test(clientMsgId)) return { kind: "invalid" };
  await run(
    `INSERT OR IGNORE INTO messages (room_id, sender_id, body, client_msg_id, created_at)
     SELECT ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM rooms WHERE id = ? AND closed_at IS NULL)`,
    roomId,
    userId,
    text,
    clientMsgId,
    now(),
    roomId,
  );
  const row = await one<{ id: number; body: string; created_at: number }>(
    "SELECT id, body, created_at FROM messages WHERE room_id = ? AND sender_id = ? AND client_msg_id = ?",
    roomId,
    userId,
    clientMsgId,
  );
  if (!row) return { kind: "closed" };
  logEvent("room.message", { room: roomId, id: row.id }); // 本文は記録しない
  return { kind: "ok", message: { id: row.id, mine: true, body: row.body, createdAt: row.created_at } };
}

/** お互いに 1 通以上送ったら、本人だけの振り返りを聞く */
export async function bothHaveSpoken(roomId: string): Promise<boolean> {
  const r = await one<{ n: number }>("SELECT COUNT(DISTINCT sender_id) AS n FROM messages WHERE room_id = ?", roomId);
  return (r?.n ?? 0) >= 2;
}

/** 振り返りは本人だけのもの。相手には一切見せない */
export async function reflect(userId: string, roomId: string, value: Reflection): Promise<boolean> {
  if (!REFLECTIONS.includes(value)) return false;
  if (!(await getRoomFor(userId, roomId))) return false;
  if (!(await bothHaveSpoken(roomId))) return false; // 振り返りはお互いに話してから
  await run("UPDATE room_members SET reflection = ?, reflected_at = ? WHERE room_id = ? AND user_id = ?", value, now(), roomId, userId);
  logEvent("room.reflected", { room: roomId, value });
  return true;
}

/**
 * 「会話を終える」：理由を相手に伝えずに部屋を閉じる。送信済みのメッセージは残り、読むことはできる。
 * 任意で運営への報告（通報）を残せる。
 */
export async function closeRoom(userId: string, roomId: string, report: string | null): Promise<boolean> {
  const room = await one<{ other: string }>(
    "SELECT o.user_id AS other FROM room_members rm JOIN room_members o ON o.room_id = rm.room_id AND o.user_id != rm.user_id WHERE rm.room_id = ? AND rm.user_id = ?",
    roomId,
    userId,
  );
  if (!room) return false;
  const reason = report?.trim().slice(0, 500) || null;
  const at = now();
  await batch([
    sql("UPDATE rooms SET closed_at = ? WHERE id = ? AND closed_at IS NULL", at, roomId),
    // 報告は 1 つの部屋につき 1 人 1 件（再送で重複させない）
    ...(reason
      ? [
          sql(
            `INSERT INTO reports (id, room_id, reporter_id, reported_id, reason, created_at)
             SELECT ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM reports WHERE room_id = ? AND reporter_id = ?)`,
            newId("rp"),
            roomId,
            userId,
            room.other,
            reason,
            at,
            roomId,
            userId,
          ),
        ]
      : []),
  ]);
  logEvent("room.closed", { room: roomId, reported: !!reason });
  return true;
}

/** デモの観察項目：同意後に最初のひとことが送られたか / 相手が返信したか / 本人の振り返り */
export async function observationStats() {
  const rooms = await all<{ id: string }>("SELECT id FROM rooms");
  let firstSent = 0;
  let replied = 0;
  for (const r of rooms) {
    const msgs = await all<{ sender_id: string }>("SELECT sender_id FROM messages WHERE room_id = ? ORDER BY id", r.id);
    if (msgs.length) firstSent++;
    if (msgs.length && msgs.some((m) => m.sender_id !== msgs[0].sender_id)) replied++;
  }
  const refl = await all<{ reflection: string; n: number }>(
    "SELECT reflection, COUNT(*) AS n FROM room_members WHERE reflection IS NOT NULL GROUP BY reflection",
  );
  const reflections = Object.fromEntries(REFLECTIONS.map((k) => [k, refl.find((r) => r.reflection === k)?.n ?? 0])) as Record<Reflection, number>;
  return { rooms: rooms.length, firstSent, replied, reflections };
}
