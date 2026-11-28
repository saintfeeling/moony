# Moony Visuals

A Visuals page (More → Visuals) that sets a sky and a few graphics settings for Roblox, as a preset or a saved look.

## What it changes

| Part | How | Kind |
|---|---|---|
| Sky | Replaces Roblox's 6 default sky faces (`PlatformContent\pc\textures\sky\sky512_{bk,dn,ft,lf,rt,up}.tex`) | Moony-managed asset |
| Texture detail, anti-aliasing, grass, far detail | FFlags in `ClientSettings\ClientAppSettings.json`, only flags on Roblox's launcher allowlist | Native Roblox setting |

Both reuse existing Moony systems: skies are a mod kind in `src/host/mods.js` (originals backed up, re-applied after every Roblox update, Undo restores them) and flags go through `fflags:set`. Visuals only touches its own flags (`VISUAL_KEYS` in `src/lib/visuals.js`); any other flags the user set in Tweaks stay.

## What it doesn't change, and why

- **Lighting, bloom, colour, fog, shadows, time of day:** set by each game through its `Lighting` service. A launcher can't change them without injecting into Roblox.
- **Games with their own sky:** a game that places a `Sky` object keeps it. Moony's sky shows in games using Roblox's default sky.
- **Moving skies:** Roblox reads the sky faces once when a game starts and draws them as still images.
- **Custom shaders (ReShade-style):** need code injected into the Roblox client. Roblox's rules forbid it and its anti-cheat (Hyperion) blocks it, so Moony doesn't do it.

## Files

- `src/pages/Visuals.jsx`: the page.
- `src/lib/visuals.js`: options, quality tiers, the 7 presets, flag mapping, profile validation. Tests: `node src/lib/visuals.test.mjs`.
- `src/lib/dds.js`: DXT1 DDS encoder/decoder (the `.tex` format). Tests: `node src/lib/dds.test.mjs`.
- `src/host/mods.js`: `sky` kind, `skyOnline` (download a Moony pack), `skyImport` (six of your own images).
- `scripts/sky/gen-skies.mjs`: renders the sky packs. `scripts/sky/edges.mjs` re-measures Roblox's face orientation if it ever changes.
- `src/lib/skies.json`: the catalog bundled into the app (the generator also writes `website/skies.json`). The faces and previews are served from `moonylauncher.xyz/skies/`.

## Adding a sky

1. Add an entry to `SKIES` in `scripts/sky/gen-skies.mjs`: a `name`, a `mood` and `fn(dir)` that returns `[r, g, b]` (0–255) for a unit view direction (Y is up).
2. `node scripts/sky/gen-skies.mjs your-id` (add `SKY_SIZE=128` for a quick look; check `website/skies/your-id/preview.jpg`).
3. Publish the website so the faces are online, and ship an app build so the new `skies.json` is bundled.

## Adding a preset

Add a line to `PRESETS` in `src/lib/visuals.js` with a sky id (or `null` for Roblox's) and a quality tier, then run the tests. They fail if a preset uses a flag Moony doesn't already ship as allowlisted.

## Profiles

Saved looks live in Moony's settings (`settings.visuals.profiles`). Export writes a `.moonyvisuals.json`; import runs it through `validate()`, which rejects unknown versions, values and sky ids. Imported skies (your own images) aren't stored in profile files.
