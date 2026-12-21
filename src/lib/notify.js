// Friend activity for the notifications centre. Kept in memory for this run only, newest first.
const MAX = 30;
let items = [];
const subs = new Set();

export function pushActivity(item, now = Date.now()) {
  items = [{ at: now, ...item }, ...items].slice(0, MAX);
  subs.forEach((f) => f(items));
}
export const activity = () => items;
export const onActivity = (f) => { subs.add(f); return () => subs.delete(f); };

// How many entries are newer than the moment the centre was last opened.
export const unread = (list, seenAt) => list.filter((n) => n.at > (seenAt || 0)).length;
