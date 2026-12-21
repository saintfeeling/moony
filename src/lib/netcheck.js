// avg / jitter / loss from ping samples (-1 = no reply).
export function summarize(samples = []) {
  const ok = samples.filter((v) => v > 0);
  if (!ok.length) return { avg: null, jitter: null, loss: samples.length ? 100 : null };
  const avg = Math.round(ok.reduce((a, b) => a + b, 0) / ok.length);
  const jitter = ok.length > 1 ? Math.round(ok.slice(1).reduce((a, v, i) => a + Math.abs(v - ok[i]), 0) / (ok.length - 1)) : 0;
  return { avg, jitter, loss: Math.round(((samples.length - ok.length) / samples.length) * 100) };
}

// Lag detective: walk outward from your PC and blame the first hop that looks bad.
export function verdict({ router, roblox, server }) {
  if (router?.avg == null && roblox?.avg == null) return { tone: "bad", title: "You look offline", text: "Neither your router nor Roblox answered. Check your Wi-Fi or cable." };
  if (router && (router.loss > 5 || router.avg > 25 || router.jitter > 15)) return { tone: "bad", title: "Your Wi-Fi or home network", text: `Even your router is slow (${router.avg ?? "—"} ms, ${router.loss}% lost). Move closer to the router, use a cable, or stop big downloads on other devices.` };
  if (roblox && (roblox.loss > 3 || roblox.avg > 130 || roblox.jitter > 30)) return { tone: "ok", title: "Your internet connection", text: `Your home network is fine, but the way to Roblox is slow or unsteady (${roblox.avg ?? "—"} ms, ±${roblox.jitter ?? "—"} ms). Pause downloads and streams, or try again later.` };
  if (server?.avg != null && roblox?.avg != null && server.avg - roblox.avg > 90) return { tone: "ok", title: "The game server is far away", text: `Your connection is good (${roblox.avg} ms to Roblox) but this server is ${server.avg} ms. Use Best server on the game page to hop somewhere closer.` };
  return { tone: "good", title: "Your connection looks good", text: "Router, internet and Roblox all answered quickly and steadily. If a game still lags, it's likely the server itself or your PC." };
}

// Closest region: time small HTTPS requests to cloud data centres near Roblox's, per region. Real round trips, no guesses.
export const REGION_PROBES = { na: ["us-east-1", "us-west-2"], eu: ["eu-central-1", "eu-west-2"], asia: ["ap-southeast-1", "ap-northeast-1"], oce: ["ap-southeast-2"], sa: ["sa-east-1"] };
export async function timeRegion(dc, rounds = 4) {
  const url = `https://dynamodb.${dc}.amazonaws.com/ping`;
  const times = [];
  for (let i = 0; i < rounds; i++) {
    const t = performance.now();
    try { await fetch(`${url}?t=${Date.now()}`, { mode: "no-cors", cache: "no-store" }); } catch { return null; }
    times.push(performance.now() - t);
  }
  return Math.round(Math.min(...times.slice(1))); // the first round pays for the connection setup
}
// { na: 120, eu: 30, ... } -> regions fastest first, ignoring ones that didn't answer.
export const rankRegions = (ms) => Object.entries(ms).filter(([, v]) => v != null).sort((a, b) => a[1] - b[1]).map(([value, v]) => ({ value, ms: v }));
