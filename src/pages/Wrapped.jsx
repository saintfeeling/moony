import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Flame, Moon, Share2, Sparkles, Timer, Trophy } from "lucide-react";
import { useApp } from "../lib/store";
import { bump } from "../lib/counters";
import { cleanName } from "../lib/format";
import { Segmented } from "../components/ui";
import { themeById } from "../lib/themes";
import { LnPage } from "../components/LnPage";
import { compute, hrs, clock } from "../lib/wrapped";
import "./wrapped.css";

const W = 1080, H = 1350;
const loadImg = (src) => new Promise((ok) => { if (!src) return ok(null); const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

async function draw(cv, d, user, accent) {
  const g = cv.getContext("2d");
  const font = (w, s) => `${w} ${s}px "Outfit Variable", Inter, "Segoe UI", sans-serif`;
  g.fillStyle = "#08080b"; g.fillRect(0, 0, W, H);
  let gr = g.createRadialGradient(W * 0.85, 80, 0, W * 0.85, 80, 900); gr.addColorStop(0, accent + "cc"); gr.addColorStop(1, "transparent");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  gr = g.createRadialGradient(0, H, 0, 0, H, 800); gr.addColorStop(0, accent + "55"); gr.addColorStop(1, "transparent");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(255,255,255,.035)"; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 1);

  const P = 84;
  g.fillStyle = "rgba(255,255,255,.7)"; g.font = font(700, 30); g.fillText("Moony Wrapped", P, 120);
  g.fillStyle = "#fff"; g.font = font(800, 78); g.fillText(d.label, P, 205);
  if (user) { g.fillStyle = "rgba(255,255,255,.6)"; g.font = font(500, 32); g.fillText(`@${user}`, P, 255); }

  g.fillStyle = "#fff"; g.font = font(900, 220); g.fillText(hrs(d.total), P - 8, 480);
  g.fillStyle = "rgba(255,255,255,.65)"; g.font = font(600, 36); g.fillText(`played across ${d.games} game${d.games === 1 ? "" : "s"} · ${d.count} sessions`, P, 540);

  g.fillStyle = accent; g.font = font(800, 28); g.fillText("Top games", P, 625);
  const icons = await Promise.all(d.top.map((t) => loadImg(t.icon)));
  const max = d.top[0]?.secs || 1;
  d.top.forEach((t, i) => {
    const y = 655 + i * 92;
    g.save(); g.beginPath(); g.roundRect(P, y, 70, 70, 16); g.clip();
    if (icons[i]) g.drawImage(icons[i], P, y, 70, 70); else { g.fillStyle = "rgba(255,255,255,.1)"; g.fillRect(P, y, 70, 70); }
    g.restore();
    g.fillStyle = "rgba(255,255,255,.45)"; g.font = font(800, 30); g.fillText(`${i + 1}`, P + 92, y + 46);
    g.fillStyle = "#fff"; g.font = font(700, 32);
    let n = t.name; while (g.measureText(n).width > 560 && n.length > 4) n = n.slice(0, -2); if (n !== t.name) n += "…";
    g.fillText(n, P + 132, y + 34);
    g.fillStyle = "rgba(255,255,255,.12)"; g.beginPath(); g.roundRect(P + 132, y + 50, 600, 10, 5); g.fill();
    g.fillStyle = accent; g.beginPath(); g.roundRect(P + 132, y + 50, Math.max(14, 600 * (t.secs / max)), 10, 5); g.fill();
    g.fillStyle = "rgba(255,255,255,.8)"; g.font = font(700, 30); g.textAlign = "right"; g.fillText(hrs(t.secs), W - P, y + 46); g.textAlign = "left";
  });

  const tiles = [
    ["Longest session", d.longest ? hrs(d.longest.secs) : "—"],
    ["Best streak", `${d.streak} day${d.streak === 1 ? "" : "s"}`],
    ["You're a", d.vibe],
  ];
  const tw = (W - P * 2 - 32) / 3, ty = 1135;
  tiles.forEach(([k, v], i) => {
    const x = P + i * (tw + 16);
    g.fillStyle = "rgba(255,255,255,.06)"; g.beginPath(); g.roundRect(x, ty, tw, 120, 22); g.fill();
    g.fillStyle = "rgba(255,255,255,.55)"; g.font = font(600, 24); g.fillText(k, x + 24, ty + 42);
    g.fillStyle = "#fff"; g.font = font(800, v.length > 12 ? 30 : 40); g.fillText(v, x + 24, ty + 92);
  });
  g.fillStyle = "rgba(255,255,255,.5)"; g.font = font(600, 26); g.fillText("moonylauncher.xyz", P, H - 36);
  g.textAlign = "right"; g.fillText("made with Moony", W - P, H - 36); g.textAlign = "left";
}


// Sections fade up as they scroll into view; numbers count up once.
function useReveal() {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) { setOn(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, on];
}
function CountUp({ value, format, run }) {
  const [v, setV] = useState(run ? 0 : value);
  useEffect(() => {
    if (!run) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(value); return; }
    let raf; const t0 = performance.now(), dur = 1100;
    const step = (t) => { const k = Math.min(1, (t - t0) / dur); setV(value * (1 - Math.pow(1 - k, 3))); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, run]);
  return <>{format(v)}</>;
}
function Section({ className = "", children }) {
  const [ref, on] = useReveal();
  return <section ref={ref} className={"wx-sec " + className + (on ? " in" : "")}>{typeof children === "function" ? children(on) : children}</section>;
}
const bigHours = (s) => (s >= 36000 ? Math.round(s / 3600).toString() : s >= 3600 ? (s / 3600).toFixed(1) : Math.round(s / 60).toString());
const bigUnit = (s) => (s >= 3600 ? "hours" : "minutes");
const dayName = (k) => new Date(`${k}T12:00:00`).toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });

