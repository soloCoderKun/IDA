"use server";
import { redirect } from "next/navigation";
import { joinWithInvite } from "@/lib/account";
import { startSession } from "@/lib/auth";
import type { Gender, Intent } from "@/lib/users";

export async function joinAction(form: FormData) {
  const str = (k: string) => String(form.get(k) ?? "");
  const res = await joinWithInvite({
    invite: str("invite"),
    nickname: str("nickname"),
    age: Number(str("age")),
    adult: form.get("adult") === "on",
    intents: form.getAll("intents").map(String) as Intent[],
    gender: (str("gender") || null) as Gender | null,
    seeking: form.getAll("seeking").map(String) as Gender[],
    ageMin: Number(str("ageMin")),
    ageMax: Number(str("ageMax")),
    terms: form.get("terms") === "on",
  });
  if ("error" in res) redirect(`/join?error=${res.error}`);
  await startSession(res.userId);
  redirect("/profile/edit");
}
