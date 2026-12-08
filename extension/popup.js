// The popup's one setting: whether roblox.com gets the Moony look. content.js listens for the change.
const box = document.getElementById("theme");
chrome.storage.sync.get({ theme: true }, (s) => { box.checked = s.theme; });
box.addEventListener("change", () => chrome.storage.sync.set({ theme: box.checked }));
