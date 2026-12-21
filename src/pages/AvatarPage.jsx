import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, Download, LogIn, Shirt, Sparkles, UserRound } from "lucide-react";
import * as THREE from "three";
import { CHAMS, BACKDROPS, exportBackground } from "../components/avatarFx";
import { useApp } from "../lib/store";
import { avatarApi } from "../lib/bridge";
import { Avatar3D } from "../components/Avatar3D";
import { Empty, ErrorState, Img, Segmented, Skeleton } from "../components/ui";

const CATS = [
  ["wearing", "Wearing"], ["outfits", "Outfits"], ["hats", "Hats"], ["hair", "Hair"], ["face", "Face accessories"], ["neck", "Neck"],
  ["shoulder", "Shoulder"], ["front", "Front"], ["back", "Back"], ["waist", "Waist"], ["shirts", "Shirts"], ["pants", "Pants"],
  ["tshirts", "T-shirts"], ["jackets", "Jackets"], ["sweaters", "Sweaters"], ["shorts", "Shorts"], ["dresses", "Dresses"],
  ["faces", "Faces"], ["heads", "Heads"], ["animations", "Animations"],
];
// Slices of CATS shown as labelled rows instead of one long sideways strip.
const CAT_GROUPS = [["Your look", 0, 2], ["Accessories", 2, 10], ["Clothing", 10, 17], ["Body", 17, 20]];
const SINGLE = new Set([2, 11, 12, 17, 18]);

import { LnPage, LnPanel } from "../components/LnPage";

