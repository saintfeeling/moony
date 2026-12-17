export function Logo({ size = 26, variant = null, festive = false }) {
  const v = variant || (festive ? "hat" : null);
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="moony-g" x1="0" y1="3" x2="0" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0.18" style={{ stopColor: "var(--logo-1, #6cc4f5)" }} />
          <stop offset="0.55" style={{ stopColor: "var(--logo-2, #a8e4ff)" }} />
          <stop offset="1" style={{ stopColor: "var(--logo-3, #f2fbff)" }} />
        </linearGradient>
      </defs>
      {/* The blocky Moony M */}
      <path fill="url(#moony-g)" transform="translate(3 3) scale(2.6)" shapeRendering="crispEdges" d="M0 1H1V0H3V1H4V2H6V1H7V0H9V1H10V10H7V5H6V6H4V5H3V10H0Z" />
      {v === "hat" && (
        <g transform="rotate(-28 9 7)">
          <path d="M2.5 9.5 C4 3 9 0.5 15 3.5 L12.5 6 C10 5 7 6.5 6 9.5 Z" fill="#e5384a" />
          <rect x="1.5" y="8.6" width="6.6" height="2.6" rx="1.3" fill="#f4f8ff" />
          <circle cx="15.2" cy="3.4" r="1.7" fill="#f4f8ff" />
        </g>
      )}
      {v === "bow" && (
        <g transform="translate(5 5) rotate(-18)">
          <path d="M0 0 C-4 -4 -7 -1 -6 2 C-5 5 -2 3 0 0 Z" fill="#ff7eb6" />
          <path d="M0 0 C4 -4 7 -1 6 2 C5 5 2 3 0 0 Z" fill="#ff7eb6" />
          <circle cx="0" cy="0.4" r="1.6" fill="#ffd1e6" />
        </g>
      )}
      {v === "witch" && (
        <g transform="rotate(-22 8 8)">
          <path d="M2 10 L9 -2 L13 9 Z" fill="#3b1f5c" />
          <rect x="-0.5" y="8.6" width="16" height="2.4" rx="1.2" fill="#2a1542" />
          <rect x="6" y="6.4" width="5" height="1.6" fill="#ff8a1f" />
        </g>
      )}
    </svg>
  );
}
