"use server";
import { redirect } from "next/navigation";
import { currentUser, endSession } from "@/lib/auth";
import { acceptTerms } from "@/lib/account";

export async function acceptAction(form: FormData) {
  const user = await currentUser();
  if (!user) redirect("/join");
  if (form.get("terms") !== "on") redirect("/consent?error=1");
  await acceptTerms(user.id);
  redirect("/intro");
}

export async function declineAction() {
  await endSession();
  redirect("/");
}
