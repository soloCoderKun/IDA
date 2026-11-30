import Link from "next/link";
import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n/server";
import { currentUser } from "@/lib/auth";
import { getCurrentItems, getDraft, normalizeDraft } from "@/lib/profile";
import { approveAction } from "./actions";

export default async function ReviewPage() {
  const t = await getT();
  const kindLabel = (k: string, i: number) =>
    k === "topic" ? `${t.review.topics} ${i + 1}` : k === "interests" ? t.edit.interests : t.edit.about;
  const user = await currentUser();
  if (!user) redirect("/join");
  const draft = await getDraft(user.id);
  const current = await getCurrentItems(user.id);
  if (!draft && !current.length) redirect("/profile/edit");
  const items = draft ? normalizeDraft(draft).items : current;
  const isDraft = !!draft;
  return (
    <>
      <p className="eyebrow">STEP 2 / 2</p>
      <h1>{t.review.title}</h1>
      <p className="lead">{isDraft ? t.review.lead : t.review.current}</p>
      <ul className="items sheet" style={{ marginTop: 24 }}>
        {items.map((it, i) => (
          <li key={i}>
            <small>{kindLabel(it.kind, i)}</small>
            {it.text}
          </li>
        ))}
      </ul>
      <section className="scope" aria-labelledby="scope-title">
        <h3 id="scope-title">{t.review.scopeTitle}</h3>
        <ol>
          {t.review.scope.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p className="hint" style={{ margin: 0 }}>{t.review.scopeNote}</p>
      </section>
      <div className="actions">
        {isDraft && (
          <form action={approveAction}>
            <button className="btn block" type="submit">{t.review.approve}</button>
          </form>
        )}
        <Link className="btn ghost block" href="/profile/edit">
          {t.review.edit}
        </Link>
      </div>
    </>
  );
}
