// Solid two-tone sidebar icons drawn for Moony: a dim body plus one bright detail, all on a 24px grid.
const I = (body, detail) => function NavIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="nav-ic">
      <g fill="currentColor" opacity=".38">{body}</g>
      <g fill="currentColor">{detail}</g>
    </svg>
  );
};

export const IcHome = I(<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />, <rect x="9.5" y="13" width="5" height="8" rx="1" />);
export const IcDiscover = I(<circle cx="12" cy="12" r="9.5" />, <path d="m15.8 8.2-2 5.6-5.6 2 2-5.6z" />);
export const IcLibrary = I(<><rect x="3" y="4" width="4.5" height="16" rx="1" /><rect x="9" y="4" width="4.5" height="16" rx="1" /></>, <rect x="15.3" y="4.4" width="4.5" height="16" rx="1" transform="rotate(-12 17.5 12.4)" />);
export const IcFavorites = I(<path d="M12 21s-8.5-5.2-8.5-11.2A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 3.2C20.5 15.8 12 21 12 21z" />, <path d="M12 17.6s-5-3.2-5-7a2.6 2.6 0 0 1 5-1 2.6 2.6 0 0 1 5 1c0 3.8-5 7-5 7z" />);
export const IcFriends = I(<><circle cx="16.5" cy="8" r="3" /><path d="M13 20c0-3.6 1.6-6 4.2-6S22 16.4 22 20z" /></>, <><circle cx="9" cy="8" r="4" /><path d="M2 21c0-4.4 2.8-7 7-7s7 2.6 7 7z" /></>);
export const IcParty = I(<path d="M3 21 8.5 6.5l9 9z" />, <><circle cx="16" cy="4" r="1.6" /><circle cx="20" cy="9" r="1.6" /><path d="M13 3.5h1.8v3H13zM19 12.5h3v1.8h-3z" /></>);
export const IcServers = I(<rect x="3" y="3.5" width="18" height="7.5" rx="2" />, <><rect x="3" y="13" width="18" height="7.5" rx="2" /><circle cx="7" cy="16.75" r="1.3" fill="#0c0d10" /></>);
export const IcNetwork = I(<path d="M2 9.5a14.5 14.5 0 0 1 20 0l-2 2.1a11.6 11.6 0 0 0-16 0zm3.9 4a9 9 0 0 1 12.2 0l-2 2.1a6 6 0 0 0-8.2 0z" />, <circle cx="12" cy="19" r="2.3" />);
export const IcPerformance = I(<path d="M12 4a9.5 9.5 0 0 0-9.5 9.5c0 2.3.8 4.4 2.2 6h14.6a9.4 9.4 0 0 0 2.2-6A9.5 9.5 0 0 0 12 4z" />, <path d="m16.6 8.4-3.4 6.4a1.8 1.8 0 1 1-2.6-1.8z" />);
export const IcHud = I(<rect x="2.5" y="4" width="19" height="16" rx="2" />, <><rect x="4.5" y="6" width="6" height="3.5" rx="1" /><rect x="15" y="15" width="4.5" height="3" rx="1" /><path d="M11 12h2v1h-2z" /></>);
export const IcTweaks = I(<rect x="3" y="3" width="18" height="18" rx="3" />, <><rect x="6" y="7" width="12" height="2" rx="1" /><circle cx="9" cy="8" r="2.2" /><rect x="6" y="15" width="12" height="2" rx="1" /><circle cx="15" cy="16" r="2.2" /></>);
export const IcThemes = I(<path d="M12 2.5a9.5 9.5 0 1 0 0 19c1.3 0 2-.9 2-1.9 0-.5-.2-.9-.5-1.3-.3-.3-.5-.8-.5-1.3 0-1 .9-1.9 2-1.9h2.2a4.3 4.3 0 0 0 4.3-4.3c0-4.6-4.3-8.3-9.5-8.3z" />, <><circle cx="7" cy="11" r="1.6" /><circle cx="9.5" cy="6.8" r="1.6" /><circle cx="14.5" cy="6.8" r="1.6" /><circle cx="17.3" cy="10.6" r="1.6" /></>);
export const IcAvatar = I(<><rect x="5" y="10" width="14" height="11.5" rx="2" /></>, <rect x="8" y="2.5" width="8" height="6.5" rx="1.6" />);
export const IcVersions = I(<><path d="m12 2 10 5.5-10 5.5L2 7.5z" /></>, <path d="m4.2 11.3 7.8 4.3 7.8-4.3L22 12.5 12 18 2 12.5zM4.2 15.8 12 20l7.8-4.2L22 17l-10 5.5L2 17z" />);
export const IcAccounts = I(<rect x="2.5" y="4" width="19" height="16" rx="2.5" />, <><circle cx="8.5" cy="10.5" r="2.5" /><path d="M4.8 17c.4-2 1.9-3 3.7-3s3.3 1 3.7 3z" /><rect x="14" y="9" width="5" height="1.8" rx=".9" /><rect x="14" y="12.5" width="3.5" height="1.8" rx=".9" /></>);
export const IcAchievements = I(<path d="M7 2.5h10l-1.2 6.2a4.8 4.8 0 0 1-7.6 0z" />, <><circle cx="12" cy="15" r="6.5" /><path d="m12 11.6 1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" fill="#0c0d10" /></>);
export const IcConstellation = I(<path d="M5 17.5 9.5 7l6 4.5L19.5 4l.9.5-4.6 8.4L10 8.6 5.9 18z" />, <><circle cx="5.4" cy="17.8" r="2.4" /><circle cx="9.6" cy="7.2" r="2" /><circle cx="15.6" cy="11.6" r="2.2" /><circle cx="19.6" cy="4.4" r="1.8" /><circle cx="18.5" cy="19" r="1.5" /></>);
export const IcSettings = I(<path d="M10.3 2h3.4l.6 2.6 1.8.8 2.3-1.4 2.4 2.4-1.4 2.3.8 1.8 2.6.6v3.4l-2.6.6-.8 1.8 1.4 2.3-2.4 2.4-2.3-1.4-1.8.8-.6 2.6h-3.4l-.6-2.6-1.8-.8-2.3 1.4-2.4-2.4 1.4-2.3-.8-1.8L2 13.7v-3.4l2.6-.6.8-1.8L4 5.6 6.4 3.2l2.3 1.4 1.8-.8z" />, <circle cx="12" cy="12" r="3.6" />);
