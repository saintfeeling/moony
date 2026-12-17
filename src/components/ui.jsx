import { useEffect, useRef, useState } from "react";
import { PixelIcon } from "./PixelIcon";
import { Momo } from "./Momo";
import { createPortal } from "react-dom";
import { Check, ChevronDown, UserRound, X } from "lucide-react";

export function Toggle({ checked, onChange, label }) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label} className={"toggle" + (checked ? " on" : "")} onClick={() => onChange(!checked)}>
      <span className="knob" /><svg className="tick" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.4l2.3 2.3 4.7-5" /></svg>
    </button>
  );
}

export function Select({ value, options, onChange, width = 180 }) {
  const [pos, setPos] = useState(null);
  const ref = useRef(null), menu = useRef(null);
  const open = !!pos;
  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && !menu.current?.contains(e.target) && setPos(null);
    const esc = (e) => e.key === "Escape" && setPos(null);
    const away = (e) => !(e.target instanceof Node && menu.current?.contains(e.target)) && setPos(null);
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", esc);
    window.addEventListener("scroll", away, true);
    window.addEventListener("resize", away);
    return () => { window.removeEventListener("mousedown", close); window.removeEventListener("keydown", esc); window.removeEventListener("scroll", away, true); window.removeEventListener("resize", away); };
  }, [open]);
  // The list floats above the page so a card or scroll area can't cut it off, and opens upward near the bottom.
  const toggle = () => {
    if (open) return setPos(null);
    const r = ref.current.getBoundingClientRect(), want = Math.min(options.length * 36 + 12, 300);
    const below = window.innerHeight - r.bottom - 12, up = below < want && r.top > below;
    setPos({ left: r.left, width: r.width, maxHeight: Math.max(120, Math.min(want, up ? r.top - 12 : below)), ...(up ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }), up });
  };
  const current = options.find((o) => o.value === value);
  const layer = ref.current?.closest(".frame") || document.body;
  return (
    <div className="select" ref={ref} style={{ width }}>
      <button className={"select-btn" + (open ? " open" : "")} onClick={toggle} aria-haspopup="listbox" aria-expanded={open}>
        <span>{current?.label ?? "Select"}</span><ChevronDown size={15} />
      </button>
      {open && createPortal(
        <div ref={menu} className={"select-menu open float" + (pos.up ? " up" : "")} role="listbox" style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxHeight }}>
          {options.map((o) => (
            <button key={String(o.value)} role="option" aria-selected={o.value === value} className={o.value === value ? "on" : ""} onClick={() => { onChange(o.value); setPos(null); }}>
              <span>{o.label}</span>{o.value === value && <Check size={14} />}
            </button>
          ))}
        </div>, layer)}
    </div>
  );
}

export function Slider({ value, min, max, step = 1, onChange, format = (v) => v }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="slider">
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ "--p": pct + "%" }} />
      <span className="slider-val">{format(value)}</span>
    </div>
  );
}

export function Segmented({ value, options, onChange }) {
  return (
    <div className="segmented">
      {options.map((o) => (
        <button key={o.value} className={o.value === value ? "on" : ""} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export const Skeleton = ({ w = "100%", h = 14, r = 6, style }) => <div className="skeleton" style={{ width: w, height: h, borderRadius: r, ...style }} />;

export function Img({ src, alt = "", className = "", ...rest }) {
  const [loaded, setLoaded] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => { setLoaded(false); setAttempt(0); setFailed(false); }, [src]);
  const url = src && attempt ? `${src}${src.includes("?") ? "&" : "?"}r=${attempt}` : src;
  // A cached picture can finish loading before React listens for it, so check once it is on the page.
  const imgRef = useRef(null);
  useEffect(() => { const el = imgRef.current; if (el?.complete && el.naturalWidth) setLoaded(true); }, [url]);
  return (
    <div className={"img " + className + (loaded ? " loaded" : failed ? " failed" : " pending")} {...rest}>
      {src && !failed && (
        <img key={url} ref={imgRef} src={url} alt={alt} loading="lazy" decoding="async" draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => { if (attempt < 2) setTimeout(() => setAttempt((a) => a + 1), 800 * (attempt + 1)); else setFailed(true); }} />
      )}
    </div>
  );
}

// Numbers that roll digit by digit when they change, like an odometer.
export function Odo({ value }) {
  const text = typeof value === "number" ? value.toLocaleString() : String(value ?? "");
  return (
    <span className="odo" aria-label={text}>
      {[...text].map((ch, i) => /\d/.test(ch)
        ? <span className="odo-d" key={text.length - i} aria-hidden><span style={{ transform: `translateY(-${Number(ch) * 10}%)` }}>{"0123456789".split("").map((n) => <span key={n}>{n}</span>)}</span></span>
        : <span key={"c" + (text.length - i)} aria-hidden>{ch}</span>)}
    </span>
  );
}

export function Avatar({ src, size = 32, status, alt = "" }) {
  return (
    <span className="avatar-img" style={{ width: size, height: size }}>
      {src ? <img src={src} alt={alt} draggable={false} /> : <span className="avatar-fallback">{/^[a-z0-9]/i.test(alt) ? alt[0].toUpperCase() : <UserRound size={size * 0.5} />}</span>}
      {status != null && <i className={"presence p" + status} />}
    </span>
  );
}

export function Modal({ open, onClose, children, width = 760, label }) {
  const [render, setRender] = useState(open);
  useEffect(() => {
    if (open) setRender(true);
    else { const t = setTimeout(() => setRender(false), 220); return () => clearTimeout(t); }
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, onClose]);
  if (!render) return null;
  return createPortal(
    <div className={"modal-root" + (open ? " open" : "")} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ width }} role="dialog" aria-label={label}>
        <button className="modal-close" onClick={onClose} aria-label="Close"><X size={16} /></button>
        {children}
      </div>
    </div>,
    document.querySelector(".frame") || document.body,
  );
}

// A small orbit scene around the empty-state icon. The seed (the title) arranges it, so each page looks a little different.
function EmptyScene({ seed = "", children }) {
  let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const r = (n) => ((h >>> n) % 360);
  const dot = (ring, ang, size, cls) => { const a = (ang * Math.PI) / 180; return <circle className={cls} cx={80 + ring * Math.cos(a)} cy={50 + ring * 0.42 * Math.sin(a)} r={size} />; };
  return (
    <div className="empty-scene" aria-hidden="true">
      <svg viewBox="0 0 160 100">
        <ellipse className="es-ring" cx="80" cy="50" rx="44" ry="18.5" />
        <ellipse className="es-ring faint" cx="80" cy="50" rx="70" ry="29.4" />
        <g className="es-spin">{dot(44, r(0), 3.2, "es-dot a")}{dot(70, r(5), 2.4, "es-dot b")}{dot(70, r(11) + 140, 1.6, "es-dot c")}</g>
        {[r(3), r(7), r(13), r(17)].map((v, i) => <circle key={i} className="es-star" cx={8 + (v * 0.4)} cy={6 + ((v * 7) % 88)} r={i % 2 ? 0.8 : 1.1} />)}
      </svg>
      <div className="empty-icon">{children}</div>
    </div>
  );
}

export function Empty({ icon: Icon, title, text, action }) {
  return (
    <div className="empty-state">
      {Icon && <><PixelIcon icon={Icon} size={44} className="empty-pix" /><Momo pose="sleep" size={96} className="empty-momo" /></>}
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="error-state">
      <span>Couldn't reach Roblox: {message}</span>
      {onRetry && <button className="btn ghost sm" onClick={onRetry}>Try again</button>}
    </div>
  );
}