export default function AvatarPage() {
  const { launchAs, signIn, toast, settings, updateSettings } = useApp();
  const fx = { cham: "none", bg: "studio", tag: true, text: "", shape: "square", ...settings.avatarFx };
  const setFx = (patch) => updateSettings({ avatarFx: { ...fx, ...patch } });
  const viewer = useRef(null);
  const tagText = fx.tag ? fx.text || launchAs?.displayName || launchAs?.name || "" : "";
  const [cat, setCat] = useState("wearing");
  const [wearing, setWearing] = useState({ status: "loading", data: null, error: null });
  const [list, setList] = useState({ status: "idle", items: [], next: null });
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);

  const loadWearing = useCallback(() => {
    if (!launchAs) return;
    avatarApi.state(launchAs.id).then((data) => setWearing({ status: "ready", data, error: null })).catch((e) => setWearing({ status: "error", data: null, error: e.message }));
  }, [launchAs]);
  useEffect(loadWearing, [loadWearing]);

  const loadList = useCallback(async (more) => {
    if (!launchAs || cat === "wearing") return;
    setList((p) => ({ ...p, status: more ? "more" : "loading", ...(more ? {} : { items: [] }) }));
    try {
      if (cat === "outfits") setList({ status: "ready", items: await avatarApi.outfits(launchAs.id), next: null });
      else {
        const r = await avatarApi.inventory(launchAs.id, cat, more ? list.next : "");
        setList((p) => ({ status: "ready", items: more ? [...p.items, ...r.items] : r.items, next: r.next }));
      }
    } catch (e) { setList({ status: "error", items: [], next: null, error: e.message }); }
  }, [launchAs, cat, list.next]);
  useEffect(() => { loadList(false); }, [cat, launchAs?.id]);

  const change = async (fn, done) => {
    setBusy(true);
    try {
      await fn();
      toast(done, "success");
      loadWearing();
      setTimeout(() => setVersion((v) => v + 1), 1800);
    } catch (e) { toast(e.message.replace(/^.*Error: /, ""), "error"); }
    setBusy(false);
  };

  const worn = wearing.data?.assets || [];
  const isWorn = (id) => worn.some((a) => a.id === id);
  const toggle = (item) => {
    let next;
    if (isWorn(item.id)) next = worn.filter((a) => a.id !== item.id);
    else next = [...worn.filter((a) => !(SINGLE.has(item.typeId) && a.assetType?.id === item.typeId)), { id: item.id }];
    change(() => avatarApi.wear(launchAs.id, next), isWorn(item.id) ? `Took off ${item.name}` : `Wearing ${item.name}`);
  };

  if (!launchAs || !avatarApi) {
    return (
      <div className="page">
        <div className="page-head"><h1>Avatar</h1><p>Change your Roblox avatar without leaving Moony.</p></div>
        <Empty icon={UserRound} title="Sign in to edit your avatar" text="Your avatar, items and outfits load once you're signed in."
          action={avatarApi ? <button className="btn primary" onClick={() => signIn()}><LogIn size={14} /> Sign in</button> : null} />
      </div>
    );
  }

  return (
    <LnPage title="Avatar" sub="Changes are saved to your Roblox avatar straight away." className="avatar-page">
      <div className="avatar-layout">
        <div className="avatar-stage">
          <Avatar3D userId={launchAs.id} version={version} height={560} cham={fx.cham} backdrop={fx.bg} tag={tagText} apiRef={viewer} />
          <div className="stage-bar">
            <Segmented value={wearing.data?.type || "R15"} onChange={(t) => change(() => avatarApi.setType(launchAs.id, t), `Body type set to ${t}`)} options={[{ value: "R6", label: "R6" }, { value: "R15", label: "R15" }]} />
            {busy && <small>Saving…</small>}
          </div>
          <AvatarFx fx={fx} setFx={setFx} placeholder={launchAs?.displayName || launchAs?.name || "Your name"} viewer={viewer} toast={toast} />
        </div>

        <div className="avatar-side">
          <div className="cat-groups">
            {CAT_GROUPS.map(([name, from, to]) => (
              <div key={name} className="cat-group">
                <span className="cat-group-name">{name}</span>
                <div className="cat-group-row">
                  {CATS.slice(from, to).map(([id, label]) => <button key={id} className={"chip" + (cat === id ? " on" : "")} aria-pressed={cat === id} onClick={() => setCat(id)}>{label}{id === "wearing" && worn.length ? <span className="count">{worn.length}</span> : null}</button>)}
                </div>
              </div>
            ))}
          </div>

          {cat === "wearing" ? (
            wearing.status === "error" ? <ErrorState message={wearing.error} onRetry={loadWearing} />
              : wearing.status === "loading" ? <ItemSkeletons />
              : !worn.length ? <Empty icon={Shirt} title="Not wearing anything" text="Pick items from the categories above." />
              : <div className="inv-grid">{worn.map((a) => <Item key={a.id} item={{ id: a.id, name: a.name, image: a.image, typeId: a.assetType?.id, sub: a.assetType?.name }} on disabled={busy} onClick={toggle} />)}</div>
          ) : list.status === "error" ? <ErrorState message={list.error} onRetry={() => loadList(false)} />
            : list.status === "loading" ? <ItemSkeletons />
            : !list.items.length ? <Empty icon={Sparkles} title="Nothing here" text={cat === "outfits" ? "You haven't saved any outfits." : "You don't own any items in this category."} />
            : (
              <>
                <div className="inv-grid">
                  {cat === "outfits"
                    ? list.items.map((o) => <Item key={o.id} item={o} disabled={busy} onClick={() => change(() => avatarApi.wearOutfit(launchAs.id, o.id), `Wearing outfit “${o.name}”`)} />)
                    : list.items.map((it) => <Item key={it.id} item={it} on={isWorn(it.id)} disabled={busy} onClick={toggle} />)}
                </div>
                {list.next && <button className="btn ghost load-more" disabled={list.status === "more"} onClick={() => loadList(true)}>{list.status === "more" ? "Loading…" : "Load more"}</button>}
              </>
            )}
        </div>
      </div>
    </LnPage>
  );
}

