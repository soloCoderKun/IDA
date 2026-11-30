import { notFound } from "next/navigation";
import { getT } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n";
import { currentUser } from "@/lib/auth";
import { DEMO_INVITE, DEMO_POOL, PERSONAS, demoModeOn } from "@/lib/seed";
import { providerName } from "@/lib/ai";
import { explainWith, loadPoolContext } from "@/lib/discovery";
import { observationStats } from "@/lib/rooms";
import { spendSummary } from "@/lib/ai/budget";
import { loginAsAction, resetAction } from "./actions";

export default async function DemoPage({ searchParams }: { searchParams: Promise<{ reset?: string; expired?: string }> }) {
  const t = await getT();
  if (!demoModeOn()) notFound();
  const d = t.demo;
  const { reset, expired } = await searchParams;
  const me = await currentUser();
  const stats = await observationStats();
  const spend = await spendSummary();
  // プール全体を数回のクエリでまとめて読む（D1 の 1 リクエストあたりのクエリ数を抑える）
  const ctx = await loadPoolContext(DEMO_POOL);
  const explained =
    me && me.poolId === DEMO_POOL ? ctx.users.filter((o) => o.id !== me.id).map((o) => ({ o, r: explainWith(ctx, me, o) })) : [];
  const personas = PERSONAS.map((p) => ({ p, u: ctx.users.find((x) => x.demoKey === p.key) }));
  return (
    <>
      <p className="eyebrow">DEMO</p>
      <h1>{d.title}</h1>
      <p className="lead">{d.lead}</p>
      {reset && <p className="notice" role="status">{d.resetDone}</p>}
      {expired && <p className="notice" role="status">{d.expired}</p>}
      <p className="muted">
        {d.provider}: {{ demo: d.providerDemo, anthropic: d.providerAnthropic, openai: d.providerOpenAI }[providerName()]} / {fmt(d.inviteCode, { code: DEMO_INVITE })}
      </p>

      <hr className="rule" />
      <h2>{d.members}</h2>
      {personas.map(({ p, u }) => (
        <div className="persona" key={p.key}>
          <div className="inline" style={{ justifyContent: "space-between" }}>
            <strong style={{ fontFamily: "var(--mincho)", fontSize: 18 }}>
              {p.nickname}
              <span className="muted">{fmt(d.personaMeta, { age: p.age, intents: p.intents.map((i) => t.common.intent[i]).join("/") })}</span>
            </strong>
            <form action={loginAsAction}>
              <input type="hidden" name="key" value={p.key} />
              <button className="btn ghost small" type="submit" data-persona={p.key}>
                {d.login}
              </button>
            </form>
          </div>
          <span className="hint">
            {p.role}
            {u?.currentVersionId ? "" : d.notApproved}
          </span>
        </div>
      ))}

      {me && explained.length > 0 && (
        <>
          <hr className="rule" />
          <h2>{d.explain}</h2>
          <p className="muted">{me.nickname}</p>
          <table className="demo-table">
            <tbody>
              {explained.map(({ o, r }) => (
                <tr key={o.id} data-candidate={o.demoKey ?? o.id}>
                  <td>{o.nickname}</td>
                  <td data-reason={r ?? "eligible"}>{d.reasons[r ?? "eligible"]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <hr className="rule" />
      <h2>{d.observe}</h2>
      <table className="demo-table" data-testid="observation">
        <tbody>
          <tr><th>{d.rooms}</th><td data-k="rooms">{stats.rooms}</td></tr>
          <tr><th>{d.firstSent}</th><td data-k="firstSent">{stats.firstSent}</td></tr>
          <tr><th>{d.replied}</th><td data-k="replied">{stats.replied}</td></tr>
          <tr>
            <th>{d.aiSpend}</th>
            <td data-k="spend">
              ${spend.todayUsd.toFixed(3)} / ${spend.config.daily} ({spend.todayCalls} calls · {spend.day}) · IP ${spend.config.perIpDaily}/day
              {spend.config.total > 0 ? ` · total $${spend.totalUsd.toFixed(2)} / $${spend.config.total}` : ""}
            </td>
          </tr>
          <tr>
            <th>{d.reflections}</th>
            <td data-k="reflections">
              {(["again", "slow", "done"] as const).map((k) => `${t.room.reflect.options[k]} ${stats.reflections[k]}`).join(" / ")}
            </td>
          </tr>
        </tbody>
      </table>

      <hr className="rule" />
      <form action={resetAction}>
        <button className="btn ghost block" type="submit">{d.reset}</button>
      </form>
    </>
  );
}
