import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, RotateCw, Search, X } from "lucide-react";
import { useApp } from "../lib/store";
import { api } from "../lib/bridge";
import { cleanName } from "../lib/format";
import { ACHIEVEMENTS, TIER_NAME, byAchId, showcase } from "../lib/achievements";
import { getPlayer, listConstellation } from "../lib/constellation";
import { LnPage } from "../components/LnPage";
import { Toggle, Skeleton } from "../components/ui";
import { Badge3D } from "../components/achievements/Badge3D";
import "../components/achievements/achievements.css";
import "../components/constellation/constellation.css";

// Browser dev build only: a saved mock directory so the page can be looked at without real players.
const devMock = () => { if (!import.meta.env.DEV) return null; try { return JSON.parse(localStorage.getItem("moony:devConstellation") || "null"); } catch { return null; } };

// Names and headshots come from Roblox by id, 100 at a time; the directory itself never stores them.
async function withNames(players) {
  const need = players.filter((p) => !p.name).map((p) => p.id);
  const found = need.length ? await api("usersBrief", need).catch(() => []) : [];
  const by = Object.fromEntries(found.map((u) => [u.id, u]));
  return players.map((p) => ({ ...p, ...(by[p.id] || {}) })).filter((p) => p.name); // banned or deleted accounts drop out
}

