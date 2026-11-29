// Removes CSS selectors whose classes appear nowhere in the app's source.
// Conservative: a selector is only dropped when a class OUTSIDE any :is()/:not()/:has()/:where() is unknown.
// Usage: node scripts/css-prune.cjs [--write]
const fs = require("fs");
const path = require("path");
const postcss = require("postcss");

const root = path.join(__dirname, "..");
const SRC = ["src", "public", "src-tauri/src"].map((d) => path.join(root, d));
const EXTRA = ["index.html", "overlay.html"].map((f) => path.join(root, f));
const SAFE = [/^lucide/, /^p\d$/, /^dark$/, /^light$/];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== "node_modules") walk(p, out); }
    else if (/\.(jsx?|mjs|cjs|html|rs|json)$/.test(e.name) && !/\.test\./.test(e.name)) out.push(p);
  }
  return out;
}

const tokens = new Set();
for (const f of [...SRC.flatMap((d) => walk(d)), ...EXTRA.filter(fs.existsSync)]) {
  for (const t of fs.readFileSync(f, "utf8").match(/[A-Za-z0-9_-]+/g) || []) tokens.add(t);
}
const prefixes = [...tokens].filter((t) => t.endsWith("-") && t.length >= 2);
const known = (c) => tokens.has(c) || SAFE.some((r) => r.test(c)) || prefixes.some((p) => c.startsWith(p));

// Split a selector list on top-level commas.
function splitList(sel) {
  const out = []; let depth = 0, cur = "";
  for (const ch of sel) {
    if (ch === "(") depth++; else if (ch === ")") depth--;
    if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
const topLevel = (sel) => { let depth = 0, out = ""; for (const ch of sel) { if (ch === "(") depth++; if (!depth) out += ch; if (ch === ")") depth--; } return out; };
const alive = (sel) => (topLevel(sel).match(/\.(-?[A-Za-z_][\w-]*)/g) || []).every((c) => known(c.slice(1)));

const write = process.argv.includes("--write");
const files = [...walk(path.join(root, "src")).filter(() => false), ...fs.readdirSync(path.join(root, "src")).filter((f) => f.endsWith(".css")).map((f) => path.join(root, "src", f)), ...fs.readdirSync(path.join(root, "src/design")).filter((f) => f.endsWith(".css")).map((f) => path.join(root, "src/design", f))];
let before = 0, after = 0;
const dead = new Map();
for (const f of files) {
  const css = fs.readFileSync(f, "utf8");
  const ast = postcss.parse(css);
  ast.walkRules((r) => {
    if (r.parent?.type === "atrule" && /keyframes/i.test(r.parent.name)) return;
    const list = splitList(r.selector);
    const keep = list.filter(alive);
    list.filter((s) => !alive(s)).forEach((s) => { for (const c of topLevel(s).match(/\.(-?[A-Za-z_][\w-]*)/g) || []) if (!known(c.slice(1))) dead.set(c, (dead.get(c) || 0) + 1); });
    if (!keep.length) r.remove(); else if (keep.length !== list.length) r.selector = keep.join(",\n");
  });
  ast.walkAtRules((a) => { if (/media|supports|container/.test(a.name) && !a.nodes?.length) a.remove(); });
  const out = ast.toString();
  before += css.length; after += out.length;
  if (write && out !== css) fs.writeFileSync(f, out);
}
console.log(`CSS ${(before / 1024).toFixed(0)} KB -> ${(after / 1024).toFixed(0)} KB (${write ? "written" : "dry run"})`);
console.log("Most common unknown classes:", [...dead].sort((a, b) => b[1] - a[1]).slice(0, 60).map(([c, n]) => `${c}(${n})`).join(" "));
