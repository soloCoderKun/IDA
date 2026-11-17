"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { answerQuestion, closeQuestion, passQuestion, postQuestion, talkFromAnswer } from "@/lib/questions";

export async function postAction(form: FormData) {
  const u = await requireUser();
  const r = await postQuestion(u.id, String(form.get("text") ?? ""));
  redirect("error" in r ? `/questions?error=${r.error}` : "/questions?posted=1");
}

export async function closeAction() {
  const u = await requireUser();
  await closeQuestion(u.id);
  redirect("/questions");
}

export async function answerAction(form: FormData) {
  const u = await requireUser();
  const qid = String(form.get("questionId") ?? "");
  if (form.get("intent") === "pass") {
    await passQuestion(u.id, qid);
    redirect("/questions");
  }
  const r = await answerQuestion(u.id, qid, String(form.get("answer") ?? ""), form.get("openToTalk") === "on");
  const map = { empty: "answerEmpty", tooLong: "answerTooLong", unsafe: "answerUnsafe", closed: "answerClosed", notFound: "answerClosed" } as const;
  redirect(r === true ? "/questions?answered=1" : `/questions?error=${map[r]}`);
}

export async function talkAction(form: FormData) {
  const u = await requireUser();
  const r = await talkFromAnswer(u.id, String(form.get("questionId") ?? ""), String(form.get("answererId") ?? ""));
  redirect(r.kind === "opened" ? `/rooms/${r.roomId}` : "/questions?error=talkUnavailable");
}
