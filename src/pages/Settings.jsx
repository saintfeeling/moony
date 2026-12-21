import { useEffect, useRef, useState } from "react";
import { ImagePlus, Trash2, Bell, Check, ChevronRight, Cpu, Download, Gamepad2, Keyboard, LayoutDashboard, Lock, MessageCircle, Palette, Rocket, SlidersHorizontal, Swords, UsersRound, Wrench, Sparkles, Search, X } from "lucide-react";
import { SettingsSync } from "../components/SettingsSync";
import { ACCENTS, DEFAULT_SETTINGS, useApp } from "../lib/store";
import { clearBg, emitBgChange, loadBg, onBgChange, saveBg } from "../lib/custombg";
const START_PAGES = ["home", "discover", "favorites", "friends"];
// Settings each section owns, so "Reset this section" only touches its own.
const RESET_KEYS = {
  general: ["startPage"], appearance: ["miniPlayer", "reduceMotion", "scale"], updates: ["alertsUpdates"],
  launch: ["afterLaunch", "autoCloseRoblox", "autoRejoin", "confirmLaunch", "regionLock"], hud: ["hud", "codesInGame"], performance: ["boost"],
  notifications: ["alertsInGame", "alertsOnline", "alertsUpdates"],
};

export function BackgroundCard({ s, u }) {
  const [url, setUrl] = useState(null);
  const [kind, setKind] = useState("image");
  const [err, setErr] = useState("");
  const [drag, setDrag] = useState(false);
  useEffect(() => {
    let cur = null, alive = true;
    const load = () => loadBg().then((b) => { if (!alive) return; if (cur) URL.revokeObjectURL(cur); cur = b ? URL.createObjectURL(b) : null; setUrl(cur); setKind(b?.type?.startsWith("video/") ? "video" : "image"); });
    load();
    const off = onBgChange(load);
    return () => { alive = false; off(); if (cur) URL.revokeObjectURL(cur); };
  }, []);
  const take = (f) => {
    if (!f) return;
    if (!/^(image|video)\//.test(f.type)) return setErr("Use a picture, GIF, WebP or MP4/WebM video.");
    if (f.size > 60 * 1024 * 1024) return setErr("That file is over 60 MB.");
    setErr("");
    saveBg(f).then(emitBgChange);
  };
  return (
    <div className="ap-bg">
      <label className={"ap-drop" + (drag ? " drag" : "") + (url ? " has" : "")}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files?.[0]); }}>
        {url ? (kind === "video" ? <video src={url} autoPlay loop muted playsInline style={{ objectFit: s.bgFit === "contain" ? "contain" : s.bgFit === "center" ? "none" : "cover" }} /> : <img src={url} alt="" style={{ objectFit: s.bgFit === "contain" ? "contain" : s.bgFit === "center" ? "none" : "cover" }} />) : null}
        {url && <span className="ap-dim" style={{ background: `rgba(0,0,0,${(s.bgDim ?? 55) / 100})`, backdropFilter: `blur(${(s.bgBlur ?? 0) / 3}px)` }} />}
        <span className="ap-drop-txt"><ImagePlus size={20} />{url ? "Drop or click to change" : "Drop a picture, GIF or video here, or click to choose"}</span>
        <input type="file" accept="image/*,video/mp4,video/webm" hidden onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      <div className="ap-bg-side">
        {err && <small className="ap-err">{err}</small>}
        {!url && <small className="muted-text">GIFs and videos play on a loop. It stays on this PC.</small>}
        {url && <>
          <div className="ap-ctl"><span>Dim</span><Slider min={0} max={90} value={s.bgDim ?? 55} onChange={(v) => u({ bgDim: v })} format={(v) => v + "%"} /></div>
          <div className="ap-ctl"><span>Blur</span><Slider min={0} max={24} value={s.bgBlur ?? 0} onChange={(v) => u({ bgBlur: v })} format={(v) => v + "px"} /></div>
          <div className="ap-ctl"><span>Fit</span><Segmented value={s.bgFit || "cover"} onChange={(v) => u({ bgFit: v })} options={[{ value: "cover", label: "Fill" }, { value: "contain", label: "Fit" }, { value: "center", label: "Center" }]} /></div>
          <button className="btn sm ghost" onClick={() => clearBg().then(emitBgChange)}><Trash2 size={13} /> Remove background</button>
        </>}
      </div>
    </div>
  );
}
import { displayApi, isDesktop, notifyApi, robloxInstall, startupApi } from "../lib/bridge";
import { Segmented, Select, Slider, Toggle } from "../components/ui";
import { REGIONS } from "../lib/regions";
import { useUpdate } from "../components/UpdateBanner";
import { CHANGELOG } from "../lib/changelog";

