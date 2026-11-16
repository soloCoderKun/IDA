import { all, now, one, run } from "./db.ts";
import { logEvent } from "./log.ts";

export const MAX_MESSAGE_LEN = 1000;

export interface RoomSummary {
  roomId: string;
  otherNickname: string;
  otherIsFictional: boolean;
  lastBody: string | null;
  lastAt: number | null;
  createdAt: number;
}

export interface RoomDetail extends RoomSummary {
  opener: string;
}

export interface Message {
  id: number;
  mine: boolean;
  body: string;
  createdAt: number;
}

/** 部屋の参加者でなければ undefined（第三者は中身も存在も分からない） */
export function getRoomFor(userId: string, roomId: string): RoomDetail | undefined {
  const r = one<Record<string, string | number>>(
    `SELECT rm.room_id, rm.opener, r.created_at, u.nickname, u.is_fictional FROM room_members rm
     JOIN rooms r ON r.id = rm.room_id
     JOIN room_members o ON o.room_id = rm.room_id AND o.user_id != rm.user_id
     JOIN users u ON u.id = o.user_id
     WHERE rm.room_id = ? AND rm.user_id = ?`,
    roomId,
    userId,
  );
  if (!r) return undefined;
  const last = one<{ body: string; created_at: number }>(
    "SELECT body, created_at FROM messages WHERE room_id = ? ORDER BY id DESC LIMIT 1",
    roomId,
  );
  return {
    roomId,
    opener: r.opener as string,
    otherNickname: r.nickname as string,
    otherIsFictional: r.is_fictional === 1,
    createdAt: r.created_at as number,
    lastBody: last?.body ?? null,
    lastAt: last?.created_at ?? null,
  };
}

export function listRooms(userId: string): RoomSummary[] {
  const ids = all<{ room_id: string }>(
    "SELECT rm.room_id FROM room_members rm JOIN rooms r ON r.id = rm.room_id WHERE rm.user_id = ? ORDER BY r.created_at DESC",
    userId,
  );
  return ids.map((r) => getRoomFor(userId, r.room_id)!).filter(Boolean);
}

export function listMessages(userId: string, roomId: string, afterId = 0): Message[] | undefined {
  if (!getRoomFor(userId, roomId)) return undefined;
  const rows = all<{ id: number; sender_id: string; body: string; created_at: number }>(
    "SELECT id, sender_id, body, created_at FROM messages WHERE room_id = ? AND id > ? ORDER BY id LIMIT 200",
    roomId,
    afterId,
  );
  if (rows.length) {
    run(
      "UPDATE room_members SET last_read_id = MAX(last_read_id, ?) WHERE room_id = ? AND user_id = ?",
      rows[rows.length - 1].id,
      roomId,
      userId,
    );
  } else {
    // 部屋を開いたことを記録（「会話がひらきました」の案内を消すため）
    run("UPDATE room_members SET last_read_id = -1 WHERE room_id = ? AND user_id = ? AND last_read_id = 0", roomId, userId);
  }
  return rows.map((r) => ({ id: r.id, mine: r.sender_id === userId, body: r.body, createdAt: r.created_at }));
}

export type SendResult = { kind: "ok"; message: Message } | { kind: "notFound" } | { kind: "invalid" };

/** client_msg_id で再送を吸収する（二重送信しても 1 通） */
export function sendMessage(userId: string, roomId: string, body: string, clientMsgId: string): SendResult {
  if (!getRoomFor(userId, roomId)) return { kind: "notFound" };
  const text = body.replace(/\r\n/g, "\n").trim();
  if (!text || text.length > MAX_MESSAGE_LEN || !/^[\w-]{8,64}$/.test(clientMsgId)) return { kind: "invalid" };
  run(
    "INSERT OR IGNORE INTO messages (room_id, sender_id, body, client_msg_id, created_at) VALUES (?, ?, ?, ?, ?)",
    roomId,
    userId,
    text,
    clientMsgId,
    now(),
  );
  const row = one<{ id: number; body: string; created_at: number }>(
    "SELECT id, body, created_at FROM messages WHERE room_id = ? AND sender_id = ? AND client_msg_id = ?",
    roomId,
    userId,
    clientMsgId,
  )!;
  logEvent("room.message", { room: roomId, id: row.id }); // 本文は記録しない
  return { kind: "ok", message: { id: row.id, mine: true, body: row.body, createdAt: row.created_at } };
}

/** デモの観察項目：同意後に最初のひとことが送られたか / 相手が返信したか */
export function observationStats() {
  const rooms = all<{ id: string }>("SELECT id FROM rooms");
  let firstSent = 0;
  let replied = 0;
  for (const r of rooms) {
    const msgs = all<{ sender_id: string }>("SELECT sender_id FROM messages WHERE room_id = ? ORDER BY id", r.id);
    if (msgs.length) firstSent++;
    if (msgs.length && msgs.some((m) => m.sender_id !== msgs[0].sender_id)) replied++;
  }
  return { rooms: rooms.length, firstSent, replied };
}
