// Moony's logo (brand/logo-6): the tilted Roblox-style tile with a crescent moon cut into it, and the plain "moony" wordmark.
// The colour comes from --logo (set by the brand layer), else the text colour, so it works on every theme.
const MARK = "M853.6 483.2A365.8 365.8 0 1 1 610.7 155.3A224.2 224.2 0 0 0 853.6 483.2Z";
const WORD = "M0 805V245H155L379 611H298L515 245H670L672 805H500L498 504H526L377 755H294L138 504H172V805ZM1050 818Q981 818 923 796Q865 775 822 735Q780 695 756 642Q733 588 733 525Q733 461 756 408Q780 355 822 315Q865 275 923 254Q981 232 1049 232Q1118 232 1175 254Q1233 275 1275 315Q1318 355 1341 408Q1365 461 1365 525Q1365 588 1341 642Q1318 695 1275 735Q1233 775 1175 796Q1118 818 1050 818ZM1049 665Q1075 665 1098 655Q1121 646 1138 628Q1155 610 1165 584Q1174 558 1174 525Q1174 492 1165 466Q1155 440 1138 422Q1121 404 1098 395Q1075 385 1049 385Q1022 385 1000 395Q977 404 960 422Q942 440 933 466Q923 492 923 525Q923 558 933 584Q942 610 960 628Q977 646 1000 655Q1022 665 1049 665ZM1720 818Q1651 818 1593 796Q1535 775 1493 735Q1450 695 1427 642Q1403 588 1403 525Q1403 461 1427 408Q1450 355 1493 315Q1535 275 1593 254Q1651 232 1719 232Q1788 232 1846 254Q1903 275 1946 315Q1988 355 2012 408Q2035 461 2035 525Q2035 588 2012 642Q1988 695 1946 735Q1903 775 1846 796Q1788 818 1720 818ZM1719 665Q1746 665 1768 655Q1791 646 1808 628Q1826 610 1835 584Q1845 558 1845 525Q1845 492 1835 466Q1826 440 1808 422Q1791 404 1768 395Q1746 385 1719 385Q1693 385 1670 395Q1647 404 1630 422Q1613 440 1603 466Q1594 492 1594 525Q1594 558 1603 584Q1613 610 1630 628Q1647 646 1670 655Q1693 665 1719 665ZM2096 805V245H2251L2536 586H2464V245H2648V805H2493L2208 464H2280V805ZM2875 805V559L2918 672L2664 245H2863L3035 537H2919L3093 245H3275L3022 672L3064 559V805Z";

const mark = <path d={MARK} fill="var(--logo, currentColor)" fillRule="evenodd" transform="rotate(-12 500 500)" />;

// The mark alone.
export function Logo({ size = 26, title }) {
  return (
    <svg width={size} height={size} viewBox="138 138 724 724" aria-hidden={!title} role={title ? "img" : undefined} aria-label={title}>
      {mark}
    </svg>
  );
}

// Mark + "moony", for the sidebar and the boot screen.
export function Wordmark({ height = 22 }) {
  return (
    <svg height={height} viewBox="0 161 4159 859" role="img" aria-label="Moony">
      <g transform="translate(0 165) scale(0.9942) translate(-138 -138)">{mark}</g>
      <path d={WORD} fill="currentColor" transform="translate(864 0)" />
    </svg>
  );
}

// The app icon on its own; "MOONY" slides out from behind it in a white-to-black gradient, then slides back.
export function IconBrand() {
  return (
    <span className="ib">
      <img className="ib-icon" src="/icon-bite.png" alt="" />
      <span className="ib-clip">
        <svg className="ib-word" viewBox="0 220 3290 610" aria-label="Moony">
          <defs><linearGradient id="ibg" x1="0" x2="1" spreadMethod="reflect">{!matchMedia("(prefers-reduced-motion: reduce)").matches && <animateTransform attributeName="gradientTransform" type="translate" values="-1 0;1 0" dur="6s" repeatCount="indefinite" />}<stop offset="0" stopColor="#fff" /><stop offset=".55" stopColor="#c9c9d0" /><stop offset="1" stopColor="#3a3a40" /></linearGradient></defs>
          <path d={WORD} fill="url(#ibg)" />
        </svg>
      </span>
    </span>
  );
}
