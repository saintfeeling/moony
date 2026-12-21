import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, Gauge, Minus, Sparkles, Square, Users, Wifi, X } from "lucide-react";
import { useApp } from "../../lib/store";
import { win } from "../../lib/bridge";
import { BG_STYLES, bgGradient } from "../../lib/themes";
import { REGIONS } from "../../lib/regions";
import { REGION_PROBES, rankRegions, timeRegion } from "../../lib/netcheck";
import { Logo } from "../Logo";
import "./setup.css";

// First run: Moony talks you through sign-in, a look, your games and what to tune. Shows once for everyone (settings.setupV1Done, so people who finished the old tour see it too);
// Settings > Updates has "Run setup again", which clears the flag.

const MONO = { bg: "#09090b", ac: "#ffffff", ac2: "#a1a1aa" };
const LOOKS = [["auto", "Plain", "Clean graphite, the default"], ...BG_STYLES.filter(([id]) => id !== "none")];
const STEPS = ["hi", "account", "look", "games", "focus", "stars", "done"];

// Fastest region by real round trips (first probe of each region, in parallel); null if nothing answered.
async function measureRegion() {
  const entries = await Promise.all(Object.entries(REGION_PROBES).map(async ([r, dcs]) => [r, await timeRegion(dcs[0], 3).catch(() => null)]));
  return rankRegions(Object.fromEntries(entries))[0]?.value || null;
}