const UPD = { checking: "Checking…", downloading: "Downloading update…", latest: "You're up to date", ready: "Update ready", error: "Couldn't check", disabled: "Updates not set up in this build", idle: "" };
function UpdateRow() {
  const s = useUpdate();
  const desc = `Moony ${s?.current || CHANGELOG[0].label || CHANGELOG[0].version} · ${isDesktop ? "Desktop" : "Browser preview"}${s?.status && UPD[s.status] ? " · " + UPD[s.status] : ""}${s?.error ? ` (${s.error})` : ""}`;
  return (
    <Row title="Version" desc={desc}>
      {s?.status === "ready"
        ? <button className="btn primary sm" onClick={() => window.orbit.update.apply()}>Restart to update {s.version}</button>
        : <button className="btn sm" disabled={!window.orbit?.update || s?.status === "checking" || s?.status === "downloading"} onClick={() => window.orbit.update.check()}>Check for updates</button>}
    </Row>
  );
}

// Five sections on one scrolling page. Each section stacks the old panels, so every setting keeps its own code.
const CATS = [
  { id: "general", label: "General", icon: SlidersHorizontal, desc: "How Moony starts, closes and updates.", parts: () => <><General /><Updates /></> },
  { id: "look", label: "Look", icon: Palette, desc: "Your background, interface size and motion.", parts: () => <Appearance /> },
  { id: "play", label: "Playing", icon: Gamepad2, desc: "What happens when you press Play, and while you're in a game.", parts: () => <><Launch /><BoostCat /><HudCat /></> },
  { id: "social", label: "Discord and alerts", icon: MessageCircle, desc: "Your Discord status and Windows notifications.", parts: () => <><Discord /><Notifications /></> },
  { id: "you", label: "Accounts and data", icon: UsersRound, desc: "Linked accounts, what Moony remembers, and resets.", parts: () => <><AccountsCat /><Privacy /><Advanced /></> },
];
const OLD = { appearance: "look", updates: "general", roblox: "play", launch: "play", hud: "play", performance: "play", discord: "social", notifications: "social", accounts: "you", privacy: "you", advanced: "you" };

const Row = ({ title, desc, children }) => (
  <div className="setting"><div><b>{title}</b>{desc && <small>{desc}</small>}</div><div className="setting-ctl">{children}</div></div>
);

// Search hides the rows that don't match, in place.
function useFilter(ref, q) {
  const [none, setNone] = useState(false);
  useEffect(() => {
    const root = ref.current; if (!root) return;
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    root.querySelectorAll(".set-sec").forEach((sec) => {
      let any = false;
      sec.querySelectorAll(".setting").forEach((row) => {
        const label = [...row.querySelectorAll(":scope > div:not(.setting-ctl) > :is(b, small)")].map((x) => x.textContent).join(" ").toLowerCase();
        const hit = !words.length || (!!label && words.every((w) => label.includes(w))); row.hidden = !hit; if (hit) { any = true; shown++; }
      });
      sec.querySelectorAll(".ap-sec, .settings-group, .sub-title, .steps").forEach((g) => { g.hidden = words.length > 0 && !g.querySelector?.(".setting:not([hidden])"); });
      sec.hidden = !any;
    });
    setNone(words.length > 0 && !shown);
  });
  return none;
}

