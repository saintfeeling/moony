// Turns raw error text into a plain sentence that says what to do next.
const RULES = [
  [/failed to fetch|networkerror|network error|enotfound|econn|etimedout|timed? ?out|didn't answer/i, "Can't reach Roblox. Check your internet, then try again."],
  [/\b429\b|rate.?limit|too many requests/i, "Roblox is busy right now. Wait a few seconds, then try again."],
  [/\b40[13]\b|expired|unauthori[sz]ed/i, "Roblox signed you out. Sign in again from Accounts, then try again."],
  [/\b5\d\d\b/, "Roblox is having trouble right now. Try again in a minute."],
  [/\b404\b/, "Roblox couldn't find that. It may have been removed or made private."],
];

export function friendly(msg) {
  const m = String(msg ?? "").trim();
  for (const [re, text] of RULES) if (re.test(m)) return text;
  // Already a readable sentence from our own code: keep it.
  if (m && m.length < 160 && !/https?:|\bat \w+ \(|\bHTTP\b|\bAPI\b|undefined|null|\[object/i.test(m)) return m;
  return "Something went wrong. Try again, and restart Moony if it keeps happening.";
}
