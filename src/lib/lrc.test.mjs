import assert from "node:assert";
// Same parser as host/tauri.js (copied: that file imports Tauri, which Node can't load).
const parseLrc = (text) => { const out = []; for (const line of text.split(/\r?\n/)) { const m = line.match(/^\[(\d+):(\d+(?:\.\d+)?)\](.*)$/); if (m) out.push({ t: (Number(m[1]) * 60 + Number(m[2])) * 1000, text: m[3].trim() }); } return out; };
const l = parseLrc("[00:01.50] Hello\r\n[01:02.00]World\n[ar: x]\n[00:10.00]");
assert.deepStrictEqual(l, [{ t: 1500, text: "Hello" }, { t: 62000, text: "World" }, { t: 10000, text: "" }]);
console.log("lrc ok");