function StatusStrip() {
  const { settings: s, discordState, activeAccount } = useApp();
  const up = useUpdate();
  const [install, setInstall] = useState(undefined);
  useEffect(() => { robloxInstall().then(setInstall); }, []);
  const items = [
    ["Moony", `${up?.current || CHANGELOG[0].label || CHANGELOG[0].version}${up?.status === "ready" ? ", update ready" : up?.status === "latest" ? ", up to date" : ""}`, up?.status === "ready" ? "warn" : "ok"],
    ["Roblox", !isDesktop ? "Desktop app only" : install === undefined ? "Checking…" : install?.installed ? `Found, ${install.version}` : "Not installed", install?.installed ? "ok" : "off"],
    ["Account", activeAccount ? (activeAccount.label || activeAccount.displayName) : "Not signed in", activeAccount ? "ok" : "off"],
    ["Discord status", !s.discordEnabled ? "Off" : (DISCORD_STATE[discordState] || DISCORD_STATE.off)[0], s.discordEnabled && discordState === "connected" ? "ok" : "off"],
  ];
  return <div className="set-status">{items.map(([k, v, c]) => <div key={k} className={c}><small>{k}</small><b><i />{v}</b></div>)}</div>;
}

import { LnPage, LnPanel } from "../components/LnPage";

export default function Settings() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("general");
  const ref = useRef(null);
  const none = useFilter(ref, q.trim());
  // Old links like ?settings=discord land on the section that holds it now.
  useEffect(() => { const p = new URLSearchParams(location.search).get("settings"); const id = OLD[p] || p; if (id) document.getElementById("set-" + id)?.scrollIntoView(); }, []);
  // Scroll-spy: the nav follows the section at the top of the view.
  useEffect(() => {
    const io = new IntersectionObserver((es) => { const e = es.filter((x) => x.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]; if (e) setCat(e.target.id.slice(4)); }, { rootMargin: "0px 0px -70% 0px" });
    ref.current?.querySelectorAll(".set-sec").forEach((x) => io.observe(x));
    return () => io.disconnect();
  }, []);
  const { updateSettings, toast } = useApp();
  const go = (id) => { setQ(""); requestAnimationFrame(() => document.getElementById("set-" + id)?.scrollIntoView({ behavior: "smooth", block: "start" })); };
  return (
    <LnPage title="Settings" sub="How Moony starts, looks and behaves." className="settings nf-settings set5"
      actions={<label className="set-search"><Search size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search settings" aria-label="Search settings" />{q && <button onClick={() => setQ("")} aria-label="Clear"><X size={13} /></button>}</label>}
      side={<LnPanel title="Sections">
        <nav className="settings-nav ln-setnav" aria-label="Settings sections">
          {CATS.map((c) => <button key={c.id} className={cat === c.id && !q ? "on" : ""} aria-current={cat === c.id ? "true" : undefined} onClick={() => go(c.id)}><c.icon size={15} /> {c.label}</button>)}
          <button className="set-reset-all" onClick={() => { if (window.confirm("Put every setting back to how Moony starts? Accounts and favorites are kept.")) { updateSettings(DEFAULT_SETTINGS); toast("Settings reset", "success"); } }}>Reset all settings</button>
        </nav>
      </LnPanel>}>
        <div className="settings-panel" ref={ref}>
          {!q && <StatusStrip />}
          {CATS.map((c) => (
            <section key={c.id} id={"set-" + c.id} className="set-sec">
              <header className="set-sec-head"><span className="set-ic"><c.icon size={16} /></span><div><h2>{c.label}</h2><p>{c.desc}</p></div></header>
              <c.parts />
            </section>
          ))}
          {none && <p className="set-none">No settings match “{q.trim()}”.</p>}
        </div>
    </LnPage>
  );
}

function Updates() {
  const { settings: s, updateSettings: u } = useApp();
  return (
    <div className="settings-group">
      <UpdateRow />
      <Row title="Update notifications" desc="Show a banner when a new version is ready to install.">
        <Toggle checked={s.alertsUpdates !== false} onChange={(v) => u({ alertsUpdates: v })} />
      </Row>
      <Row title="What's new" desc="The full list of changes in each version.">
        <button className="btn ghost sm" onClick={() => window.dispatchEvent(new Event("moony:whatsnew"))}>Show changelog</button>
      </Row>
    </div>
  );
}

