import Link from "next/link";
import { redirect } from "next/navigation";
import { t } from "@/lib/i18n";
import { currentUser } from "@/lib/auth";
import { listRooms } from "@/lib/rooms";

export default async function RoomsPage() {
  const user = await currentUser();
  if (!user) redirect("/join");
  const rooms = await listRooms(user.id);
  return (
    <>
      <h1>{t.rooms.title}</h1>
      {rooms.length === 0 ? (
        <p className="lead">{t.rooms.empty}</p>
      ) : (
        <ul className="room-list">
          {rooms.map((r) => (
            <li key={r.roomId}>
              <Link href={`/rooms/${r.roomId}`}>
                <strong>
                  {r.otherNickname}
                  {t.rooms.with}
                </strong>
                {r.otherIsFictional && <span className="tag" style={{ marginLeft: 8 }}>{t.common.fictional}</span>}
                {r.closed && <span className="tag" style={{ marginLeft: 8 }}>{t.rooms.closedTag}</span>}
                <span className="muted" style={{ display: "block" }}>{r.lastBody ?? t.rooms.noMessages}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
