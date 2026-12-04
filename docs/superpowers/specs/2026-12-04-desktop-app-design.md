# Desktop app design

Date: 4 December 2026. Status: approved by the user on 4 December 2026; implemented and published.

## Intent

Build Planner is currently a single long page opened in the browser. The user wants it to be like a real application used on the computer, next to the game: a tool with an icon on the desktop, that opens in its own window, is split into screens and has a carefully made design. The calculation engine (`engine/`) and the data do not change; what changes is the interface.

## Goals

1. Application shell: menu on the left, work area in the middle, an always visible stat and DPS panel on the right.
2. Five screens: Build, Compare, Saved, Library, Settings.
3. Turkish and English interface, switchable from inside the app.
4. Installable web app: "install as app" from Edge or Chrome, works without internet after the first launch.
5. Automatic recalibration suggestion: the three changes that gain the most DPS appear in the right panel.
6. A visual identity of its own (below).

## Out of scope (for now)

- Phone layout. It is enough that it does not break in a narrow window; no design is made for phones.
- Light theme. One theme: dark.
- Build suggestions with AI. A separate project, after this app is finished (see "Later projects").
- Remotion promo video. A separate project.
- A real .exe (Electron, Tauri).
- New calculation features (talent effects, tank metrics and so on). Apart from the recalibration suggestion the engine stays the same.

## What must not happen

- An "AI-made" look: purple or navy gradients, neon blue and cyan glow, glass effect (blur), a single acid green or red accent on a pitch black background, brick red on a cream background, everything being the same rounded card with a shadow.
- The game's logo, the SHD emblem, a screenshot or any image taken from the game. This is a fan tool; the Settings screen and the README say "not official, not affiliated with Ubisoft".
- Old share links and the saved builds in the browser breaking. Only an optional field is added to the `Build` schema (`Roll.fixed`); `#b=` links keep opening.
- The interface doing calculations. The interface only calls `engine/` (CLAUDE.md rule).

## Constraints

- Existing stack: TypeScript, React 19, Vite 8, Zod, Vitest. A new dependency only for work that cannot be written in a few lines.
- The 71 engine tests and the golden test stay green. An engine change starts with a test.
- Stat names stay in the game's English in both languages (so they can be compared with the stat screen).
- The repository is public. No secrets, keys or personal e-mail go in. The publishing step and the repository settings change are asked of the user.
- The div2hub data is CC BY 4.0: the attribution is also visible inside the app (Settings > Data sources).

## Approaches

| Path | What | Cost | Result |
|---|---|---|---|
| 1. Installable web app | Published on GitHub Pages, installed as an app from the browser | The site is open to everyone (the code is already open; builds stay in the browser) | **Chosen** (user, 4 December 2026) |
| 2. Real desktop program | An .exe with Electron or Tauri | Heavy tooling, repackaging on every update; no gain because the app needs no file or system access | Rejected |
| 3. Only a new look | Opened from the browser with `npm run dev` | Needs a terminal on every use | Rejected |

## Screens

Shell: left menu (about 200 px), middle area, right panel (about 340 px). The right panel stays on every screen and scrolls within itself. If the window is narrower than 1100 px, the right panel moves below the middle area. The top bar has the build name, Save and Copy link.

```
+----------+-----------------------------------+--------------------+
| Build    | Weapon strip                      | DPS                |
| Compare  | [Mask] [Chest] [Backpack]         | Main stats         |
| Saved    | [Gloves] [Holster] [Kneepads]     | CHC bar            |
| Library  | [Special.] [Sources] [Assumptions]| Warnings           |
| Settings | Editor for the selected piece     | Recalibration tips |
+----------+-----------------------------------+--------------------+
```

**Build.** The weapon and the 6 gear slots are visible at a glance as tiles: piece name, rarity colour, brand or set, core type, the attributes that stand out. Specialization, "Other sources" (SHD Watch, calibration) and "Assumptions" (accuracy, headshot rate, share of damage that hits health, game mode) are each a tile too; the assumptions sit here because they are part of the build (they are saved, shared, compared). When a tile is selected, the editor for that thing opens below it. All of today's editing options are kept: picking from the catalog, core, attribute, gear mod, weapon mod slots, manual mod, 3rd attribute, augment, Expertise, Specialization tiers, source rows. The active set and brand bonuses are listed with their talent texts on this screen below the tiles.

**Compare.** Reference build selection ("Default build" or a saved one), "Reset to reference", and today's full difference table (DPS, bullet damage, weapon rows, all stats).

**Saved.** The list of saved builds with their DPS; Open, Set as reference, Delete; link copying. If it is empty, one sentence explaining what it is for and a "Save this build" button. New: "Export" (all saved builds in one JSON file) and "Import" (the file goes through Zod with `parseSavedBuilds`, a broken record is skipped, the user is asked before a record with the same name is overwritten). Reason: saved builds are tied to the address in the browser; saved builds on `localhost` do not appear at the published address. Export and import solve both this move and the backup.

