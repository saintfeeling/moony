import { useEffect, useRef } from "react";
import "./scroll-area.css";

// Moony's own scrollbar. Native bars are hidden app-wide (scroll-area.css); this draws one thin thumb
// for whichever list you are scrolling or pointing at, inset from the window edge and kept clear of
// the top bar. Wheel, keyboard and touch scrolling stay native; the thumb only mirrors them and can be dragged.
// Mount once inside the app root.

const MIN_THUMB = 36, PAD = 6, BOTTOM = 14, EDGE = 10, IDLE_MS = 900, NEAR_EDGE = 28;

const scrollableY = (el) => {
  if (!(el instanceof HTMLElement) || el.scrollHeight - el.clientHeight < 4 || el.clientHeight < 80) return false;
  const o = getComputedStyle(el).overflowY;
  return o === "auto" || o === "scroll" || o === "overlay";
};
function scrollerFrom(node, root) {
  for (let el = node; el && el !== root.parentElement; el = el.parentElement) if (scrollableY(el)) return el;
  return null;
}

/** Thumb size and offset for a track of `track` px. Exported for tests. */
export function thumbGeometry(scrollTop, scrollHeight, clientHeight, track) {
  const max = Math.max(1, scrollHeight - clientHeight);
  const size = Math.max(MIN_THUMB, Math.min(track, Math.round((clientHeight / scrollHeight) * track)));
  const top = Math.round((Math.min(max, Math.max(0, scrollTop)) / max) * (track - size));
  return { size, top, ratio: max / Math.max(1, track - size) };
}

export function OverlayScrollbar() {
  const rail = useRef(null), thumb = useRef(null);
  useEffect(() => {
    const r = rail.current, th = thumb.current;
    const root = r?.closest(".mr") || document.body;
    let target = null, geo = null, idle = 0, raf = 0, drag = null, hover = false;
    const ro = new ResizeObserver(() => paint());

    // Keep the rail clear of the floating top bar when the scroller runs underneath it.
    const topInset = (rect) => {
      const bar = root.querySelector(".mr-top");
      const b = bar?.getBoundingClientRect();
      return b && b.bottom > rect.top && b.top < rect.top + 80 ? b.bottom - rect.top + PAD : PAD;
    };
    function paint() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!target || !target.isConnected || !scrollableY(target)) { r.dataset.on = ""; return; }
        const rect = target.getBoundingClientRect();
        const ti = topInset(rect);
        const track = rect.height - ti - BOTTOM;
        if (track < 40) { r.dataset.on = ""; return; }
        geo = thumbGeometry(target.scrollTop, target.scrollHeight, target.clientHeight, track);
        r.style.cssText = `top:${rect.top + ti}px;height:${track}px;left:${rect.right - 12 - EDGE}px`;
        th.style.height = `${geo.size}px`;
        th.style.transform = `translateY(${geo.top}px)`;
      });
    }
    const wake = () => {
      r.dataset.on = "1";
      clearTimeout(idle);
      idle = setTimeout(() => { if (!drag && !hover) r.dataset.on = ""; }, IDLE_MS);
    };
    const track = (el) => {
      if (el === target) return;
      if (target) ro.unobserve(target);
      target = el;
      if (el) { ro.observe(el); if (el.firstElementChild) ro.observe(el.firstElementChild); }
    };
    const onScroll = (e) => {
      const el = e.target === document ? null : e.target;
      if (!scrollableY(el) || !root.contains(el)) return;
      track(el); paint(); wake();
    };
    const onMove = (e) => {
      if (drag || r.contains(e.target)) return; // over the thumb itself: keep the current target
      const el = scrollerFrom(e.target, root);
      if (el !== target) { track(el); paint(); }
      if (!el) return;
      const near = el.getBoundingClientRect().right - e.clientX < NEAR_EDGE;
      if (near !== hover) { hover = near; r.dataset.hover = near ? "1" : ""; }
      if (near) wake();
    };
    const onDown = (e) => {
      if (!target || !geo || e.button !== 0) return;
      e.preventDefault();
      th.setPointerCapture(e.pointerId);
      drag = { y: e.clientY, top: target.scrollTop };
      r.dataset.drag = "1"; wake();
    };
    const onDrag = (e) => {
      if (!drag || !target) return;
      target.scrollTop = drag.top + (e.clientY - drag.y) * geo.ratio;
    };
    const onUp = () => { if (!drag) return; drag = null; r.dataset.drag = ""; wake(); };
    const onResize = () => paint();

    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    root.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", onResize);
    th.addEventListener("pointerdown", onDown);
    th.addEventListener("pointermove", onDrag);
    th.addEventListener("pointerup", onUp);
    th.addEventListener("pointercancel", onUp);
    const onEnter = () => { hover = true; r.dataset.hover = "1"; wake(); };
    const onLeave = () => { hover = false; r.dataset.hover = ""; wake(); };
    th.addEventListener("pointerenter", onEnter);
    th.addEventListener("pointerleave", onLeave);
    // Start on the page scroller so the first wheel turn already has a thumb.
    const page = root.querySelector(".content");
    if (page) { track(scrollerFrom(page.querySelector(".page") || page, root) || page); paint(); }
    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true });
      root.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
      for (const [k, f] of [["pointerdown", onDown], ["pointermove", onDrag], ["pointerup", onUp], ["pointercancel", onUp], ["pointerenter", onEnter], ["pointerleave", onLeave]]) th.removeEventListener(k, f);
      ro.disconnect(); clearTimeout(idle); cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <div className="msb" ref={rail} aria-hidden="true" data-on="">
      <div className="msb-thumb" ref={thumb} />
    </div>
  );
}
