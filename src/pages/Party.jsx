import { useMemo, useState } from "react";
import { Copy, Crown, LogOut, PartyPopper, Search, Users, X } from "lucide-react";
import { useApp } from "../lib/store";
import { Avatar, Empty } from "../components/ui";

// What the leader is doing, and what that means for the party.
const STATE = {
  playing: ["live", "In a game", "You'll follow them into their server"],
  joining: ["live", "Joining", "Putting you in their server now"],
  hidden: ["warn", "Joins are private", "They're in a game, but their Roblox privacy stops friends joining"],
  online: ["idle", "Online", "Waiting for them to join a game"],
  offline: ["off", "Offline", "Waiting for them to come online"],
};
const GROUPS = [[2, "In a game"], [1, "Online"], [0, "Offline"]];
import { LnPage, LnPanel } from "../components/LnPage";

export default function Party() {
  const { friends, party, setParty, launchAs, toast, setPage } = useApp();
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const f = friends.data.filter((x) => !q || `${x.displayName} ${x.name}`.toLowerCase().includes(q.toLowerCase()));
    return GROUPS.map(([type, label]) => [label, f.filter((x) => Math.min(2, x.presence?.type || 0) === type)]).filter(([, l]) => l.length);
  }, [friends.data, q]);

  if (!launchAs) return (
    <div className="page"><div className="page-head"><h1>Party</h1><p>Follow a friend into every server they join.</p></div>
      <Empty icon={PartyPopper} title="Sign in to start a party" text="Party follows a friend into their servers, so it needs your Roblox account." action={<button className="btn primary" onClick={() => setPage("accounts")}>Sign in</button>} />
    </div>
  );

  const invite = () => {
    const leader = party?.leader || launchAs;
    navigator.clipboard?.writeText(`Join my Moony party! Open Moony, go to Party and follow ${leader.displayName} (@${leader.name}). Get Moony: https://moonylauncher.xyz`);
    toast("Invite copied. Paste it to your friends.", "success");
  };
  const follow = (f) => { setParty({ leader: { id: f.id, displayName: f.displayName, name: f.name, avatar: f.avatar }, since: Date.now(), state: null, lastJob: null }); toast(`Following ${f.displayName}`, "success"); };
  const [tone, label, detail] = STATE[party?.state] || ["idle", "Checking", "Looking up where they are"];

  return (
    <LnPage title="Party" sub="Pick a leader. Whenever they join a server, Moony puts you in the same one." className="pt5"
      actions={<button className="btn secondary" onClick={invite}><Copy size={14} /> Copy invite</button>}
      side={<LnPanel title="How it works">
        <ol className="pt5-how ln-steps">
          <li><b>Everyone opens Party</b><span>Each friend opens Moony and comes to this page.</span></li>
          <li><b>Follow the same leader</b><span>Pick one friend. Everyone follows that person.</span></li>
          <li><b>The leader just plays</b><span>When they join or hop servers, the whole party follows.</span></li>
        </ol>
      </LnPanel>}>
      {party?.leader ? (
        <section className="pt5-lead">
          <Avatar src={party.leader.avatar} size={72} />
          <div className="pt5-who">
            <span className="pt5-tag"><Crown size={12} /> You're following</span>
            <h2>{party.leader.displayName}</h2>
            <small>@{party.leader.name}</small>
          </div>
          <div className="pt5-state">
            <span className={"pt5-pill " + tone}><i />{label}</span>
            {party.where && party.state !== "offline" && <b>{party.where}</b>}
            <small>{detail}</small>
          </div>
          <button className="btn ghost" onClick={() => { setParty(null); toast("Left the party"); }}><LogOut size={14} /> Leave</button>
        </section>
      ) : null}

      <div className="pt5-bar">
        <h3><Users size={15} /> {party?.leader ? "Follow someone else" : "Pick a leader"}</h3>
        <label className="search-field sm pt5-search">
          <Search size={14} />
          <input placeholder="Search friends" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button className="clear" onClick={() => setQ("")} aria-label="Clear"><X size={13} /></button>}
        </label>
      </div>

      {friends.status === "loading" ? <p className="muted">Loading friends…</p> : !groups.length ? (
        <Empty icon={Users} title="No friends found" text={q ? "Try a different name." : "Your Roblox friends show up here."} />
      ) : groups.map(([title, list]) => (
        <section key={title} className="pt5-group">
          <h4>{title}<span>{list.length}</span></h4>
          <div className="pt5-list">
            {list.map((f) => {
              const lead = party?.leader?.id === f.id;
              return (
                <div key={f.id} className={"pt5-row" + (lead ? " lead" : "")}>
                  <Avatar src={f.avatar} size={40} status={f.presence?.type} />
                  <div className="pt5-name"><b>{f.displayName}</b><small>{f.presence?.type === 2 ? f.presence.lastLocation || "In a game" : `@${f.name}`}</small></div>
                  {lead ? <span className="pt5-you"><Crown size={12} /> Leader</span> : <button className="btn sm secondary" onClick={() => follow(f)}>Follow</button>}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </LnPage>
  );
}