**Library.** Three searchable lists, all from the data at hand: talent texts (`catalogTalents`, 98 of them game text), brand and set bonuses, attribute maximums (div2hub `attributes.csv`). `data/y8/library.md` is not parsed.

**Settings.** Language (Türkçe / English), data sources and attribution, the "not official" note, version. Only settings that belong to the app; nothing that belongs to the build sits here.

**Right panel.** DPS at the top (with its difference from the reference), then Weapon Damage, CHC (cap bar and the wasted points warning), CHD, HSD, RPM, magazine, reload. Recalibration suggestions below. "All stats" leads to the Compare screen.

## Visual direction

Subject: Washington overgrown with green in summer, field equipment, equipment rarity colours. Colour is used not as a single accent but as a carrier of meaning: the colour of a piece tells its rarity.

- Background dark khaki grey (not black): `#20241F`; surface `#2A2F28`; line `#3D443A`.
- Text bone colour `#ECE7DA`; secondary `#A3A894`.
- Selected item and main action: field orange `#F0701A`. Not used anywhere else.
- Rarity: Exotic red orange `#E4572E`, High-End gold `#E0B13A`, Gear Set green `#6FAF5E`, Named dark gold `#C9972E`, Prototype cold steel blue `#8FB3C9` (four pieces of today's build are Prototype; matte, not bright cyan). Close to what players are used to in the game, not identical.
- Meaning colours: gain green, loss red, over the cap amber. Always together with a sign or text (colour alone does not carry information).
- Type: one family, two widths. Numbers and headings Barlow Condensed (tabular figures), body Barlow. Today's interface loads Barlow Semi Condensed from Google Fonts; in the new interface the font files are hosted in the repository (so it works without internet), and no request to an outside address remains.
- Form: flat surfaces, thin lines, slightly rounded corners. No shadows and no gradients. Dense but aligned; numbers right-aligned.
- Motion only responds to the user's action (selecting a tile, the difference appearing when a value changes). `prefers-reduced-motion` is respected.
- Navigable with the keyboard, the focus ring is visible, contrast AA.

Detail (spacing, component states, icons) is set up during coding with the ui-ux-pro-max, design-taste-frontend and frontend-design skills. When the first screen is finished a screenshot is shown to the user; approval of the look is taken there.

## Language

- Dictionary: the `tr` and `en` objects in `src/i18n.ts`. `en` carries the type of `tr`; a missing key is caught at compile time. No library is added.
- The app starts in English; Turkish is chosen in Settings, and the stored choice wins (the browser language is not consulted) (changed 4 December 2026 at the user's request). The choice is stored in `localStorage`.
- Numbers are formatted by language: `tr-TR` or `en-US`.
- Not translated: stat names, piece, brand, set and talent names, talent texts that come from the game (all in the game's English). The `note` fields in the build file stay in the language they were written in.
- The "Interface text is Turkish" rule in CLAUDE.md is updated to "Turkish and English; new text is added to both dictionaries together".

## Recalibration suggestion

A new pure function in the engine (`engine/`, test first): on every gear piece that can be recalibrated it tries replacing a single attribute with the offensive attributes, sorts by DPS, and returns the first three that bring a gain. Rules (source: Ubisoft help page and Y8 patch notes, web; not verified in game, see "Verification notes"):

- **Which piece:** only `highEnd`, `named` and `gearSet`. `prototype` pieces cannot be recalibrated (since Y8S4 there are Prototype Schematics instead; out of scope). `exotic` pieces cannot be recalibrated.
- **One slot per piece:** if the piece has an attribute marked `recalibrated: true`, only that one can change. If not, the attributes are tried one by one.
- **A fixed attribute is not tried:** an optional `fixed` field is added to `Roll`; the catalog marks the fixed attribute of a Named piece with it.
- **The same stat does not appear twice:** a stat already on the piece is not suggested.
- **Value:** the catalog's `range_max` value (CHC 6, CHD 12, HSD 10, Weapon Handling 8).
- **Core and talent recalibration** is not suggested (the schema has no counterpart for it).
- The type of the replaced attribute does not matter: a defensive or skill attribute can also be turned into an offensive attribute. The `mod` field of the piece is not a recalibration and is not tried.

In today's build, under these rules the only candidate piece is the gloves (High-End, recalibration slot on CHC): the expected first result is "gloves CHC 6 → CHD 12, about +2.5%", the second "CHC → Weapon Handling 8". The test verifies these. No suggestion comes out for the other four pieces because they are Prototype and the backpack is Exotic; the panel says this in one sentence ("Prototype pieces can't be recalibrated").

A "recal" mark is added to the attribute row in the interface (today it is only read from the file and cannot be set from the interface).

## Installation and publishing

- `manifest.webmanifest`, the app icon (our own drawing, not the game emblem), a service worker for offline use. `vite-plugin-pwa` 2.0.0 is used (according to the npm registry it supports Vite 8; it is installed together with `workbox-build` and `workbox-window`). If a problem comes up during installation or the build, we fall back to a small hand-written service worker.
- GitHub Pages publishes with GitHub Actions on every push to `main`. Vite `base` becomes `/division2-build-planner/`; the manifest's `start_url` and `scope` values and the service worker scope use the same path. The share link needs no change on the sub-path because it uses `location.pathname`.
- Turning publishing on is a repository settings change: the user is asked separately at that step. Nothing is published before the look is finished.

## Code structure

`src/App.tsx` (about 830 lines, a single file) is split into screens and shared parts: shell, five screens, right panel, editors, `i18n.ts`. Build state and the save and share logic stay in one place and are passed to the screens. No routing library is added; the selected screen is simple state.

## Order

1. Engine: recalibration suggestion (test, then code).
2. Split: `App.tsx` is divided into screens, the dictionary comes in. Behaviour stays the same.
3. Visual identity: colours, type, shell and the Build screen. User approval with a screenshot.
4. Remaining screens: Compare, Saved, Library, Settings.
5. Installation files and publishing (with the user's approval).

At the end of every step the tests and typecheck pass and the change is pushed.

## Verification

- Engine: Vitest (the existing 71 tests + the recalibration suggestion tests).
- Interface: by hand and with screenshots in the preview; in both languages; below and above 1100 px; one pass with the keyboard only.
- An old `#b=` link and an old browser record open in the new interface.
- Installation: it installs in Edge and opens with the network off.

## Verification notes (4 December 2026)

After the document was written, an independent check and five separate verifications were done (data, engine numbers, research on the game rules and an attempt to refute them, application state). Results:

- **Prototype pieces cannot be recalibrated.** Ubisoft's Y8S1 "Rise Up" notes: a piece that is Prototype "can no longer be optimized or recalibrated". Y8S4 "Spearfall" (26 November 2026) notes: Prototype Schematics came in its place. Sources: ubisoft.com/en-us/game/the-division/the-division-2/news-updates/3PTrbamgqs4rzoxSJ3bKQd/the-division-2-spearfall and .../15OjYSjEhS2rUfiDINkRxD/the-division-2-rise-up. For this reason the "kneepads HSD → CHD" alternative in PLAN 1.3 was withdrawn (the kneepads are Prototype). Not verified in game; the user can check by trying the kneepads at the Recalibration Station.
- **Engine numbers:** gloves CHC 6 → CHD 12 about +2.5% (recomputed with the real engine). On the gloves HSD 8.2 → CHD 12 is numerically a little better (+2.7%) but it cannot be done in the game because the gloves' recalibration slot is on CHC.
- **Data note:** in the build file, Protection from Elites 12.0 on the mask and chest sits inside `attributes`; in div2hub PfE is only a gear mod (maximum 13). Most likely the mod in the mod slot was written as an attribute. It does not change the total or the golden test; it is not touched in this work, and a note is added to PLAN 3.2.
- **Prototype maximums** (CHC 9, CHD 18, HSD 15, WH 12; div2hub `proto_max`) are not used in the engine; they are not needed in this work because the recalibration suggestion does not cover Prototype.
- **Schema:** `Roll` had no fixed attribute mark and `recalibrated` could not be set from the interface; both are added in this work.

## Left to the implementer

The exact place of the component boundaries, the organisation of the CSS (one file or one per screen), the icon source, whether the selected screen is kept in the address, the service worker's cache strategy, the exact content of the tiles and the spacing.

## Later projects

**AI build advisor** (the user's request, once this app is finished): the user writes a goal such as "DPS build" or "tank build"; the model picks pieces from the catalog, calculates with the engine and gives a suggestion. What is known today: because the engine is pure functions, the tools the model will call are ready (`aggregate`, `dps`, catalog search, recalibration suggestion). Because the site is static, an API key cannot be embedded in it; there are two paths to decide between at that time: the user entering their own key and storing it in their browser, or a small server. For a tank suggestion the engine needs to calculate the defensive side (armor, resistance, effective health); today these are only summed.

**Prototype Schematics** (Y8S4): the system that replaces recalibration on Prototype pieces. The schematic list and its values are in the table Ubisoft published; if the data is entered, the suggestion engine can cover Prototype pieces too. Because four pieces of the user's build are Prototype, it makes sense to do this before the advisor.

**Promo video** (Remotion): from screen recordings once the app is finished.
