import { useEffect, useState } from "react";
import { Check, Loader2, MapPin } from "lucide-react";
import { useApp } from "../lib/store";
import { REGIONS } from "../lib/regions";
import { REGION_PROBES, rankRegions, timeRegion } from "../lib/netcheck";

const label = (v) => REGIONS.find((r) => r.value === v)?.label || v;

// After a network check: times each region and offers to lock servers to the closest one.
export function RegionSuggest() {
  const { settings, updateSettings, toast } = useApp();
  const [rank, setRank] = useState(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const ms = {};
      for (const [region, dcs] of Object.entries(REGION_PROBES)) {
        const t = (await Promise.all(dcs.map((d) => timeRegion(d)))).filter((v) => v != null);
        ms[region] = t.length ? Math.min(...t) : null;
      }
      if (live) setRank(rankRegions(ms));
    })();
    return () => { live = false; };
  }, []);
  if (!rank) return <div className="rsug rsug-msg"><Loader2 size={16} className="spin" /><b>Finding your closest region…</b></div>;
  if (!rank.length) return <div className="rsug rsug-msg"><MapPin size={16} /><b>Couldn't time the regions. Check your internet and test again.</b></div>;
  const top = rank[0], locked = settings.regionLock === top.value;
  const slowest = rank[rank.length - 1].ms;
  return (
    <div className="rsug">
      <div className="rsug-head">
        <div className="grow"><b>{label(top.value)} is closest to you</b><small>{locked ? "Play already looks for servers there first." : "Lock servers to it and Play picks one there, so hits register sooner."}</small></div>
        {locked ? <span className="rsug-on"><Check size={14} /> Locked</span>
          : <button className="btn primary sm" onClick={() => { updateSettings({ regionLock: top.value }); toast(`Servers locked to ${label(top.value)}. Change it any time in Settings.`, "success"); }}>Lock to {label(top.value)}</button>}
      </div>
      <div className="rsug-bars">
        {rank.map((r) => (
          <div key={r.value} className={"rsug-row" + (r === top ? " top" : "")}>
            <span>{label(r.value)}</span>
            <i><em style={{ width: `${Math.max(6, (r.ms / slowest) * 100)}%` }} /></i>
            <b>{r.ms} ms</b>
          </div>
        ))}
      </div>
    </div>
  );
}