function HudCat() {
  const { settings: s, setPage, updateSettings } = useApp();
  const on = !!(s.hud?.enabled);
  return (
    <div className="settings-group">
      <Row title="In-game HUD" desc={isDesktop ? (on ? "The overlay is on. Widgets show while Roblox is focused." : "The overlay is off.") : "The HUD works in the desktop app."}>
        <span className={"pill " + (on ? "active" : "")}>{on ? "On" : "Off"}</span>
      </Row>
      <Row title="Widgets, layout and crosshair" desc="Pick widgets, drag them into place and design a crosshair in the HUD editor.">
        <button className="btn secondary sm" onClick={() => setPage("hud")}>Open HUD editor <ChevronRight size={14} /></button>
      </Row>
      <Row title="Show codes when a game starts" desc="If the game has working codes, a small frame lists them in a corner of the screen for 4 minutes.">
        <Toggle checked={s.codesInGame !== false} onChange={(v) => updateSettings({ codesInGame: v })} />
      </Row>
    </div>
  );
}

// Stretched resolution: Moony switches the monitor to this mode while a game runs and switches it back after.
function StretchRow() {
  const { settings: s, updateSettings: u } = useApp();
  const [modes, setModes] = useState(null);
  useEffect(() => { displayApi.modes().then(setModes).catch(() => setModes({ modes: [] })); }, []);
  const opts = [{ value: "", label: "Off (normal resolution)" }, ...(modes?.modes || []).filter((m) => m !== modes.current).map((m) => ({ value: m, label: m.replace("x", " × ") }))];
  return (
    <Row title="Stretched resolution" desc="While a game runs, your screen switches to this resolution and switches back when you leave. Play Roblox in fullscreen (F11) and set your GPU scaling to Full screen to stretch it.">
      <Select value={s.stretchRes || ""} options={opts} onChange={(v) => u({ stretchRes: v })} width={230} />
    </Row>
  );
}

function BoostCat() {
  const { settings: s, updateSettings: u, setPage } = useApp();
  return (
    <div className="settings-group">
      <Row preview={<i className={"sp-boost" + (s.boost ? " on" : "")}><b /></i>} title="Boost mode" desc="While a game runs, Roblox gets high CPU priority and Windows uses the High performance power plan. Both go back to normal when you leave.">
        <Toggle checked={!!s.boost} onChange={(v) => u({ boost: v })} label="Boost mode" />
      </Row>
      {displayApi && <StretchRow />}
      <Row title="Session stats" desc="Ping, CPU and RAM for every game you play.">
        <button className="btn secondary sm" onClick={() => setPage("performance")}>Open Performance <ChevronRight size={14} /></button>
      </Row>
      <Row title="Engine tweaks" desc="Mods and FFlags that change how Roblox runs.">
        <button className="btn ghost sm" onClick={() => setPage("tweaks")}>Open Tweaks <ChevronRight size={14} /></button>
      </Row>
    </div>
  );
}

function General() {
  const { settings: s, updateSettings: u } = useApp();
  return (
    <div className="settings-group">
      <Row title="Start page" desc="The page Moony opens on.">
        <Select value={START_PAGES.includes(s.startPage) ? s.startPage : "home"} onChange={(v) => u({ startPage: v })} options={[{ value: "home", label: "Home" }, { value: "discover", label: "Discover" }, { value: "favorites", label: "Favorites" }, { value: "friends", label: "Friends" }]} />
      </Row>
      <StartupRows />
      <Row title="Setup" desc="Go through the welcome questions again: sign-in, look, games and what to tune.">
        <button className="btn ghost sm" onClick={() => u({ tourDone: false })}>Run setup again</button>
      </Row>
    </div>
  );
}

function StartupRows() {
  const { settings: s, updateSettings: u, toast } = useApp();
  const [on, setOn] = useState(null);
  useEffect(() => { startupApi?.get().then(setOn).catch(() => setOn(false)); }, []);
  if (!startupApi) return null;
  return (
    <>
      <Row title="Start with Windows" desc="Moony opens in the tray when you sign in, so launching a game is instant.">
        <Toggle checked={!!on} disabled={on == null} onChange={(v) => startupApi.set(v).then((r) => { setOn(r); if (r && !s.closeToTray) u({ closeToTray: true }); }).catch((e) => toast(String(e), "error"))} />
      </Row>
      <Row title="Close to tray" desc="The close button hides Moony instead of quitting. Quit from the tray icon.">
        <Toggle checked={!!s.closeToTray} onChange={(v) => u({ closeToTray: v })} />
      </Row>
    </>
  );
}


