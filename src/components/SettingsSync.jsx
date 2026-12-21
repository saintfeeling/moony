import { useState } from "react";
import { CloudDownload, CloudUpload, Copy, KeyRound } from "lucide-react";
import { useApp } from "../lib/store";
import { friendly } from "../lib/errors";
import { pullSettings, pushSettings, setSyncKey, syncKey } from "../lib/sync";

// Save settings to the cloud for the active Roblox account, and load them on another PC with the same sync key.
export function SettingsSync({ Row }) {
  const { activeAccount, settings, updateSettings, toast } = useApp();
  const [busy, setBusy] = useState(null);
  const [paste, setPaste] = useState(null);
  const id = activeAccount?.id;
  const run = async (what) => {
    setBusy(what);
    try {
      if (what === "save") { await pushSettings(id, settings); toast?.("Settings saved to the cloud", "success"); }
      else { updateSettings(await pullSettings(id)); toast?.("Settings loaded from the cloud", "success"); }
    } catch (e) { toast?.(friendly(e.message), "error"); }
    setBusy(null);
  };
  const copy = () => navigator.clipboard.writeText(syncKey()).then(() => toast?.("Sync key copied. Keep it private."), () => toast?.("Couldn't copy the key."));
  const applyPasted = () => { if (paste.trim().length < 32) return toast?.("That key is too short. Copy it again from your other PC.", "error"); setSyncKey(paste); setPaste(null); toast?.("Sync key saved"); };
  if (!id) return null;
  return (
    <>
      <Row title="Settings sync" desc={`Keep your settings with ${activeAccount.displayName || activeAccount.label || "this account"}. Cookies, accounts and webhooks never leave this PC.`}>
        <button className="btn secondary sm" disabled={!!busy} onClick={() => run("save")}><CloudUpload size={13} /> {busy === "save" ? "Saving" : "Save"}</button>
        <button className="btn ghost sm" disabled={!!busy} onClick={() => run("load")}><CloudDownload size={13} /> {busy === "load" ? "Loading" : "Load"}</button>
      </Row>
      <Row title="Sync key" desc="Your other PCs need this key to load your settings.">
        {paste == null ? (
          <>
            <button className="btn ghost sm" onClick={copy}><Copy size={13} /> Copy key</button>
            <button className="btn ghost sm" onClick={() => setPaste("")}><KeyRound size={13} /> Use another key</button>
          </>
        ) : (
          <>
            <input className="input" style={{ width: 200 }} autoFocus placeholder="Paste the key" value={paste} onChange={(e) => setPaste(e.target.value)} onKeyDown={(e) => e.key === "Enter" && applyPasted()} />
            <button className="btn secondary sm" onClick={applyPasted}>Use</button>
            <button className="btn ghost sm" onClick={() => setPaste(null)}>Cancel</button>
          </>
        )}
      </Row>
    </>
  );
}
