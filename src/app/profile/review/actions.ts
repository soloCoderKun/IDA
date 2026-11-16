"use server";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { requireUser } from "@/lib/auth";
import { approveDraft } from "@/lib/profile";
import { runDiscovery } from "@/lib/discovery";
import { run } from "@/lib/db";

export async function approveAction() {
  const user = await requireUser();
  const res = approveDraft(user.id);
  if ("error" in res) redirect(`/profile/edit?error=${res.error === "noDraft" ? "minTopics" : res.error}`);
  // 承認後の下書きは不要（次に編集するときは承認済みの内容から始める）
  run("DELETE FROM profile_drafts WHERE user_id = ?", user.id);
  after(() => runDiscovery(user.id).catch(() => undefined));
  redirect("/intro");
}