const Section = ({ title, desc, children }) => (
  <section className="ap-sec"><header><h3>{title}</h3>{desc && <small>{desc}</small>}</header>{children}</section>
);


function Appearance() {
  const { settings: s, updateSettings: u } = useApp();
  return (
    <div className="ap">
      <Section title="Background" desc="A picture, GIF or video behind the whole app.">
        <BackgroundCard s={s} u={u} />
      </Section>
      <Section title="Interface">
        <div className="settings-group">
          <Row title="Interface scale" desc="Makes everything larger or smaller." preview={<i className="sp-scale" style={{ "--s": (s.scale || 100) / 100 }}><b /><b /></i>}>
            <div className="ap-scale">
              {[90, 100, 110, 125].map((v) => <button key={v} className={"chip" + (s.scale === v ? " on" : "")} onClick={() => u({ scale: v })}>{v}%</button>)}
              <Slider value={s.scale} min={75} max={150} step={5} onChange={(v) => u({ scale: v })} format={(v) => v + "%"} />
            </div>
          </Row>
          <Row title="Momo pop-ups" desc="Momo, Moony's snow sprite, pops up in the corner to say hi when a game starts or ends."><Toggle checked={!!s.momoPops} onChange={(v) => u({ momoPops: v })} /></Row>
          <Row title="Reduce motion" desc="Turns off most animations. Also saves CPU." preview={<i className={"sp-motion" + (s.reduceMotion ? " still" : "")}><b /></i>}><Toggle checked={s.reduceMotion} onChange={(v) => u({ reduceMotion: v })} /></Row>
          {isDesktop && <Row title="Music player in the sidebar" desc="Shows what's playing in Spotify, YouTube or any other app, with play, pause and skip."><Toggle checked={s.miniPlayer !== false} onChange={(v) => u({ miniPlayer: v })} /></Row>}
        </div>
      </Section>
    </div>
  );
}

function Launch() {
  const { settings: s, updateSettings: u } = useApp();
  return (
    <div className="settings-group">
      <Row title="After a game launches" desc={isDesktop ? "What Moony does once Roblox opens." : "Minimize and close work in the desktop app."}>
        <Segmented value={s.afterLaunch} onChange={(v) => u({ afterLaunch: v })} options={[{ value: "nothing", label: "Stay open" }, { value: "minimize", label: "Minimize" }, { value: "close", label: "Close" }]} />
      </Row>
      <Row title="Region lock" desc={s.regionLock && s.regionLock !== "any" ? "Play checks servers until it finds one in this region, which takes a few seconds. Needs you signed in. Joining a friend or a chosen server ignores it." : "Only join servers in one part of the world when you press Play."}>
        <Select value={s.regionLock || "any"} options={REGIONS} onChange={(v) => u({ regionLock: v })} />
      </Row>
      {isDesktop && <Row title="Lightweight mode while playing" desc="Moony hides to the tray and frees most of its memory while you're in a game, then comes back when you leave.">
        <Toggle checked={!!s.lite} onChange={(v) => u({ lite: v })} />
      </Row>}
      <ProtocolRow />
      <Row title="Return to Moony when I leave a game" desc="Instead of Roblox's home screen, you come straight back to Moony. Teleports between places don't count.">
        <Toggle checked={s.autoCloseRoblox} onChange={(v) => u({ autoCloseRoblox: v })} />
      </Row>
      <Row title="Rejoin automatically when disconnected" desc="Puts you back in the same server a few seconds after Roblox drops you (up to 3 tries).">
        <Toggle checked={!!s.autoRejoin} onChange={(v) => u({ autoRejoin: v })} />
      </Row>
      {window.orbit?.multi && <Row title="Multi-launch" desc="Run more than one Roblox at once, for example two accounts. Switch account on the Accounts page, then press Play again. Close Roblox before turning this on. While it's on, Moony won't close Roblox when you leave a game.">
        <Toggle checked={!!s.multiLaunch} onChange={(v) => u({ multiLaunch: v })} />
      </Row>}
      <Row title="Ask before launching" desc="Show a confirmation before opening Roblox.">
        <Toggle checked={s.confirmLaunch} onChange={(v) => u({ confirmLaunch: v })} />
      </Row>
    </div>
  );
}

