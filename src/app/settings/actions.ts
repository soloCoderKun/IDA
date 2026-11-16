"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { endSession, requireUser } from "@/lib/auth";
import { setDiscovery, withdrawProfile } from "@/lib/profile";

export async function pauseAction() {
  const u = await requireUser();
  await setDiscovery(u.id, false);
  revalidatePath("/settings");
}
export async function resumeAction() {
  const u = await requireUser();
  await setDiscovery(u.id, true);
  redirect("/intro");
}
export async function withdrawAction() {
  const u = await requireUser();
  await withdrawProfile(u.id);
  revalidatePath("/settings");
}
export async function logoutAction() {
  await endSession();
  redirect("/");
}
