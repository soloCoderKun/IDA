"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { normalizeDraft, saveDraft, type DraftItem } from "@/lib/profile";

export async function saveDraftAction(form: FormData) {
  const user = await requireUser();
  const items: DraftItem[] = [
    ...form.getAll("topic").map((v) => ({ kind: "topic" as const, text: String(v) })),
    { kind: "interests", text: String(form.get("interests") ?? "") },
    { kind: "about", text: String(form.get("about") ?? "") },
  ];
  const { items: clean, error } = normalizeDraft(items);
  // 入力途中の内容は失わないよう、エラーでも下書きとして残す
  saveDraft(user.id, error ? items.filter((i) => i.text.trim()) : clean);
  if (error) redirect(`/profile/edit?error=${error}`);
  redirect("/profile/review");
}
