import { useEffect, useRef } from "react";
import { useApp } from "../../lib/store";
import { sfx } from "../../lib/sounds";
import { pushActivity } from "../../lib/notify";

const where = (f) => (f.presence?.type === 2 ? String(f.presence.placeId ?? f.presence.rootPlaceId ?? f.presence.lastLocation ?? "game") : null);

// A toast when a friend starts a game, with a Join button. The first friends load only sets the baseline.
export function FriendAlerts() {
  const { friends, toast, joinFriend, settings } = useApp();
  const seen = useRef(null);
  useEffect(() => {
    if (friends.status !== "ready") return;
    const now = new Map(friends.data.map((f) => [f.id, where(f)]));
    const before = seen.current;
    seen.current = now;
    if (!before) return;
    const started = friends.data.filter((f) => where(f) && where(f) !== before.get(f.id));
    for (const f of started) pushActivity({ kind: "friend", friend: f, text: `${f.displayName || f.name} started ${f.presence.lastLocation || "a game"}` });
    if (settings.friendAlerts === false) return;
    for (const f of started.slice(0, 2)) toast(`${f.displayName || f.name} started ${f.presence.lastLocation || "a game"}`, "info", { action: { label: "Join", run: () => joinFriend(f) } });
    if (started.length) sfx("toggle");
  }, [friends, toast, joinFriend, settings.friendAlerts]);
  return null;
}
