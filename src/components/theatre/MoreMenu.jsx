import { useEffect, useRef } from "react";
import { MessageSquareHeart } from "lucide-react";
import { DiscordIcon } from "../DiscordIcon";
import { DISCORD_URL } from "../../lib/links";

// Grid of pages that don't fit the top bar. Esc or a click outside closes it; focus lands on the first item.
export function MoreMenu({ open, onClose, items, page, onPick }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    ref.current?.querySelector("button")?.focus();
    const esc = (e) => e.key === "Escape" && onClose();
    const out = (e) => !ref.current?.contains(e.target) && !e.target.closest?.("[data-more-btn]") && onClose();
    window.addEventListener("keydown", esc); window.addEventListener("mousedown", out);
    return () => {
      window.removeEventListener("keydown", esc); window.removeEventListener("mousedown", out);
      // Focus went away with the menu: hand it back to the More button (a click elsewhere keeps its own focus).
      if (!document.activeElement || document.activeElement === document.body) document.querySelector("[data-more-btn]")?.focus();
    };
  }, [open, onClose]);
  if (!open) return null;
  // Arrow keys walk the tile grid; Home/End jump to the ends.
  const arrows = (e) => {
    const items = [...ref.current.querySelectorAll(".mr-more-item")], i = items.indexOf(document.activeElement);
    if (i < 0) return;
    const cols = getComputedStyle(ref.current).gridTemplateColumns.split(" ").length;
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols, Home: 0, End: items.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    items[Math.max(0, Math.min(items.length - 1, to))].focus();
  };
  return (
    <div className="mr-more mr-panel" ref={ref} role="menu" aria-label="More pages" onKeyDown={arrows}>
      {items.map((n) => (
        <button key={n.id} role="menuitem" data-nav={n.id} className={"mr-more-item" + (page === n.id ? " on" : "")} aria-current={page === n.id ? "page" : undefined} onClick={() => onPick(n.id)}>
          <n.icon size={20} />
          <b>{n.label}</b>
          <small>{n.desc}</small>
        </button>
      ))}
      <div className="mr-more-foot">
        <button role="menuitem" onClick={() => { onClose(); window.dispatchEvent(new Event("moony:feedback")); }}><MessageSquareHeart size={15} /> Send feedback</button>
        {DISCORD_URL && <a role="menuitem" href={DISCORD_URL} target="_blank" rel="noreferrer"><DiscordIcon size={15} /> Moony Discord</a>}
      </div>
    </div>
  );
}