function ProtocolRow() {
  const { toast } = useApp();
  const [on, setOn] = useState(null);
  useEffect(() => { window.orbit?.protocol?.get().then(setOn); }, []);
  if (!window.orbit?.protocol) return null;
  const change = async (v) => {
    const now = await window.orbit.protocol.set(v);
    setOn(now);
    toast(now ? "Roblox Play links now open with Moony" : "Roblox Play links are back to your previous launcher", "success");
  };
  return (
    <Row title="Open Roblox links with Moony" desc="When you press Play on roblox.com, Moony's bootstrapper starts the game instead of Roblox's launcher (or Fishstrap/Bloxstrap). Turning it off gives links back to whatever handled them before.">
      <Toggle checked={!!on} onChange={change} />
    </Row>
  );
}

function AccountsCat() {
  const { accounts, activeAccount, setActiveId, setPage } = useApp();
  return (
    <div className="settings-group">
      <Row title="Active account" desc="Shown across Moony and used for your welcome screen.">
        {accounts.length ? (
          <Select value={activeAccount?.id ?? null} onChange={(v) => setActiveId(v)} options={accounts.map((a) => ({ value: a.id, label: a.label || a.displayName }))} />
        ) : <button className="btn secondary sm" onClick={() => setPage("accounts")}>Add an account</button>}
      </Row>
      <Row title="Linked accounts" desc={`${accounts.length} account${accounts.length === 1 ? "" : "s"} linked on this computer.`}>
        <button className="btn ghost sm" onClick={() => setPage("accounts")}>Manage</button>
      </Row>
      <SettingsSync Row={Row} />
    </div>
  );
}

function Notifications() {
  const { settings: s, updateSettings: u, launchAs, toast } = useApp();
  const test = async () => {
    if (!notifyApi) return toast("Notifications work in the desktop app", "error");
    await notifyApi.friend({ title: "Moony notifications work", body: "This is what a friend alert looks like.", userId: 0, canJoin: false });
  };
  return (
    <>
      <div className="settings-group">
        <Row title="Friend joins a game" desc="A Windows notification you can click to join them.">
          <Toggle checked={s.alertsInGame} onChange={(v) => u({ alertsInGame: v })} />
        </Row>
        <Row title="Friend comes online" desc="A notification when a friend goes from offline to online.">
          <Toggle checked={s.alertsOnline} onChange={(v) => u({ alertsOnline: v })} />
        </Row>
        <Row title="Favorite game updates" desc="A notification when one of your favorite games is updated. Checked every 15 minutes.">
          <Toggle checked={s.alertsUpdates} onChange={(v) => u({ alertsUpdates: v })} />
        </Row>
        <Row title="Test" desc={launchAs ? "Friends are checked about once a minute while Moony is open." : "Alerts need a signed-in account (Accounts page)."}>
          <button className="btn ghost sm" onClick={test}>Send a test notification</button>
        </Row>
      </div>
    </>
  );
}

const DISCORD_STATE = {
  off: ["Off", ""],
  connecting: ["Connecting…", ""],
  connected: ["Connected", "active"],
  unavailable: ["Discord not found", "warn"],
};

