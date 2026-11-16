import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getRoomFor, listMessages } from "@/lib/rooms";
import { ChatClient } from "./ChatClient";

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/join");
  const { id } = await params;
  const room = getRoomFor(user.id, id);
  if (!room) notFound();
  const messages = listMessages(user.id, id) ?? [];
  return <ChatClient roomId={id} otherNickname={room.otherNickname} otherIsFictional={room.otherIsFictional} opener={room.opener} initial={messages} />;
}
