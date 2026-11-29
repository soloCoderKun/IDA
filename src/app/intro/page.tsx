import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getIntroState, unopenedRooms } from "@/lib/matches";
import { currentVersionAgeDays, TOPIC_FRESH_DAYS } from "@/lib/profile";
import { deferAfter } from "@/lib/defer";
import { IntroClient } from "./IntroClient";
import { headers } from "next/headers";
import { clientIp } from "@/lib/http";

export default async function IntroPage() {
  const user = await currentUser();
  if (!user) redirect("/join");
  const age = await currentVersionAgeDays(user.id);
  return (
    <IntroClient
      initial={{ state: await getIntroState(user, { defer: deferAfter, ip: clientIp(await headers()) }), opened: await unopenedRooms(user.id) }}
      staleDays={age !== null && age >= TOPIC_FRESH_DAYS ? age : null}
    />
  );
}
