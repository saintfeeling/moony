const desktop = typeof window !== "undefined" ? window.orbit : undefined;
export const isDesktop = !!desktop?.isDesktop;

import { cached, prune, read, keyOf } from "./apicache";

const store = typeof localStorage !== "undefined" ? localStorage : null;
const netEvent = (online) => window.dispatchEvent(new CustomEvent("moony:net", { detail: online }));
if (store) setTimeout(() => { try { prune(store); } catch { /* storage blocked */ } }, 8000);

/** The last saved copy of a call, whatever its age (for showing something instantly on start). */
export const cachedCopy = (method, ...args) => (store ? read(store, keyOf(method, args))?.data ?? null : null);

/** The same call without the cache, for numbers that should be live. */
export const apiFresh = (method, ...args) => rawApi(method, ...args);

export function api(method, ...args) {
  return store ? cached(store, method, args, () => rawApi(method, ...args), netEvent) : rawApi(method, ...args);
}

async function rawApi(method, ...args) {
  if (isDesktop) return desktop.api(method, ...args);
  const res = await fetch(`/__orbit/${method}`, { method: "POST", body: JSON.stringify(args) });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error);
  return json.data;
}

export const auth = desktop?.auth ?? null;
export const playtimeApi = desktop?.playtime ?? null;
export const discordApi = desktop?.discord ?? null;
export const notifyApi = desktop?.notify ?? null;
export const modsApi = desktop?.mods ?? null;

export async function launchGame(placeId, opts = {}) {
  if (isDesktop) return desktop.launch({ placeId, ...opts });
  if (!placeId) return { ok: false, error: "Joining friends works in the desktop app" };
  window.location.href = `roblox://placeId=${placeId}${opts.jobId ? `&gameInstanceId=${opts.jobId}` : ""}${opts.linkCode ? `&linkCode=${opts.linkCode}` : ""}`;
  return { ok: true };
}

export const robloxInstall = () => (isDesktop ? desktop.install() : Promise.resolve(null));
export const setFpsCap = (fps) => (isDesktop ? desktop.setFps(fps) : Promise.resolve({ ok: false, error: "Only available in the desktop app" }));
export const win = desktop?.win ?? null;

/** Open Roblox Studio; if it isn't installed, open Roblox's Studio download page instead. */
export async function openStudio() {
  const opened = desktop?.openStudio ? await desktop.openStudio().catch(() => false) : false;
  if (!opened) window.open("https://create.roblox.com/download/studio");
  return opened;
}

/** Whether Roblox Studio is on this PC; null outside the desktop app. */
export const hasStudio = () => (desktop?.findStudio ? desktop.findStudio().catch(() => null) : Promise.resolve(null));
export const startupApi = desktop?.startup ?? null;
export const avatarApi = desktop?.avatar ?? null;
export const gameViewApi = desktop?.gameView ?? null;
export const fflagsApi = desktop?.fflags ?? null;
export const displayApi = desktop?.display ?? null;
export const openRobloxPage = (accountId, url) => (desktop?.openRobloxPage ? desktop.openRobloxPage(accountId, url) : Promise.reject(new Error("Works in the desktop app")));
