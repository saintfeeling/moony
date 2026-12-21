// Settings sync through the moony-bot worker. The sync key is a random secret made on this PC;
// the worker keeps its hash and refuses any other key for that Roblox account.
import { workerFetch } from "./workerFetch.js";
export const SYNC_URL = "https://moony-bot.exodus-apez.workers.dev/sync/";
const KEY = "moony:syncKey";

// Never leaves the PC: anything that looks like a credential, plus local-only paths and pictures.
const PRIVATE = /webhook|token|cookie|secret|password|account|clientid|^bg$|custombg|^unlocked$/i;
export function shareable(settings) {
  return Object.fromEntries(Object.entries(settings || {}).filter(([k]) => !PRIVATE.test(k)));
}

export function syncKey() {
  let k = localStorage.getItem(KEY);
  if (!k) { k = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", ""); localStorage.setItem(KEY, k); }
  return k;
}
export const setSyncKey = (k) => localStorage.setItem(KEY, k.trim());

const MESSAGES = { 403: "This account's settings are locked to another sync key. Paste the key from your other PC.", 404: "Nothing saved for this account yet. Save from a PC first.", 413: "Your settings are too big to sync." };
async function call(userId, init) {
  const r = await workerFetch(SYNC_URL + userId, { ...init, headers: { "content-type": "application/json", "x-sync-secret": syncKey() } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(MESSAGES[r.status] || "The sync server had a problem. Try again later.");
  return j;
}
export const pushSettings = (userId, settings) => call(userId, { method: "PUT", body: JSON.stringify({ settings: shareable(settings) }) });
export const pullSettings = async (userId) => shareable((await call(userId)).settings);
