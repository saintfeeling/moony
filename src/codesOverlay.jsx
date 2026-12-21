import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import { CodesFrame } from "./components/CodesFrame";

// The in-game codes window. The app sends "codes:show" with { game, codes, still }; when the frame has
// animated out, the window hides itself. Opened in a browser with ?demo it shows sample data for previews.
const tauri = window.__TAURI_INTERNALS__;
const ipc = (channel, ...args) => tauri?.invoke("ipc", { channel, args }).catch(() => null);
const DEMO = { game: "Blox Fruits", codes: [
  { code: "EASTEREXP", reward: "2x EXP for 20 minutes" }, { code: "KITT_RESET", reward: "Free Stat Refund" },
  { code: "SUB2GAMERROBOT_EXP1", reward: "2x EXP for 30 minutes" }, { code: "Sub2UncleKizaru", reward: "Free Stat Refund" },
] };

function App() {
  const params = new URLSearchParams(location.search);
  const [show, setShow] = useState(() => (params.has("demo") ? { ...DEMO, ms: Number(params.get("ms")) || undefined, still: params.has("still"), at: Date.now() } : null));
  const box = useRef(null);
  useEffect(() => {
    if (!tauri) return;
    let off;
    import("@tauri-apps/api/event").then(({ listen }) => listen("codes:show", (e) => setShow((cur) => (cur && cur.game === e.payload?.game ? cur : { ...e.payload, at: Date.now() })))).then((f) => { off = f; });
    return () => off?.();
  }, []);
  // Fit the window to the frame so the rest of the corner stays clickable for the game.
  useEffect(() => {
    if (!tauri || !show || !box.current) return;
    const { width, height } = box.current.getBoundingClientRect();
    import("@tauri-apps/api/window").then(({ getCurrentWindow, LogicalSize }) => getCurrentWindow().setSize(new LogicalSize(Math.ceil(width) + 24, Math.ceil(height) + 24))).catch(() => {});
  }, [show]);
  if (!show?.codes?.length) return null;
  return (
    <div ref={box} className="cf-wrap">
      <CodesFrame key={show.at} game={show.game} codes={show.codes} ms={show.ms} still={!!show.still}
        onGone={() => { setShow(null); ipc("codes:hide"); }} />
    </div>
  );
}

createRoot(document.getElementById("codes")).render(<StrictMode><App /></StrictMode>);