function Discord() {
  const { settings: s, updateSettings: u, discordState, nowPlaying } = useApp();
  const [id, setId] = useState(s.discordClientId);
  const valid = /^\d{15,25}$/.test(id.trim());
  const [label, cls] = DISCORD_STATE[s.discordEnabled ? discordState : "off"] || DISCORD_STATE.off;
  return (
    <>
      <div className="settings-group">
        <Row title="Show what I'm playing on Discord" desc={isDesktop ? "Your Discord profile shows “Playing Moony” with the game name and time." : "Works in the desktop app."}>
          <Toggle checked={s.discordEnabled} onChange={(v) => u({ discordEnabled: v })} />
        </Row>
        <Row title="Status" desc={s.discordEnabled && discordState === "unavailable" ? "Open the Discord desktop app, and check the application ID below. Moony retries every 30 seconds." : nowPlaying && s.discordEnabled && discordState === "connected" ? "Showing your current game now." : "Shown on your profile while you're in a game."}>
          <span className={"pill " + cls}>{label}</span>
        </Row>
        <Row title="Show the game's name" desc="Off shows just “Playing Roblox”.">
          <Toggle checked={s.discordShowGame} onChange={(v) => u({ discordShowGame: v })} />
        </Row>
        <Row title="“Join my server” button" desc="Friends can click it on your Discord profile to join the server you're in.">
          <Toggle checked={s.discordJoinButton !== false} onChange={(v) => u({ discordJoinButton: v })} />
        </Row>
        <Row title="Discord application ID" desc="The ID of the Discord app named “Moony” (see the steps below).">
          <div className="row-gap">
            <input className="input" style={{ width: 200 }} value={id} placeholder="e.g. 1312345678901234567" onChange={(e) => setId(e.target.value.replace(/\D/g, ""))} />
            <button className="btn secondary sm" style={{ height: 34 }} disabled={!valid || id.trim() === s.discordClientId} onClick={() => u({ discordClientId: id.trim() })}>Save</button>
          </div>
        </Row>
      </div>
      <h3 className="sub-title">One-time setup</h3>
      <ol className="steps">
        <li>Open the Discord Developer Portal (discord.com/developers/applications) and sign in.</li>
        <li>Click <b>New Application</b> and name it <b>Moony</b>. Discord shows this name after “Playing”.</li>
        <li>Copy the <b>Application ID</b> from the General Information page, paste it above and click Save.</li>
        <li>Optional: under Rich Presence → Art Assets, upload the Moony icon as the app's icon.</li>
      </ol>
    </>
  );
}

function Privacy() {
  const { settings: s, updateSettings: u, setRecent, setFavorites, setTracked, recent, favorites, tracked, toast } = useApp();
  const clear = (what, fn) => { if (window.confirm(`Clear ${what}? This can't be undone.`)) { fn([]); toast(`Cleared ${what}`); } };
  return (
    <div className="settings-group">
      <Row title="Keep play history" desc="Remember games you launch for Jump back in.">
        <Toggle checked={s.keepHistory} onChange={(v) => u({ keepHistory: v })} />
      </Row>
      <Row title="Play history" desc={`${recent.length} game${recent.length === 1 ? "" : "s"}`}>
        <button className="btn ghost sm" disabled={!recent.length} onClick={() => clear("play history", setRecent)}>Clear</button>
      </Row>
      <Row title="Favorites" desc={`${favorites.length} saved`}>
        <button className="btn ghost sm" disabled={!favorites.length} onClick={() => clear("favorites", setFavorites)}>Clear</button>
      </Row>
      <Row title="Followed players" desc={`${tracked.length} followed`}>
        <button className="btn ghost sm" disabled={!tracked.length} onClick={() => clear("followed players", setTracked)}>Clear</button>
      </Row>
      <Row title="Show me in Constellation" desc="Other Moony players can see your Roblox name, avatar, Moony badges and when you joined. Off by default; turning it off removes you.">
        <Toggle checked={!!s.constellation} onChange={(v) => u({ constellation: v })} label="Show me in Constellation" />
      </Row>
      {s.constellation && <Row title="Show my top game in Constellation" desc="The game you've played most through Moony.">
        <Toggle checked={!!s.constellationTopGame} onChange={(v) => u({ constellationTopGame: v })} label="Show my top game" />
      </Row>}
      <Row title="Where your data lives" desc="Everything is stored only on this computer, apart from your Constellation entry if you turn it on. Moony talks directly to Roblox's public APIs." />
    </div>
  );
}

const SHORTCUTS = [["Ctrl 1 – 7", "Switch page"], ["Ctrl ,", "Settings"], ["Esc", "Close dialog"]];

function Advanced() {
  return (
    <>
      <h3 className="sub-title"><Keyboard size={15} /> Keyboard shortcuts</h3>
      <div className="settings-group">
        {SHORTCUTS.map(([k, d]) => <Row key={k} title={d}><kbd className="key">{k}</kbd></Row>)}
      </div>
    </>
  );
}