export default function Wrapped() {
  const { playtime, launchAs, toast } = useApp();
  const [kind, setKind] = useState("month");
  const cv = useRef(null);
  const d = useMemo(() => compute(playtime, kind, cleanName), [playtime, kind]);
  const accent = themeById("moonlight").accent[0];
  useEffect(() => { if (d.total) bump("wrappedOpened"); }, [d.total > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (cv.current && d.total) document.fonts.ready.then(() => draw(cv.current, d, launchAs?.name, accent)); }, [d, launchAs?.name, accent]);

  const png = async () => {
    try { return cv.current.toDataURL("image/png"); }
    catch { await draw(cv.current, { ...d, top: d.top.map((t) => ({ ...t, icon: null })) }, launchAs?.name, accent); return cv.current.toDataURL("image/png"); }
  };
  const save = async () => {
    const url = await png();
    const name = `moony-wrapped-${d.label.replace(/\s+/g, "-").toLowerCase()}`;
    if (window.orbit?.savePicture) {
      try { await window.orbit.savePicture(name, url.split(",")[1]); toast("Saved to Pictures\\Moony", "success"); } catch (e) { toast(e.message || String(e), "error"); }
    } else { const a = document.createElement("a"); a.href = url; a.download = name + ".png"; a.click(); }
  };
  const [sharing, setSharing] = useState(false);
  const share = async () => {
    if (!window.orbit?.shareWrapped || sharing) return;
    setSharing(true);
    try {
      const url = await png();
      await window.orbit.shareWrapped({ png: url.split(",")[1], name: launchAs?.name, label: d.label });
      toast("Posted in #showcase on the Moony Discord", "success");
    } catch (e) { toast(e.message || String(e), "error"); }
    setSharing(false);
  };

  const span = kind === "year" ? "this year" : kind === "last" ? "last month" : "this month";
  const top1 = d.top[0], maxHour = Math.max(...d.hours, 1);
  return (
    <LnPage title="Wrapped" sub="Your Roblox, told back to you. Every number comes from games you played through Moony." className="wrapped-page wx"
      actions={<Segmented value={kind} onChange={setKind} options={[{ value: "month", label: "This month" }, { value: "last", label: "Last month" }, { value: "year", label: "This year" }]} />}>
      {!d.total ? (
        <div className="wx-empty" key={kind}>
          <div className="wx-empty-art" aria-hidden><i /><i /><i /><i /><i /><i /><i /></div>
          <h2>Nothing to wrap {span} yet</h2>
          <p>Play a few games through Moony and this page turns into your story: hours played, your top games, when you play most and your longest streak, plus a card you can save and post.</p>
        </div>
      ) : (
        <div className="wx-story" key={kind}>
          <Section className="wx-hero">{(on) => <>
            <span className="wx-kicker"><Sparkles size={15} /> {d.label}{launchAs?.name ? ` · @${launchAs.name}` : ""}</span>
            <div className="wx-big"><b><CountUp value={d.total} run={on} format={bigHours} /></b><span>{bigUnit(d.total)}</span></div>
            <p className="wx-lede">played across <b>{d.games} game{d.games === 1 ? "" : "s"}</b> in <b>{d.count} session{d.count === 1 ? "" : "s"}</b>, on <b>{d.daysPlayed} different day{d.daysPlayed === 1 ? "" : "s"}</b>.</p>
          </>}</Section>

          {top1 && (
            <Section className="wx-top">
              <h2 className="wx-h">Your top game</h2>
              <div className="wx-champ">
                {top1.icon ? <img src={top1.icon} alt="" className="wx-champ-art" /> : <div className="wx-champ-art blank"><Trophy size={36} /></div>}
                <div>
                  <b className="wx-champ-name">{top1.name}</b>
                  <p><span className="wx-num">{hrs(top1.secs)}</span> · {Math.round((top1.secs / d.total) * 100)}% of all your play {span}</p>
                </div>
              </div>
              {d.top.length > 1 && (
                <ol className="wx-list" start={2}>
                  {d.top.slice(1).map((t, i) => (
                    <li key={t.u} style={{ "--w": `${(t.secs / top1.secs) * 100}%`, "--i": i }}>
                      <span className="wx-rank">{i + 2}</span>
                      {t.icon ? <img src={t.icon} alt="" /> : <i className="wx-noart" />}
                      <div className="wx-bar"><b>{t.name}</b><em /></div>
                      <span className="wx-num">{hrs(t.secs)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </Section>
          )}

          <Section className="wx-rhythm">
            <h2 className="wx-h">{d.vibe}</h2>
            <p className="wx-sub">Most of your sessions start around <b>{clock(d.peak)}</b>{d.favDay ? <>, and <b>{d.favDay}</b> is your biggest day of the week</> : null}.</p>
            <div className="wx-clock" role="img" aria-label={`Play time by hour of day, peak at ${clock(d.peak)}`}>
              {d.hours.map((s, h) => <i key={h} className={h === d.peak ? "pk" : ""} style={{ "--h": `${Math.max(3, (s / maxHour) * 100)}%`, "--i": h }} />)}
            </div>
            <div className="wx-clock-axis"><span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>11 PM</span></div>
          </Section>

          <Section className="wx-records">{(on) => <>
            <h2 className="wx-h">Records</h2>
            <div className="wx-tiles">
              <div className="wx-tile"><Flame size={18} /><b><CountUp value={d.streak} run={on} format={(v) => Math.round(v)} /></b><span>day streak, your longest run of days in a row</span></div>
              {d.longest && <div className="wx-tile"><Timer size={18} /><b>{hrs(d.longest.secs)}</b><span>longest session, in {d.longest.name}</span></div>}
              {d.bestDay && <div className="wx-tile"><Moon size={18} /><b>{hrs(d.bestDay.secs)}</b><span>on {dayName(d.bestDay.day)}, your biggest day</span></div>}
              <div className="wx-tile"><Trophy size={18} /><b>{hrs(d.avg)}</b><span>an average session</span></div>
            </div>
          </>}</Section>

          <Section className="wx-share">
            <canvas ref={cv} width={W} height={H} className="wrapped-card" />
            <div className="wx-share-side">
              <h2 className="wx-h">Your card</h2>
              <p className="wx-sub">One image with all of it, sized 1080×1350 for TikTok, Instagram and Discord.</p>
              <div className="wx-actions">
                <button className="btn primary lg" onClick={save}><Download size={15} /> Save image</button>
                {window.orbit?.shareWrapped && <button className="btn lg" onClick={share} disabled={sharing}><Share2 size={15} /> {sharing ? "Posting…" : "Share to Discord"}</button>}
              </div>
            </div>
          </Section>
        </div>
      )}
    </LnPage>
  );
}
