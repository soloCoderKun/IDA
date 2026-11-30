import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n/server";
import { currentUser } from "@/lib/auth";
import { getCurrentItems, getDraft, type DraftItem } from "@/lib/profile";
import { EditForm } from "./EditForm";

export default async function EditPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const t = await getT();
  const user = await currentUser();
  if (!user) redirect("/join");
  const { error } = await searchParams;
  const source: DraftItem[] = (await getDraft(user.id)) ?? (await getCurrentItems(user.id)).map((i) => ({ kind: i.kind, text: i.text }));
  const topics = source.filter((i) => i.kind === "topic").map((i) => i.text);
  const msg = error ? (t.edit as unknown as Record<string, string>)[error] : null;
  return (
    <>
      <p className="eyebrow">STEP 1 / 2</p>
      <h1>{t.edit.title}</h1>
      <p className="lead">{t.edit.lead}</p>
      <hr className="rule" />
      {msg && <p className="error" role="alert">{msg}</p>}
      <EditForm
        topics={[topics[0] ?? "", topics[1] ?? "", topics[2] ?? ""]}
        interests={source.find((i) => i.kind === "interests")?.text ?? ""}
        about={source.find((i) => i.kind === "about")?.text ?? ""}
      />
    </>
  );
}
