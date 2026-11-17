"use client";
import Link from "next/link";
import { t } from "@/lib/i18n";

// 予期しないエラーでも、素の「Application error」ではなく落ち着いた案内を出す
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="state">
      <h1>{t.errorPage.title}</h1>
      <p>{t.errorPage.body}</p>
      <div className="actions">
        <button className="btn block" onClick={() => reset()}>{t.errorPage.retry}</button>
        <Link className="btn ghost block" href="/">{t.errorPage.home}</Link>
      </div>
    </section>
  );
}