export function OptIn({ compact = false }) {
  const { settings, updateSettings, activeAccount } = useApp();
  const on = !!settings.constellation;
  return (
    <div className={"cst-opt" + (on ? " on" : "") + (compact ? " compact" : "")}>
      <div className="cst-opt-row">
        <div><b>Show me in Constellation</b><small>{activeAccount ? `Other Moony players see ${activeAccount.displayName}, your badges and when you joined.` : "Sign in first, so Constellation knows which Roblox account is yours."}</small></div>
        <Toggle checked={on} onChange={(v) => { if (v && !activeAccount) return; updateSettings({ constellation: v }); }} label="Show me in Constellation" />
      </div>
      {on && (
        <div className="cst-opt-row sub">
          <div><b>Show my top game</b><small>The game you've played most through Moony.</small></div>
          <Toggle checked={!!settings.constellationTopGame} onChange={(v) => updateSettings({ constellationTopGame: v })} label="Show my top game" />
        </div>
      )}
      {!compact && <p className="cst-opt-note">Never shared: playtime, servers, friends, settings or anything about your PC. Turn this off and you're removed straight away.</p>}
    </div>
  );
}

// Roles come only from the worker (it keeps the list), so nobody can give themselves one from the app.
// Pinned in this order. Unknown roles from the worker still show, as a plain pill without an effect.
const ROLE_LIST = [
  ["founder", "Founder", "Founder of Moony"], ["developer", "Developer", "Moony developer"],
  ["staff", "Staff", "Moony staff"], ["moderator", "Moderator", "Moony moderator"], ["partner", "Partner", "Moony partner"],
  ["creator", "Creator", "Moony creator"], ["supporter", "Supporter", "Supports Moony"], ["booster", "Server booster", "Boosts the Moony Discord"],
  ["og", "OG", "One of the first Moony players"], ["tester", "Early tester", "Tested Moony early"],
];
const ROLE = Object.fromEntries(ROLE_LIST.map(([id, label, title], i) => [id, { label, title, rank: ROLE_LIST.length - i }]));
const roleId = (p) => (typeof p?.role === "string" && /^[a-z0-9_-]{1,24}$/.test(p.role) ? p.role : null);
const roleOf = (p) => (ROLE[roleId(p)] ? roleId(p) : null);
const rankOf = (p) => ROLE[roleOf(p)]?.rank || 0;
const pinRoles = (list) => [...list].sort((a, b) => rankOf(b) - rankOf(a));
const roleClass = (p) => (roleOf(p) ? ` cst-roled cst-${roleOf(p)}` : roleId(p) ? " cst-plainrole" : "");
const RolePill = ({ p }) => {
  const id = roleId(p);
  if (!id) return null;
  const r = ROLE[id] || { label: id.charAt(0).toUpperCase() + id.slice(1).replace(/[-_]/g, " "), title: id };
  return <span className="cst-role" title={r.title}>{r.label}</span>;
};

function PlayerCard({ p, onOpen }) {
  const top = showcase(p.top || p.achievements || []).slice(0, 3).map((id) => byAchId[id]).filter(Boolean);
  return (
    <button className={"cst-card" + roleClass(p)} onClick={() => onOpen(p)}>
      <span className="cst-av">{p.avatar ? <img src={p.avatar} alt="" loading="lazy" /> : null}</span>
      <span className="cst-who"><b className={roleOf(p) ? "cst-shimmer" : undefined}>{p.displayName || p.name}</b><small>@{p.name}</small><RolePill p={p} /></span>
      <span className="cst-card-foot">
        <span className="cst-mini">{top.length ? top.map((a) => <Badge3D key={a.id} a={a} size={28} />) : <em>No badges yet</em>}</span>
        <span className="cst-count"><b>{p.count}</b> / {ACHIEVEMENTS.length}</span>
      </span>
    </button>
  );
}

function ProfileSheet({ seed, onClose }) {
  const { openGame } = useApp();
  const [p, setP] = useState(seed);
  useEffect(() => {
    if (seed.achievements) return;
    let live = true;
    getPlayer(seed.id).then((x) => live && setP((o) => ({ ...o, ...x })), () => {});
    return () => { live = false; };
  }, [seed]);
  useEffect(() => { const k = (e) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const got = new Set(p.achievements || []);
  const since = p.since ? new Date(`${p.since}T12:00:00`).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : null;
  // Portalled to the app frame: the page itself animates with a transform, which would trap a fixed sheet inside it.
  return createPortal(
    <div className="cst-scrim" onClick={onClose}>
      <aside className={"cst-sheet" + roleClass(p)} role="dialog" aria-modal="true" aria-label={`${p.displayName || p.name} in Constellation`} onClick={(e) => e.stopPropagation()}>
        <button className="cst-close mr-ic" onClick={onClose} aria-label="Close"><X size={16} /></button>
        <header className="cst-sheet-head">
          <span className="cst-av big">{p.avatar ? <img src={p.avatar} alt="" /> : null}</span>
          <div>
            <h2 className={roleOf(p) ? "cst-shimmer" : undefined}>{p.displayName || p.name}</h2>
            <RolePill p={p} />
            <small>@{p.name}{since ? ` · On Moony since ${since}` : ""}</small>
          </div>
        </header>
        <div className="cst-sheet-stats">
          <div><b>{got.size}</b><small>of {ACHIEVEMENTS.length} badges</small></div>
          {["moon", "gold", "silver"].map((t) => <div key={t}><b>{ACHIEVEMENTS.filter((a) => a.tier === t && got.has(a.id)).length}</b><small>{TIER_NAME[t]}</small></div>)}
        </div>
        {p.topGame && (
          <button className="cst-top" onClick={() => { onClose(); openGame({ universeId: p.topGame.universeId, placeId: p.topGame.placeId, name: p.topGame.name }); }}>
            <small>Top game</small><b>{cleanName(p.topGame.name)}</b>
          </button>
        )}
        <h3>Badges</h3>
        {!p.achievements ? <div className="cst-shelf">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} h={86} r={14} />)}</div> : (
          <div className="cst-shelf">
            {ACHIEVEMENTS.map((a) => (
              <div key={a.id} className={"cst-slot" + (got.has(a.id) ? "" : " off")} title={got.has(a.id) ? `${a.name}: ${a.text}` : "Not unlocked yet"}>
                <Badge3D a={a} size={52} locked={!got.has(a.id)} />
                <small>{got.has(a.id) ? a.name : ""}</small>
              </div>
            ))}
          </div>
        )}
        <a className="mr-btn cst-roblox" href={`https://www.roblox.com/users/${p.id}/profile`} target="_blank" rel="noreferrer"><ExternalLink size={15} /> View on Roblox</a>
      </aside>
    </div>,
    document.querySelector(".frame") || document.body,
  );
}

