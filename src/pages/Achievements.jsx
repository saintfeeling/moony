import { LnPage } from "../components/LnPage";
import { Badge3D } from "../components/achievements/Badge3D";
import { useAchievements } from "../components/achievements/Watcher";
import { TIERS, TIER_NAME, showcase, byAchId } from "../lib/achievements";
import "../components/achievements/achievements.css";

const fmt = (n) => (n >= 10 || Number.isInteger(n) ? Math.floor(n).toLocaleString() : n.toFixed(1));
const ROW_TEXT = { bronze: "First steps", silver: "Getting into it", gold: "Proper dedication", moon: "Very few get here" };

export function BadgeCard({ a, unlockedAt }) {
  const locked = !unlockedAt && !a.done;
  return (
    <div className={"ach-card" + (locked ? " locked" : "")} title={a.text}>
      <Badge3D a={a} size={76} locked={locked} />
      <b>{a.name}</b>
      <small>{a.text}</small>
      {locked ? (
        <span className="ach-bar" aria-label={`${fmt(a.have)} of ${a.goal}`}>
          <i><i style={{ width: `${Math.round(a.progress * 100)}%` }} /></i>
          <span>{fmt(a.have)} / {a.goal}</span>
        </span>
      ) : unlockedAt ? <time>{new Date(unlockedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</time> : null}
    </div>
  );
}

export default function Achievements() {
  const { list, saved } = useAchievements();
  const got = list.filter((a) => saved[a.id] || a.done);
  const best = showcase(got.map((a) => a.id), saved).slice(0, 3).map((id) => byAchId[id]);
  const next = list.filter((a) => !saved[a.id] && !a.done).sort((x, y) => y.progress - x.progress)[0];
  return (
    <LnPage title="Achievements" sub="Badges you earn by playing through Moony. Only what Moony saw counts." className="ach-page">
      <section className="ach-hero">
        <div className="ach-hero-badges">
          {best.length ? best.map((a) => <Badge3D key={a.id} a={a} size={92} />) : <Badge3D a={list[0]} size={92} locked />}
        </div>
        <div className="ach-hero-tx">
          <h2>{got.length}<small>of {list.length} unlocked</small></h2>
          <p>{next ? `Closest next: ${next.name}. ${next.text} (${fmt(next.have)} of ${next.goal}).` : "Every badge is yours. That's the whole sky."}</p>
          <div className="ach-tiers">
            {TIERS.map((t) => <span key={t} className={"t-" + t}><i /><b>{got.filter((a) => a.tier === t).length}</b> {TIER_NAME[t]}</span>)}
          </div>
        </div>
      </section>
      <div className="ach-shelf">
        {TIERS.map((t) => {
          const row = list.filter((a) => a.tier === t);
          return (
            <section key={t} className="ach-row">
              <h3>{TIER_NAME[t]} <small>{ROW_TEXT[t]} · {row.filter((a) => saved[a.id] || a.done).length} of {row.length}</small></h3>
              <div className="ach-grid">{row.map((a) => <BadgeCard key={a.id} a={a} unlockedAt={saved[a.id]} />)}</div>
            </section>
          );
        })}
      </div>
    </LnPage>
  );
}