// Fallback guess at the nearest region from the PC's time zone, used until (or if) the measurement answers.
function guessRegion() {
  const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; } })();
  if (/^(Australia|Pacific)\//.test(tz)) return "oce";
  if (/^America\/(Sao_Paulo|Argentina|Santiago|Bogota|Lima|Caracas|Montevideo|La_Paz|Asuncion|Guayaquil)/.test(tz)) return "sa";
  if (/^America\//.test(tz)) return "na";
  if (/^Asia\//.test(tz)) return "asia";
  return "eu";
}
const regionName = (v) => REGIONS.find((r) => r.value === v)?.label || v;

// Each focus turns on real settings. Every one is listed as its own switch so it can be unticked first.
const FOCUS = [
  { id: "fps", icon: Gauge, title: "More FPS", text: "Give Roblox the most of your PC", items: [
    { key: "boost", title: "Boost mode", text: "High CPU priority and the High performance power plan while you play" },
    { key: "lite", title: "Lightweight mode while playing", text: "Moony hides to the tray and frees its memory during a game" },
  ] },
  { id: "ping", icon: Wifi, title: "Lower ping", text: "Join servers close to you", items: [
    { key: "regionLock", title: "Region lock", text: "Play looks for a server in this region first", region: true },
  ] },
  { id: "friends", icon: Users, title: "Playing with friends", text: "Know when they're on", items: [
    { key: "alertsInGame", title: "Friend joins a game", text: "A Windows notification you can click to join them" },
    { key: "alertsOnline", title: "Friend comes online", text: "A Windows notification when a friend signs in" },
    { key: "friendAlerts", title: "Pop-ups in Moony", text: "A small card in the app when a friend starts playing" },
  ] },
  { id: "discover", icon: Sparkles, title: "Finding new games", text: "Something new each time", items: [
    { key: "startPage", title: "Open on Discover", text: "Moony starts on the page with charts and genres", value: "discover" },
  ] },
];

const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// Types a line out one letter at a time. Instant when motion is reduced.
function useTyped(text, still) {
  const [n, setN] = useState(still ? text.length : 0);
  useEffect(() => {
    if (still) { setN(text.length); return; }
    setN(0);
    let i = 0;
    const t = setInterval(() => { i += 1; setN(i); if (i >= text.length) clearInterval(t); }, 26);
    return () => clearInterval(t);
  }, [text, still]);
  return [text.slice(0, n), n >= text.length];
}

function Line({ text, still, sub }) {
  const [shown, done] = useTyped(text, still);
  return (
    <div className={"su-say" + (done ? " done" : "")}>
      <h1 aria-label={text}><span className="su-ghost" aria-hidden>{text}</span><span className="su-typed" aria-hidden>{shown}<i className="su-caret" /></span></h1>
      {sub && <p>{sub}</p>}
    </div>
  );
}

// Arrow keys move between the answer buttons of a step, in reading order.
function arrowNav(e) {
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
  const list = [...e.currentTarget.querySelectorAll("[data-opt]")];
  const i = list.indexOf(document.activeElement);
  if (i < 0) return;
  e.preventDefault();
  const me = list[i].getBoundingClientRect();
  let next;
  if (e.key === "ArrowLeft") next = list[i - 1];
  else if (e.key === "ArrowRight") next = list[i + 1];
  else {
    const down = e.key === "ArrowDown";
    const cands = list.filter((el) => { const r = el.getBoundingClientRect(); return down ? r.top > me.top + 4 : r.top < me.top - 4; });
    next = cands.sort((a, b) => {
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return Math.abs(ra.top - me.top) - Math.abs(rb.top - me.top) || Math.abs(ra.left - me.left) - Math.abs(rb.left - me.left);
    })[0];
  }
  next?.focus();
}

function WindowBar() {
  const { settings } = useApp();
  const [max, setMax] = useState(false);
  useEffect(() => { if (!win) return; win.isMaximized().then(setMax); return win.onMaximized(setMax); }, []);
  return (
    <header className="su-bar" data-tauri-drag-region onDoubleClick={(e) => e.target === e.currentTarget && win?.toggleMaximize()}>
      {win && (
        <div className="su-wc">
          <button onClick={() => win.minimize()} aria-label="Minimize"><Minus size={15} /></button>
          <button onClick={() => win.toggleMaximize()} aria-label={max ? "Restore" : "Maximize"}>{max ? <Copy size={12} style={{ transform: "scaleX(-1)" }} /> : <Square size={12} />}</button>
          <button className="close" onClick={() => (settings.closeToTray && win.hide ? win.hide() : win.close())} aria-label="Close"><X size={16} /></button>
        </div>
      )}
    </header>
  );
}

export function Setup() {
  const { settings } = useApp();
  if (settings.setupV1Done && settings.tourDone !== false) return null;
  return <SetupFlow />;
}

function SetupFlow() {
  const { settings, updateSettings, setPage, launchAs, signIn, sorts, recent, isFavorite, toggleFavorite } = useApp();
  const still = !!settings.reduceMotion || reduced();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [leaving, setLeaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [focus, setFocus] = useState([]);
  const [region, setRegion] = useState(() => (settings.regionLock && settings.regionLock !== "any" ? settings.regionLock : guessRegion()));
  const [off, setOff] = useState({}); // settings the user unticked
  const regionPicked = useRef(false);
  useEffect(() => {
    if (settings.regionLock && settings.regionLock !== "any") return;
    let live = true;
    measureRegion().then((r) => { if (live && r && !regionPicked.current) setRegion(r); });
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const stageRef = useRef(null);
  const id = STEPS[step];

  const go = (to) => { setDir(to > step ? 1 : -1); setStep(Math.max(0, Math.min(STEPS.length - 1, to))); };
  const finish = (applyFocus) => {
    if (leaving) return;
    if (applyFocus) applyChoices();
    setLeaving(true);
    setPage("home");
    setTimeout(() => updateSettings({ tourDone: true, setupV1Done: true }), still ? 0 : 520);
  };
  const applyChoices = () => {
    const patch = {};
    for (const f of FOCUS) if (focus.includes(f.id)) for (const it of f.items) {
      if (off[it.key]) continue;
      patch[it.key] = it.region ? region : it.value ?? true;
    }
    if (Object.keys(patch).length) updateSettings(patch);
  };

  // Put focus on the first answer (or the main button) whenever a step comes in.
  useEffect(() => {
    const t = setTimeout(() => {
      const el = stageRef.current?.querySelector("[data-autofocus]") || stageRef.current?.querySelector("[data-opt]");
      el?.focus({ preventScroll: true });
    }, still ? 0 : 420);
    return () => clearTimeout(t);
  }, [step, still]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      if (step > 0) go(step - 1);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  const games = useMemo(() => {
    const all = [...(launchAs ? recent.slice(0, 6) : []), ...(sorts.data || []).flatMap((x) => x.games || [])];
    return [...new Map(all.filter((g) => g?.universeId).map((g) => [g.universeId, g])).values()].slice(0, 14);
  }, [sorts.data, recent, launchAs]);
  const picked = games.filter((g) => isFavorite(g.universeId)).length;
  const first = launchAs?.displayName?.split(" ")[0];

  const doSignIn = async () => {
    setBusy(true);
    try { const u = await signIn(); if (u) go(2); } finally { setBusy(false); }
  };

  const toggleFocus = (fid) => setFocus((f) => (f.includes(fid) ? f.filter((x) => x !== fid) : [...f, fid]));
  const chosen = FOCUS.filter((f) => focus.includes(f.id));
  const onCount = chosen.reduce((n, f) => n + f.items.filter((it) => !off[it.key]).length, 0);

  let body, primary;
  if (id === "hi") {
    body = <Line still={still} text="Hey, I'm Moony. Let's set things up for you." sub="A few quick questions and the launcher is yours. It takes about a minute." />;
    primary = { label: "Let's go", onClick: () => go(1) };
  } else if (id === "account") {
    body = (
      <>
        <Line still={still} text={launchAs ? `You're signed in as ${launchAs.displayName}.` : "Want to sign in with your Roblox account?"} sub={launchAs ? "Nice. Friends, favourites and joining all work with this account." : "You sign in on Roblox's own page, so Moony never sees your password."} />
        <div className="su-ans su-acct" onKeyDown={arrowNav}>
          {launchAs ? (
            <div className="su-me"><img src={launchAs.avatar} alt="" /><span><b>{launchAs.displayName}</b><small>@{launchAs.name}</small></span><Check size={20} /></div>
          ) : (
            <>
              <button data-opt data-autofocus className="su-big" onClick={doSignIn} disabled={busy}>
                <span className="su-big-ic"><Logo size={22} /></span>
                <span><b>{busy ? "Waiting for Roblox…" : "Sign in with Roblox"}</b><small>Join friends and keep your favourites</small></span>
                <ArrowRight size={18} />
              </button>
              <button data-opt className="su-big quiet" onClick={() => go(2)}>
                <span><b>Later</b><small>You can sign in from Accounts any time</small></span>
              </button>
            </>
          )}
        </div>
      </>
    );
    primary = launchAs ? { label: "Continue", onClick: () => go(2) } : null;
  } else if (id === "look") {
    const cur = settings.bgStyle && settings.bgStyle !== "none" ? settings.bgStyle : "auto";
    body = (
      <>
        <Line still={still} text="Pick a look." sub="This is the light behind every page. You can change it in Themes later." />
        <div className="su-ans su-looks" role="radiogroup" aria-label="Background style" onKeyDown={arrowNav}>
          {LOOKS.map(([lid, name, desc]) => {
            const on = cur === lid;
            return (
              <button key={lid} data-opt role="radio" aria-checked={on} className={"su-look" + (on ? " on" : "")} onClick={() => updateSettings({ bgStyle: lid })}>
                <span className="su-look-art" style={{ background: `${bgGradient(lid === "auto" ? "none" : lid, MONO).replace(/(\d+)px (\d+)px/g, "70% 70%")}, ${MONO.bg}` }}>
                  <i /><i /><i />
                  {on && <span className="su-tick"><Check size={13} strokeWidth={3} /></span>}
                </span>
                <b>{name}</b><small>{desc}</small>
              </button>
            );
          })}
        </div>
      </>
    );
    primary = { label: "Continue", onClick: () => go(3) };
  } else if (id === "games") {
    body = (
      <>
        <Line still={still} text="What do you play?" sub={launchAs ? "Your recent games come first. Tap the ones you like and they go in Favorites." : "Tap a few you like. They go in Favorites, one click from Home."} />
        <div className="su-ans su-games" onKeyDown={arrowNav}>
          {games.length ? games.map((g) => {
            const on = isFavorite(g.universeId);
            return (
              <button key={g.universeId} data-opt aria-pressed={on} className={"su-game" + (on ? " on" : "")} onClick={() => toggleFavorite(g)} title={g.name}>
                <span className="su-game-art">{g.icon ? <img src={g.icon} alt="" /> : null}{on && <span className="su-tick"><Check size={13} strokeWidth={3} /></span>}</span>
                <b>{g.name}</b>
              </button>
            );
          }) : <p className="su-empty">Games are still loading. You can add favourites later with the heart on any game.</p>}
        </div>
      </>
    );
    primary = { label: picked ? `Continue with ${picked}` : "Continue", onClick: () => go(4) };
  } else if (id === "focus") {
    body = (
      <>
        <Line still={still} text="What should I focus on?" sub="Pick any. I'll show you exactly what gets turned on." />
        <div className="su-ans su-focus" onKeyDown={arrowNav}>
          <div className="su-chips">
            {FOCUS.map((f) => {
              const on = focus.includes(f.id), Ic = f.icon;
              return (
                <button key={f.id} data-opt aria-pressed={on} className={"su-chip" + (on ? " on" : "")} onClick={() => toggleFocus(f.id)}>
                  <Ic size={20} /><span><b>{f.title}</b><small>{f.text}</small></span>
                  <span className="su-box">{on && <Check size={13} strokeWidth={3} />}</span>
                </button>
              );
            })}
          </div>
          <div className={"su-list" + (chosen.length ? "" : " empty")} aria-live="polite">
            {chosen.length ? chosen.flatMap((f) => f.items.map((it) => {
              const on = !off[it.key];
              return (
                <div key={it.key} className={"su-row" + (on ? " on" : "")}>
                  <button data-opt role="switch" aria-checked={on} className="su-row-main" onClick={() => setOff((o) => ({ ...o, [it.key]: on }))}>
                    <span><b>{it.region ? `Lock servers to ${regionName(region)}` : it.title}</b><small>{it.text}</small></span>
                    <span className={"su-switch" + (on ? " on" : "")}><i /></span>
                  </button>
                  {it.region && on && (
                    <div className="su-regions" role="radiogroup" aria-label="Region">
                      {REGIONS.filter((r) => r.value !== "any").map((r) => (
                        <button key={r.value} data-opt role="radio" aria-checked={region === r.value} className={region === r.value ? "on" : ""} onClick={() => { regionPicked.current = true; setRegion(r.value); }}>{r.label}</button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })) : <p className="su-empty">Nothing picked yet. That's fine too, Moony works well as it is.</p>}
          </div>
        </div>
      </>
    );
    primary = { label: onCount ? `Turn on ${onCount} and continue` : "Continue", onClick: () => { applyChoices(); go(5); } };
  } else if (id === "stars") {
    const on = !!settings.constellation;
    body = (
      <>
        <Line still={still} text="Want other Moony players to see you?" sub="Constellation is a list of people who use Moony. If you join, others see your Roblox name, avatar, the Moony badges you earn and when you started. Nothing else, and you can leave any time in Settings." />
        <div className="su-ans su-acct" role="radiogroup" aria-label="Show me in Constellation" onKeyDown={arrowNav}>
          <button data-opt role="radio" aria-checked={on} className={"su-big" + (on ? " on" : "")} disabled={!launchAs} onClick={() => updateSettings({ constellation: true })}>
            <span><b>Yes, show me</b><small>{launchAs ? `As ${launchAs.displayName} (@${launchAs.name})` : "Sign in first to join. You can turn it on later in Settings."}</small></span>
            {on && <Check size={20} />}
          </button>
          <button data-opt role="radio" aria-checked={!on} className={"su-big quiet" + (!on ? " on" : "")} onClick={() => updateSettings({ constellation: false })}>
            <span><b>No thanks</b><small>Stay private. This is the default.</small></span>
            {!on && <Check size={20} />}
          </button>
        </div>
      </>
    );
    primary = { label: "Continue", onClick: () => go(6) };
  } else {
    body = <Line still={still} text={first ? `You're all set, ${first}.` : "You're all set."} sub="Everything here can be changed in Settings. Have fun out there." />;
    primary = { label: "Start playing", onClick: () => finish(false) };
  }

  return (
    <div className={"su" + (still ? " still" : "") + (leaving ? " leaving" : "")} data-step={id} role="dialog" aria-modal="true" aria-label="Set up Moony">
      <div className="su-bg" aria-hidden><i className="a" /><i className="b" /><i className="c" /><span className="su-look-layer" style={{ background: bgGradient(settings.bgStyle && settings.bgStyle !== "auto" ? settings.bgStyle : "none", MONO) }} /></div>
      <div className="su-frame" aria-hidden />
      <WindowBar />
      <div className="su-progress" aria-hidden><i style={{ transform: `scaleX(${step / (STEPS.length - 1)})` }} /></div>
      <div className="su-tile" aria-hidden><Logo size={84} /></div>

      <div className="su-stage" ref={stageRef}>
        <section key={id} className={"su-step " + (dir > 0 ? "fwd" : "bwd")}>
          {body}
        </section>
        <footer className="su-foot">
          {step > 0 ? <button className="su-btn ghost" onClick={() => go(step - 1)}><ArrowLeft size={16} /> Back</button> : <span />}
          <span className="su-grow" />
          {step < STEPS.length - 1 && <button className="su-btn ghost" onClick={() => finish(false)}>Skip setup</button>}
          {primary && <button key={id} className="su-btn primary" data-autofocus={id === "hi" || id === "done" || id === "account" ? "" : undefined} onClick={primary.onClick}>{primary.label} <ArrowRight size={16} /></button>}
          {!primary && <span className="su-step-n">Step {step + 1} of {STEPS.length}</span>}
        </footer>
      </div>
    </div>
  );
}
