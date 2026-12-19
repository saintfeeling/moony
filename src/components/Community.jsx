import { useEffect, useRef, useState } from "react";
import { Check, Gift, Lock, X } from "lucide-react";
import { useApp } from "../lib/store";
import { DISCORD_URL } from "../lib/links";
import { adventDays, loadNews, redeem, rewardName } from "../lib/rewards";
import { Modal } from "./ui";
import "../design/community.css";

const safeUrl = (u) => (/^https:\/\//.test(u || "") ? u : null);

// The redeem window: a code box, then the advent row underneath when one is running.
export function RedeemDialog({ open, onClose }) {
  const { settings, updateSettings, toast } = useApp();
  const unlocked = settings.unlocked || [];
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [news, setNews] = useState(null);
  const input = useRef(null);
  useEffect(() => {
    if (!open) return;
    setResult(null); setCode("");
    loadNews().then(setNews).catch(() => setNews(null));
    setTimeout(() => input.current?.focus(), 60);
  }, [open]);
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const r = await redeem(code, unlocked);
    setBusy(false);
    if (!r.ok) return setResult({ ok: false, text: r.reason });
    updateSettings({ unlocked: [...unlocked, r.item], palette: r.item });
    setResult({ ok: true, text: `Unlocked ${rewardName(r.item)}. It's your theme now, and you can switch any time in Themes.` });
    toast(`${rewardName(r.item)} unlocked`, "success");
    setCode("");
  };
  const days = adventDays(news, unlocked);
  return (
    <Modal open={open} onClose={onClose} width={860} label="Redeem a code">
      <div className="rd">
        <h2>Redeem a code</h2>
        <p className="rd-sub">Codes are posted in the Moony Discord. Each one unlocks something for your app.</p>
        <form className="rd-form" onSubmit={submit}>
          <input ref={input} value={code} onChange={(e) => { setCode(e.target.value); setResult(null); }} placeholder="MOON-XXXX-XX" spellCheck={false} autoComplete="off" aria-label="Code" maxLength={32} />
          <button className="btn primary" disabled={busy || !code.trim()}>{busy ? "Checking…" : "Redeem"}</button>
        </form>
        <p className={"rd-result" + (result ? (result.ok ? " ok" : " bad") : "")} role="status">{result?.text || "\u00a0"}</p>
        {days.length > 0 && (
          <>
            <div className="rd-days">
              {days.map((d) => (
                <div key={d.date} className={"rd-day " + d.state}>
                  <b>{Number(d.date.slice(8))}</b>
                  <span>{{ have: "Unlocked", today: "Today", missed: "Missed", next: "Tomorrow", locked: "Locked" }[d.state]}</span>
                  <p>{d.name || "???"}</p>
                  {d.state === "have" ? <Check size={14} className="rd-ic" /> : d.state === "locked" ? <Lock size={13} className="rd-ic" /> : null}
                </div>
              ))}
            </div>
            <p className="rd-note">One new code a day. Miss a day and that theme is gone. <a href={DISCORD_URL} target="_blank" rel="noreferrer">Open the Discord</a></p>
          </>
        )}
      </div>
    </Modal>
  );
}

// A button that opens the redeem window, for pages that want one.
export function RedeemButton({ className = "btn" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={className} onClick={() => setOpen(true)}><Gift size={15} /> Redeem a code</button>
      <RedeemDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}

// The slim strip at the top of Home. Its words come from news.json, so it changes without an update.
export function NewsBanner() {
  const { settings, updateSettings } = useApp();
  const [b, setB] = useState(null);
  const [redeemOpen, setRedeemOpen] = useState(false);
  useEffect(() => {
    let alive = true;
    loadNews().then((n) => {
      const x = n?.banner;
      if (!alive || !x?.id || !x.title) return;
      if (x.until && Date.parse(x.until) < Date.now()) return;
      setB(x);
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  if (!b || settings.newsDismissed === b.id) return null;
  const buttons = (b.buttons || []).filter((x) => x.label && (x.action === "redeem" || safeUrl(x.url))).slice(0, 2);
  return (
    <div className="nb" role="region" aria-label="News">
      <span className="nb-ic"><Gift size={18} /></span>
      <div className="nb-tx"><b>{b.title}</b>{b.text && <span>{b.text}</span>}</div>
      <div className="nb-btns">
        {buttons.map((x, i) => x.action === "redeem"
          ? <button key={i} className={"btn sm" + (i === 0 ? " primary" : "")} onClick={() => setRedeemOpen(true)}>{x.label}</button>
          : <a key={i} className={"btn sm" + (i === 0 ? " primary" : "")} href={safeUrl(x.url)} target="_blank" rel="noreferrer">{x.label}</a>)}
      </div>
      <button className="nb-x" onClick={() => updateSettings({ newsDismissed: b.id })} aria-label="Hide this news"><X size={15} /></button>
      <RedeemDialog open={redeemOpen} onClose={() => setRedeemOpen(false)} />
    </div>
  );
}
