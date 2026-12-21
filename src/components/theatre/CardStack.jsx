import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// A pile of large cards: the front one is live, two peek out behind it. Swipe, arrow keys or the buttons move through it.
export function CardStack({ items, render, label, keyOf = (x, i) => i }) {
  const [i, setI] = useState(0);
  const [dx, setDx] = useState(0);
  const drag = useRef(null);
  const blocked = useRef(false);
  const n = items.length;
  if (!n) return null;
  const at = i % n;
  const go = (d) => { setDx(0); setI((v) => (v + d + n) % n); };
  const down = (e) => { if (e.button === 0 && n > 1) drag.current = { x: e.clientX, moved: false }; };
  const move = (e) => { if (!drag.current) return; const d = e.clientX - drag.current.x; if (Math.abs(d) > 6) drag.current.moved = true; setDx(d); };
  const up = () => {
    const s = drag.current; if (!s) return;
    drag.current = null;
    if (s.moved) { blocked.current = true; setTimeout(() => { blocked.current = false; }); }
    if (Math.abs(dx) > 70) go(dx < 0 ? 1 : -1); else setDx(0);
  };
  // A drag must not also count as a click on the card underneath.
  const swallow = (e) => { if (blocked.current) { e.stopPropagation(); e.preventDefault(); } };
  const keys = (e) => { if (e.key === "ArrowRight") { e.preventDefault(); go(1); } if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); } };
  return (
    <div className="mr-stack-box" role="group" aria-roledescription="card stack" aria-label={label} onKeyDown={keys}>
      <div className="mr-cards" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} onClickCapture={swallow}>
        {[2, 1, 0].filter((k) => k < n).map((k) => {
          const idx = (at + k) % n;
          return (
            <div key={keyOf(items[idx], idx)} className={"mr-card" + (k ? " back" : "")} data-depth={k} aria-hidden={k > 0}
              style={k ? undefined : { transform: `translateX(${dx}px) rotate(${dx / 40}deg)`, transition: dx ? "none" : undefined }}>
              {render(items[idx], k === 0)}
            </div>
          );
        })}
      </div>
      {n > 1 && (
        <div className="mr-stack-nav">
          <button className="mr-ic" onClick={() => go(-1)} aria-label="Previous"><ChevronLeft size={16} /></button>
          <span aria-live="polite">{at + 1} / {n}</span>
          <button className="mr-ic" onClick={() => go(1)} aria-label="Next"><ChevronRight size={16} /></button>
        </div>
      )}
    </div>
  );
}
