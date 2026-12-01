// Pixel-art icons on a 10x10 grid, drawn in the same blocky style as the Moony M.
// Each row is a string: "#" is a filled pixel.
const ART = {
  heart: ["", " ##   ## ", "#### ####", "#########", "#########", " ####### ", "  #####  ", "   ###   ", "    #    "],
  library: ["", " ####### ", " #  #  # ", " ####### ", "######## ", "#  #   # ", "######## ", " ########", " #   #  #", " ########"],
  users: ["", "  ##     ", " ####  ##", " #### ###", "  ##   ##", "         ", " ###### #", "#########", "#########"],
  user: ["", "   ###   ", "  #####  ", "  #####  ", "   ###   ", "         ", "  #####  ", " ####### ", "#########"],
  party: ["       # ", "  #   #  ", "     #  #", "  ##     ", " ####  # ", " #####   ", "#######  ", "######   ", "####     "],
  search: ["", "  ####   ", " #    #  ", "#      # ", "#      # ", " #    #  ", "  #####  ", "      ## ", "       ##"],
  server: ["", "#########", "# #######", "#########", "         ", "#########", "# #######", "#########", ""],
  sliders: ["", "  #      ", "#########", "  #      ", "         ", "      #  ", "#########", "      #  ", ""],
  wand: ["        #", "  #   ## ", " ###  #  ", "  #  ##  ", "    ##   ", "   ##    ", "  ##     ", " ##      ", "##       "],
  layers: ["", "    #    ", "  #####  ", "#########", "  #####  ", "#  ###  #", "  #####  ", "#########", "  #####  "],
  star: ["    #    ", "    #    ", "   ###   ", "#########", " ####### ", "  #####  ", "  ## ##  ", " ##   ## ", ""],
  chat: ["", "#########", "#       #", "# ##### #", "#       #", "# ###   #", "#########", "  ##     ", "  #      "],
  calendar: ["", " #     # ", "#########", "#########", "#       #", "# # # # #", "#       #", "# # #   #", "#########"],
};
const M = ["## #  # ##", "##########", "##########", "###    ###", "###    ###", "###    ###", "###    ###", "###    ###", "###    ###", "###    ###"];

// Lucide icon names mapped to the pixel art that means the same thing.
const BY_NAME = {
  Heart: "heart", LibraryBig: "library", Library: "library", Users: "users", UsersRound: "users", UserPlus: "user", UserRound: "user",
  PartyPopper: "party", Search: "search", SearchX: "search", Server: "server", SlidersHorizontal: "sliders", Wand2: "wand", WandSparkles: "wand",
  Layers: "layers", Sparkles: "star", Award: "star", MessageSquare: "chat", CalendarClock: "calendar",
};

const rects = (rows) => rows.flatMap((row, y) => [...row].map((c, x) => (c === "#" ? <rect key={x + "-" + y} x={x} y={y} width="1" height="1" /> : null)).filter(Boolean));

export function PixelIcon({ icon, size = 40, className }) {
  const name = icon?.displayName || icon?.name || "";
  const rows = ART[BY_NAME[name]] || M;
  return (
    <svg className={className} width={size} height={size} viewBox="-0.5 -0.5 11 11" shapeRendering="crispEdges" fill="currentColor" aria-hidden>
      {rects(rows)}
    </svg>
  );
}
