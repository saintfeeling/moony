// Small tallies Moony keeps on this PC for things the play log can't see (codes copied, friends joined…).
// Achievements read them; nothing here leaves the PC.
const KEY = "moony:counts";
const ls = () => (typeof localStorage !== "undefined" ? localStorage : null);

export function counts() {
  try { return JSON.parse(ls()?.getItem(KEY) || "{}") || {}; } catch { return {}; }
}

export function bump(name, by = 1) {
  const s = ls(); if (!s) return;
  const c = counts();
  c[name] = (c[name] || 0) + by;
  try { s.setItem(KEY, JSON.stringify(c)); } catch { /* storage full or blocked */ }
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("moony:counts", { detail: c }));
}