function Item({ item, on, disabled, onClick }) {
  return (
    <button className={"inv-item" + (on ? " on" : "")} disabled={disabled} onClick={() => onClick(item)} title={item.name}>
      <div className="inv-img"><Img src={item.image} />{on && <span className="inv-check"><Check size={12} /></span>}</div>
      <b>{item.name}</b>
      {item.sub && <small>{item.sub.replace(/([a-z])([A-Z])/g, "$1 $2")}</small>}
    </button>
  );
}
const ItemSkeletons = () => <div className="inv-grid">{Array.from({ length: 12 }, (_, i) => <div className="inv-item" key={i}><Skeleton h="auto" r={10} style={{ aspectRatio: "1" }} /><Skeleton w="80%" h={10} style={{ marginTop: 8 }} /></div>)}</div>;

const Chips = ({ label, list, value, pick }) => (
  <div className="afx-row">
    <b>{label}</b>
    <div className="afx-chips" role="radiogroup" aria-label={label}>
      {list.map((a) => (
        <button key={a.id} role="radio" aria-checked={value === a.id} className={"chip" + (value === a.id ? " on" : "")} onClick={() => pick(a.id)}>
          {a.swatch && <i style={{ background: a.swatch }} />}{a.name}
        </button>
      ))}
    </div>
  </div>
);

// Effects only show in Moony's preview and in the pictures you export. Your avatar in Roblox doesn't change.
function AvatarFx({ fx, setFx, placeholder, viewer, toast }) {
  const shot = () => {
    const v = viewer.current;
    if (!v?.snapshot) { toast("Wait for the 3D avatar to load first", "error"); return null; }
    const [w, h] = fx.shape === "wide" ? [1920, 1080] : [1080, 1080];
    const bg = exportBackground(v.fxBg || "#14151a");
    try { return v.snapshot(w, h, bg); } catch (e) { toast(e.message || String(e), "error"); return null; } finally { bg.dispose(); }
  };
  const save = async () => {
    const url = shot(); if (!url) return;
    const name = `moony-avatar-${fx.cham}-${Date.now()}`;
    if (window.orbit?.savePicture) {
      try { await window.orbit.savePicture(name, url.split(",")[1]); toast("Saved to Pictures\\Moony", "success"); } catch (e) { toast(e.message || String(e), "error"); }
    } else { const a = document.createElement("a"); a.href = url; a.download = name + ".png"; a.click(); }
  };
  const copy = async () => {
    const url = shot(); if (!url) return;
    try { await navigator.clipboard.write([new ClipboardItem({ "image/png": await (await fetch(url)).blob() })]); toast("Copied. Paste it into Discord.", "success"); }
    catch { toast("Couldn't copy the picture. Try Save instead.", "error"); }
  };
  return (
    <div className="afx">
      <Chips label="Skin" list={CHAMS} value={fx.cham} pick={(id) => setFx({ cham: id })} />
      <Chips label="Background" list={BACKDROPS} value={fx.bg} pick={(id) => setFx({ bg: id })} />
      <div className="afx-row">
        <b>Name tag</b>
        <label className="afx-check"><input type="checkbox" checked={fx.tag} onChange={(e) => setFx({ tag: e.target.checked })} /> Show</label>
        <input className="input afx-name" value={fx.text} maxLength={32} disabled={!fx.tag} placeholder={placeholder} onChange={(e) => setFx({ text: e.target.value })} aria-label="Name tag text" />
      </div>
      <div className="afx-row">
        <b>Picture</b>
        <Segmented value={fx.shape} onChange={(v) => setFx({ shape: v })} options={[{ value: "square", label: "Square" }, { value: "wide", label: "Wide 16:9" }]} />
        <button className="btn ghost sm" onClick={copy}><Copy size={13} /> Copy</button>
        <button className="btn primary sm" onClick={save}><Download size={13} /> Save picture</button>
      </div>
      <small className="afx-note">Effects show only here and in your pictures. Your avatar in Roblox doesn't change.</small>
    </div>
  );
}
