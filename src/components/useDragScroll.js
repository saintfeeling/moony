import { useEffect } from "react";

/** Click-and-drag a horizontal row with the mouse to scroll it. A real drag swallows the click that follows, so it doesn't open a game by accident. */
/** Pass `dep` when the row only appears later (e.g. after loading), so the drag attaches once it exists. */
export function useDragScroll(ref, dep) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let startX = 0, startLeft = 0, down = false, moved = false;
    const onDown = (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return; // touch and pens already scroll natively
      down = true; moved = false; startX = e.clientX; startLeft = el.scrollLeft;
    };
    const onMove = (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) < 6) return; // small wobble during a click is not a drag
      if (!moved) { moved = true; el.classList.add("dragging"); el.setPointerCapture?.(e.pointerId); }
      el.scrollLeft = startLeft - dx;
    };
    const onUp = () => {
      if (!down) return;
      down = false; el.classList.remove("dragging");
      if (moved) el.addEventListener("click", (c) => { c.stopPropagation(); c.preventDefault(); }, { capture: true, once: true });
    };
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => { el.removeEventListener("pointerdown", onDown); window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); };
  }, [ref, dep]);
}
