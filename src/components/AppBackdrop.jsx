const M = "M0 1 H1 V0 H3 V1 H4 V2 H6 V1 H7 V0 H9 V1 H10 V10 H7 V5 H6 V6 H4 V5 H3 V10 H0 Z";

// Behind the app: one large, faint Moony M in the middle with a soft glow. Static, so it costs nothing to draw.
export function AppBackdrop() {
  return (
    <div className="app-bg" aria-hidden>
      <svg className="app-bg-m" viewBox="0 0 10 10" shapeRendering="crispEdges"><path d={M} fill="currentColor" /></svg>
    </div>
  );
}
