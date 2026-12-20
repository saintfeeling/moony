# Moony v5 Rework: Theatre redesign

## Intent

Moony's look has been built up from about 15 stacked style files (`src/index.css`, `src/pages*.css`, `src/design/*.css`), each one overriding the last. Every restyle so far added one more layer, so the page layouts underneath still read as v5, and the user says it "looks so bad". The goal is a launcher that feels new and current, like Riot Client, Battle.net or the Xbox app, released as **"v5 Rework"**.

Chosen direction: **H · Theatre** (mockup `.superpowers/brainstorm/1253-1797788717/content/home-hifi.html`, option H). Style: **clean monochrome**: black, white and grey app chrome, with game art as the only colour.

## Goals

- No sidebar. A floating top bar holds: Moony logo, five tabs (**Home, Discover, Library, Servers, Avatar**), a **⋯ More** button, then search, friends (☺ with online count), Robux, and the account avatar. On desktop, the window controls sit at the far right of the same bar, and the bar is the drag region.
- **⋯ More** opens a grid of every other page (icon, name, one-line description from the existing `NAV` entries in `src/components/Shell.jsx`): Favorites, Party, Boost FPS, Lag check, In-game overlay, Game tweaks, Themes, Roblox version, Accounts, Settings, plus any page reachable today. Nothing is removed.
- **Home = Theatre.** The hero game's art fills the window with a dark fade on the left and bottom. It shows an eyebrow line, a huge title, a one-line reason, and the actions:
  - If friends are in a game: "Your friends are here", friend avatars, **Join friends** (primary) and **Play solo**.
  - Otherwise, your last played game: **Play** and **Servers**.
  - Signed out or no history: the top popular game.
  - A **Your games** dock along the bottom (recent games, square art, the selected one ringed in white, a **+** tile that goes to Discover). Clicking a dock game crossfades the hero art and text. The news/advent banner becomes a small dismissible pill, not a full-width strip.
- **Every other page** uses the same top bar. Behind the content sits a heavily blurred, darkened copy of the current hero art. Content is on near-black (`#09090b`) with grey panels (`#111113` / `#18181b`), hairline borders `rgba(255,255,255,.07)`, and 10–14px corners.
- **Friends** is a panel that slides in from the right on any page (☺ button). It shows online friends first with the game they're in and Join, then offline friends, plus Start a party. The Friends page stays reachable from More.
- **Search** opens with the top-bar icon or Ctrl+K as a centred overlay over a dimmed page, with game results as you type. Enter goes to Discover with the query.
- **Type:** Space Grotesk 700 for titles (tight tracking), Inter for everything else. Small uppercase tracked labels for sections.
- **Controls:** the primary button is solid white with black text. Secondary buttons are translucent white (`rgba(255,255,255,.1)`) with a backdrop blur. Hover lifts cards by 4px. Pressing shrinks to .96. Motion is 120–200ms ease-out, and everything respects reduced motion and lite mode.

## Non-goals

- No change to what any feature does: launching, accounts, servers, the Roblox data calls, the desktop host code (`src/host/*`, `electron/*`, `src-tauri/*`), and settings keys all stay.
- No new pages and no removed pages.
- No new dependencies.

## Anti-goals (a failure even if it works)

- Reads as "v5 with a new skin": the old sidebar, the old Home sections, or the old card styles still visible anywhere.
- Colour creeping into the chrome (green or blue buttons, tinted panels). Colour comes only from game art and avatars.
- Another override layer on top of the old CSS. The old layers come out.
- Something unreachable: every page that exists today must open from the top bar or More.

## Constraints

- React + Vite app, which runs as a Tauri/Electron desktop app and in a browser preview. The window can be small, so the top bar must collapse cleanly (tabs → More) below about 1000px.
- Page components (`src/pages/*.jsx`) keep their logic. Their markup can change where a page's layout needs it, but data and handlers stay.
- Settings that only applied to old layouts (`layout`, `navCollapsed`) are ignored. They are not deleted from storage.

## Approaches considered

1. **Theatre (chosen):** no sidebar, top bar, a full-window game hero on Home, and a game dock. The most "launcher" feel. Its weakness is many pages, solved by the More grid.
2. Spotlight: a sidebar with labels and a large hero banner on Home. Familiar, but closest to v5's structure.
3. Studio: a dense icon sidebar plus a friends column. Calm, but reads as a productivity app.

On the many pages, the user picked **More grid** over merging or cutting pages.

## How it gets built (decided)

- One new style file for the whole app, replacing the stacked layers: `index.css`, `pages*.css`, and the `design/*.css` overrides (`nightfall`, `nf-*`, `v41`, `overhaul`, `frost-app`, `re-app`, `glow-up`, `v5`, `layouts`, `v6`, `themes`, `tweaks`, `community`, `boot`, `home-hero`, `momo`) are removed once their still-needed rules (boot screen, HUD overlay `hud.css`, anything a page needs) are moved into the new file or into page-scoped CSS.
- New shell: `Shell.jsx` / `App.jsx` frame classes rebuilt around a top bar, a More grid, a friends panel and a search overlay. The `NAV` list stays the single source of pages.
- New `Home.jsx` built as Theatre, reusing the existing store data (`recent`, `friends`, `sorts`, `play`, `joinFriend`, `openGame`).
- Themes page keeps background style, custom background image and sounds; the colour palette grid (including reward palettes) is removed. *(Approved by the user.)*
- The version label and changelog entry are "v5 Rework".

## Left to the builder

- Exact icon set (keep `NavIcons` and `lucide-react`).
- The breakpoints and how the top bar condenses.
- How each secondary page is laid out on the new surfaces, within the rules above.
- Migration order; the app should build and run after each step.

## Builder's calls (stated to the user)

- Top bar tabs: Home, Discover, Library, Servers, Avatar; everything else under More.
- News/advent banner becomes a small dismissible pill; friends open as a right-hand panel; Ctrl+K opens search; narrow windows fold the tabs into More.
