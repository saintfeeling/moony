// Says whether a pasted "private server" link really goes to Roblox, or looks like a beaming/phishing link.
const REAL = /^(www\.|web\.)?roblox\.com$|^ro\.blox\.com$/i;
const SHORT = /^(bit\.ly|tinyurl\.com|t\.co|cutt\.ly|is\.gd|rb\.gy|shorturl\.at|goo\.gl|tiny\.cc|rebrand\.ly|linktr\.ee)$/i;

export function checkLink(text) {
  const raw = String(text || "").trim();
  if (/^javascript:/i.test(raw)) return { ok: false, verdict: "danger", why: "This is code, not a link. Pasting it can steal your account." };
  let u;
  try { u = new URL(/^[a-z]+:\/\//i.test(raw) ? raw : "https://" + raw); } catch { return { ok: false, verdict: "invalid", why: "That isn't a link." }; }
  const host = u.hostname.toLowerCase();
  if (u.protocol !== "https:" && u.protocol !== "http:") return { ok: false, verdict: "danger", why: "This link doesn't open a web page." };
  if (SHORT.test(host)) return { ok: false, verdict: "warn", why: `${host} hides where the link really goes. Real private server links start with roblox.com.` };
  if (!REAL.test(host)) {
    const looks = /r[o0]b[l1i]?[o0]x|rblx|roblox/i.test(host.replace(/\./g, ""));
    return { ok: false, verdict: "danger", why: looks ? `${host} is pretending to be Roblox. This is a fake server link, often used to steal accounts.` : `${host} is not Roblox. Real private server links start with roblox.com.` };
  }
  if (u.username || u.password) return { ok: false, verdict: "danger", why: "This link hides its real address." };
  const code = u.searchParams.get("privateServerLinkCode");
  const place = u.pathname.match(/\/games\/(\d+)/)?.[1];
  if (code && place) return { ok: true, verdict: "safe", kind: "direct", placeId: Number(place), linkCode: code };
  if (/\/share/i.test(u.pathname) && u.searchParams.get("code") && /server/i.test(u.searchParams.get("type") || "")) return { ok: true, verdict: "safe", kind: "share", code: u.searchParams.get("code") };
  return { ok: false, verdict: "warn", why: "This is a real Roblox link, but not a private server invite." };
}
