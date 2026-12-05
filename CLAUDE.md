# Division 2 Build Planner

An installable (PWA) desktop web app that adds up stats from gear, weapon, mods and augments, warns about caps, estimates DPS, and answers "what happens if I recalibrate this?". Scope, data model and roadmap: [PLAN.md](PLAN.md). Current status and open items: PLAN.md section 3.

## Commands

- `npm run dev` — the UI (Vite, default port 5173)
- `npm test` — Vitest, single run
- `npm run typecheck` — `tsc --noEmit`
- `npm run data:sync` — re-downloads the div2hub CSV files at the commit pinned in `scripts/sync-div2hub.mjs`
- `npm run build` — `dist/` (manifest and service worker included); `npx vite preview` serves the built app under `/division2-build-planner/`
- `node scripts/make-icons.mjs` — regenerates the app icons in `public/`

`.claude/launch.json` defines `planner` for the preview. The in-app preview browser cannot register a service worker; install and offline checks are done in a real Chromium (Playwright or Edge).

## Layout

- `engine/` — pure TypeScript, independent of the UI. `schema.ts` (Zod schemas and types), `stats.ts` (stat totals, cap warnings, diff), `cycle.ts` (magazine cycle, stack simulation, stacking talents), `dps.ts` (DPS), `survival.ts` (armor, health, toughness), `recal.ts` (recalibration tips), `schematics.ts` (Prototype Schematic tips), `share.ts` (link code, reading and merging saved builds). Tests sit next to the code.
- `data/y8/game.json` — season data: caps, base stats, game modes, the Striker set (with stacking) and brand bonuses. Sources are in the `notes` field at the top of the file. `data/y8/schematics.json` holds the gear and weapon Schematics read in game, and the talent Schematics as name lists.
- `data/div2hub/` — unmodified copy of the div2hub/game-data CSV files (CC BY 4.0, not MIT). Never edited by hand; updated with `npm run data:sync`. `engine/catalog.ts` translates them, `engine/div2hub.ts` loads them.
- `builds/blizzelf-striker.json` — the saved sample build; also the golden test data.
- `src/` — React UI. It does no math; it only calls `engine/`. `state.tsx` (all state in one context: build, reference, saved builds, language, current screen), `App.tsx` (shell), `screens/` (Build, Compare, Saved, Library, Settings), `editors/` (weapon, gear, specialization, sources, assumptions), `StatPanel.tsx` (right panel), `i18n.ts` (English/Turkish dictionary), `labels.ts` (stat names), `tokens.css` (colour and type variables), `app.css`.
- `docs/superpowers/` — the design document (`specs/`) and the implementation plan (`plans/`). The reasoning behind the visual identity is in the spec.

## Rules

- The repository is in English: README, documents, commit messages, code comments and test names. The only Turkish text is the `tr` dictionary in `src/i18n.ts` and the test data that exercises it.
- The app starts in English; Turkish is a choice in Settings. No plain text in components: every UI string is added to both the `en` and `tr` dictionaries in `src/i18n.ts` (a missing key does not compile). Stat, item, brand, set and talent names and game texts stay in the game's English in both languages, so they can be compared with the stat screen. Numbers are formatted per language with `useApp().fmt` (`en-US` / `tr-TR`).
- Text that the app shows from data (`note`, `source` in the build file) is written in English.
- An engine change starts with a test: write the test, see it fail, then write the code.
- Never invent a game value. Order of trust: a value the user read in game > PLAN.md > the div2hub catalog > the rest of the web. Web sources (boost sites, forums) contradict each other and the game; if one contradicts the user's value, the user's value stays.
- An unknown value goes either into the `calibrated: true` bucket in the build file or into a `note` field marked as estimated or calibrated, and is editable in the UI. It is never silently hard-coded.
- The golden test (`engine/stats.test.ts`) must match the stat screen in PLAN.md 1.2. If a calibration value changes, the total must still hold.
- Percentages are stored as 0–100 everywhere, never as a ratio (0–1).
- A build that comes from outside (link, localStorage, imported file) always goes through the Zod schema; a broken one is skipped without throwing.
- Changing the `Build` schema breaks old share links and saved builds. Add new fields as `.optional()` or with a default.
- Colour comes from the variables in `src/tokens.css`; no raw colour codes in components. The accent colour is only for the selected item and the primary action. No gradients, shadows, blur, or the game's logo or artwork.
- Publishing (GitHub Pages) and changes to repository settings are confirmed with the user first.
