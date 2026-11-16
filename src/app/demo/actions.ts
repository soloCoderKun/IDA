"use server";
import { redirect } from "next/navigation";
import { startSession } from "@/lib/auth";
import { demoModeOn, demoUserId, resetDemo } from "@/lib/seed";

export async function loginAsAction(form: FormData) {
  if (!demoModeOn()) redirect("/");
  const id = await demoUserId(String(form.get("key") ?? ""));
  if (!id) redirect("/demo");
  await startSession(id);
  redirect("/intro");
}

export async function resetAction() {
  if (!demoModeOn()) redirect("/");
  await resetDemo();
  redirect("/demo?reset=1");
}
