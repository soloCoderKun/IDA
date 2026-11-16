import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getIntroState, unopenedRooms } from "@/lib/matches";
import { IntroClient } from "./IntroClient";

export default async function IntroPage() {
  const user = await currentUser();
  if (!user) redirect("/join");
  return <IntroClient initial={{ state: getIntroState(user), opened: unopenedRooms(user.id) }} />;
}