export default function Constellation() {
  const { settings } = useApp();
  const [sort, setSort] = useState("most");
  const [st, setSt] = useState({ status: "loading", players: [], next: null, total: 0 });
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);
  const [lookup, setLookup] = useState(null); // { status, text }

  const load = useCallback(async (cursor = "") => {
    const mock = devMock();
    if (mock) { const named = await withNames(mock); setSt({ status: "ready", players: pinRoles(named), next: null, total: named.length }); return; }
    try {
      const r = await listConstellation(cursor, sort);
      const named = await withNames(r.players || []);
      setSt((o) => ({ status: "ready", players: pinRoles(cursor ? [...o.players, ...named] : named), next: r.next, total: r.total }));
    } catch (e) { setSt((o) => ({ ...o, status: "error", error: e?.status ? e.message : null })); } // network errors ("Failed to fetch") get the friendly line
  }, [sort]);
  useEffect(() => { setSt({ status: "loading", players: [], next: null, total: 0 }); load(); }, [load, settings.constellation]);

  const term = q.trim().toLowerCase().replace(/^@/, "");
  const shown = useMemo(() => (term ? st.players.filter((p) => p.name?.toLowerCase().includes(term) || p.displayName?.toLowerCase().includes(term)) : st.players), [st.players, term]);

  // Not on the loaded pages: ask Roblox who that username is, then whether they're in Constellation.
  const findExact = async (e) => {
    e.preventDefault();
    if (!term || shown.length) return;
    setLookup({ status: "loading" });
    try {
      const u = await api("lookupUser", term);
      const p = await getPlayer(u.id);
      setLookup(null); setOpen({ ...p, name: u.name, displayName: u.displayName, avatar: u.avatar });
    } catch (err) { setLookup({ status: "none", text: err.status === 404 ? `${term} isn't in Constellation.` : `No Roblox player called ${term}.` }); }
  };

  return (
    <LnPage title="Constellation" sub="Other Moony players, and the badges they've earned." className="cst-page"
      actions={<form className="cst-search" onSubmit={findExact} role="search">
        <Search size={15} />
        <input value={q} onChange={(e) => { setQ(e.target.value); setLookup(null); }} placeholder="Find a username" aria-label="Find a player by username" />
        {q && <button type="button" onClick={() => { setQ(""); setLookup(null); }} aria-label="Clear"><X size={13} /></button>}
      </form>}
      tabs={<div className="dx2-sorts" role="tablist" aria-label="Order">
        {[["most", "Most badges"], ["new", "Newest"]].map(([id, label]) => <button key={id} role="tab" aria-selected={sort === id} className={sort === id ? "on" : ""} onClick={() => setSort(id)}>{label}</button>)}
      </div>}>
      <OptIn />
      {st.status === "loading" ? (
        <div className="cst-grid">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} h={150} r={18} />)}</div>
      ) : st.status === "error" && !st.players.length ? (
        <div className="cst-empty" role="alert"><Sky /><b>Couldn't reach Constellation</b><small>{st.error || "Check your connection, then try again."}</small><button className="mr-btn2 cst-retry" onClick={() => { setSt({ status: "loading", players: [], next: null, total: 0 }); load(); }}><RotateCw size={14} /> Try again</button></div>
      ) : !st.players.length ? (
        <div className="cst-empty"><Sky /><b>Nobody's up here yet</b><small>Turn on "Show me in Constellation" above and you'll be the first star.</small></div>
      ) : (
        <>
          <p className="cst-total">{term ? `${shown.length} of ${st.players.length} shown` : `${st.total} ${st.total === 1 ? "player" : "players"}`}</p>
          {shown.length ? <div className="cst-grid">{shown.map((p) => <PlayerCard key={p.id} p={p} onOpen={setOpen} />)}</div>
            : <div className="cst-empty small"><b>{lookup?.status === "loading" ? "Looking…" : lookup?.text || `No one here matches "${q.trim()}".`}</b>{!lookup && <small>Press Enter to look up that exact username.</small>}</div>}
          {st.next && !term && <button className="btn ghost load-more" onClick={() => load(st.next)}>Show more</button>}
        </>
      )}
      {open && <ProfileSheet seed={open} onClose={() => setOpen(null)} />}
    </LnPage>
  );
}

// A few drawn stars joined by lines, for the empty state.
function Sky() {
  const pts = [[18, 52], [46, 22], [82, 38], [112, 14], [140, 46], [104, 70]];
  return (
    <svg className="cst-sky" viewBox="0 0 160 84" aria-hidden>
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="1" />
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 3 ? 3.2 : 2} fill="currentColor" />)}
    </svg>
  );
}
