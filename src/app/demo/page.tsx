import { notFound } from "next/navigation";
import { t } from "@/lib/i18n";
import { currentUser } from "@/lib/auth";
import { DEMO_INVITE, DEMO_POOL, PERSONAS, demoModeOn, demoUserId } from "@/lib/seed";
import { providerName } from "@/lib/ai";
import { explainCandidate } from "@/lib/discovery";
import { listPoolUsers, getUser } from "@/lib/users";
import { observationStats } from "@/lib/rooms";
import { loginAsAction, resetAction } from "./actions";

export default async function DemoPage({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  if (!demoModeOn()) notFound();
  const d = t.demo;
  const { reset } = await searchParams;
  const me = await currentUser();
  const stats = observationStats();
  const others = me && me.poolId === DEMO_POOL ? listPoolUsers(DEMO_POOL).filter((u) => u.id !== me.id) : [];
  return (
    <>
      <p className="eyebrow">DEMO</p>
      <h1>{d.title}</h1>
      <p className="lead">{d.lead}</p>
      {reset && <p className="notice" role="status">{d.resetDone}</p>}
      <p className="muted">
        {d.provider}：{providerName() === "demo" ? d.providerDemo : d.providerAnthropic}　／　招待コード：{DEMO_INVITE}
      </p>

      <hr className="rule" />
      <h2>{d.members}</h2>
      {PERSONAS.map((p) => {
        const u = getUser(demoUserId(p.key) ?? "");
        return (
          <div className="persona" key={p.key}>
            <div className="inline" style={{ justifyContent: "space-between" }}>
              <strong style={{ fontFamily: "var(--mincho)", fontSize: 18 }}>
                {p.nickname}
                <span className="muted">（{p.age}・{p.intents.map((i) => t.common.intent[i]).join("/")}）</span>
              </strong>
              <form action={loginAsAction}>
                <input type="hidden" name="key" value={p.key} />
                <button className="btn ghost" style={{ minHeight: 40, padding: "6px 16px", fontSize: 14 }} type="submit" data-persona={p.key}>
                  {d.login}
                </button>
              </form>
            </div>
            <span className="hint">{p.role}{u?.currentVersionId ? "" : "（未承認）"}</span>
          </div>
        );
      })}

      {me && others.length > 0 && (
        <>
          <hr className="rule" />
          <h2>{d.explain}</h2>
          <p className="muted">{me.nickname}</p>
          <table className="demo-table">
            <tbody>
              {others.map((o) => {
                const r = explainCandidate(me, o);
                return (
                  <tr key={o.id} data-candidate={o.demoKey ?? o.id}>
                    <td>{o.nickname}</td>
                    <td data-reason={r ?? "eligible"}>{d.reasons[r ?? "eligible"]}</td>
                  </tr>
                );
              })}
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
        </tbody>
      </table>

      <hr className="rule" />
      <form action={resetAction}>
        <button className="btn ghost block" type="submit">{d.reset}</button>
      </form>
    </>
  );
}
