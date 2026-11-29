// Every lazily loaded page. The dock calls these on hover, so a page's code is usually ready before you click.
export const PAGES = {
  discover: () => import("../pages/Discover"),
  favorites: () => import("../pages/Favorites"),
  visuals: () => import("../pages/Visuals"),
  profiles: () => import("../pages/Profiles"),
  charts: () => import("../pages/Charts"),
  servers: () => import("../pages/Servers"),
  friends: () => import("../pages/Friends"),
  accounts: () => import("../pages/Accounts"),
  settings: () => import("../pages/Settings"),
  game: () => import("../pages/Game"),
  profile: () => import("../pages/Profile"),
  library: () => import("../pages/Library"),
  market: () => import("../pages/Market"),
  news: () => import("../pages/News"),
  avatar: () => import("../pages/AvatarPage"),
  tweaks: () => import("../pages/Tweaks"),
  versions: () => import("../pages/Versions"),
  chat: () => import("../pages/Chat"),
  hud: () => import("../pages/Hud"),
  performance: () => import("../pages/Performance"),
  party: () => import("../pages/Party"),
  wrapped: () => import("../pages/Wrapped"),
};

export const prefetch = (id) => { PAGES[id]?.().catch(() => { /* loaded again on click */ }); };
