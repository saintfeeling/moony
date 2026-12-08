// Two settings: the Moony look (content.js listens for the change) and the speed rules that block tracking.
const theme = document.getElementById("theme");
const speed = document.getElementById("speed");

chrome.storage.sync.get({ theme: true }, (s) => { theme.checked = s.theme; });
theme.addEventListener("change", () => chrome.storage.sync.set({ theme: theme.checked }));

chrome.declarativeNetRequest.getEnabledRulesets((on) => { speed.checked = on.includes("speed"); });
speed.addEventListener("change", () => chrome.declarativeNetRequest.updateEnabledRulesets(speed.checked ? { enableRulesetIds: ["speed"] } : { disableRulesetIds: ["speed"] }));
