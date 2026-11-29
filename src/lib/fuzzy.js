// Edit distance where swapping two neighbouring letters counts as one typo.
export function dist(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}

// Words from known game names that are a typo or two away from what was typed.
export function suggest(query, names, max = 3) {
  const q = query.toLowerCase().trim();
  if (q.length < 3) return [];
  const words = new Set(names.flatMap((n) => (n || "").toLowerCase().match(/[a-z0-9]{3,}/g) || []));
  const limit = q.length <= 5 ? 1 : 2;
  return [...words].map((w) => [w, dist(q, w)]).filter(([w, n]) => n > 0 && n <= limit && w !== q).sort((a, b) => a[1] - b[1] || a[0].length - b[0].length).slice(0, max).map(([w]) => w);
}
