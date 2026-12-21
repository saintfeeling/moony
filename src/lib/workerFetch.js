// Calls to the moony-bot worker. In the desktop app they go through the Rust host (the same path as Roblox and
// lyrics requests), so they don't depend on the webview's network stack, CORS or a proxy/filter on workers.dev.
const b64ToBytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));

export async function workerFetch(url, init = {}) {
  const tauri = typeof window !== "undefined" && window.__TAURI_INTERNALS__;
  if (!tauri) return fetch(url, init);
  const req = { url: String(url), method: init.method || "GET", headers: { ...(init.headers || {}) } };
  if (typeof init.body === "string") req.body = init.body;
  const r = await tauri.invoke("ipc", { channel: "http", args: [req] });
  const body = r.status === 204 || r.status === 304 ? null : r.b64 != null ? b64ToBytes(r.b64) : r.text;
  return new Response(body, { status: r.status, headers: r.headers });
}
