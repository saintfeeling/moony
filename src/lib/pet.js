// Momo grows with you: XP and level come from your saved playtime, so nothing new is stored.
// XP = minutes played + 50 for every day you played at least 15 minutes. Level = floor(sqrt(xp / 60)) + 1.
const ACTIVE = 900; // seconds in a day that count it as played
export const HATS = [
  { id: "beanie", name: "Beanie", level: 2 }, { id: "cap", name: "Cap", level: 3 }, { id: "headphones", name: "Headphones", level: 4 },
  { id: "flower", name: "Flower", level: 6 }, { id: "crown", name: "Crown", level: 8 }, { id: "wizard", name: "Wizard hat", level: 10 }, { id: "halo", name: "Halo", level: 13 },
];
export const xpForLevel = (l) => 60 * (l - 1) ** 2;
const key = (d) => d.toISOString().slice(0, 10);

export function petStats(playtime, today = new Date()) {
  const days = playtime?.days || {};
  const fromDays = Object.values(days).reduce((n, s) => n + s, 0);
  const fromGames = Object.values(playtime?.games || {}).reduce((n, g) => n + (g.seconds || 0), 0);
  const minutes = Math.floor(Math.max(fromDays, fromGames) / 60);
  const active = Object.values(days).filter((s) => s >= ACTIVE).length;
  const xp = minutes + active * 50;
  const level = Math.floor(Math.sqrt(xp / 60)) + 1;
  // Streak: days in a row with 15+ minutes, ending today (or yesterday if today isn't played yet).
  const d = new Date(today); let streak = 0;
  if ((days[key(d)] || 0) < ACTIVE) d.setUTCDate(d.getUTCDate() - 1);
  while ((days[key(d)] || 0) >= ACTIVE) { streak++; d.setUTCDate(d.getUTCDate() - 1); }
  const lastDay = Object.keys(days).filter((k) => days[k] > 0).sort().pop();
  const idleDays = lastDay ? Math.floor((Date.parse(key(today)) - Date.parse(lastDay)) / 864e5) : 99;
  const mood = streak >= 3 ? "happy" : idleDays >= 3 ? "sleep" : "idle";
  const from = xpForLevel(level), to = xpForLevel(level + 1);
  return { xp, level, streak, mood, progress: (xp - from) / (to - from), toNext: to - xp, unlocked: HATS.filter((h) => h.level <= level).map((h) => h.id), next: HATS.find((h) => h.level > level) || null };
}

// Momo's form: changes at levels 10, 20 and 30.
export const FORMS = [{ id: "aurora", name: "Aurora spirit", level: 30 }, { id: "frost", name: "Frost spirit", level: 20 }, { id: "snow", name: "Snow sprite", level: 10 }, { id: "baby", name: "Little Momo", level: 1 }];
export const formFor = (level) => FORMS.find((f) => level >= f.level);
