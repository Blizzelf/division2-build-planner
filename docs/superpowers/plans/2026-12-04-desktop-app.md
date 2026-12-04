# Desktop App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the single-page Build Planner interface into an installable desktop web app in Turkish/English with a menu on the left and a fixed stat panel on the right, and add the recalibration suggestion to the engine.

**Architecture:** `engine/` stays pure TypeScript; the only new engine function is the recalibration suggestion. `src/App.tsx` (826 lines) is split into a shell, five screens, a right panel and shared parts; build state is kept in a single context. Text comes from the `src/i18n.ts` dictionary. Installation is done with `vite-plugin-pwa`, publishing with GitHub Pages.

**Tech Stack:** TypeScript 7, React 19, Vite 8, Zod 4, Vitest 5. New dependencies: `@fontsource/barlow`, `@fontsource/barlow-condensed`, `vite-plugin-pwa` (+ `workbox-build`, `workbox-window`).

**Spec:** [docs/superpowers/specs/2026-12-04-desktop-app-design.md](../specs/2026-12-04-desktop-app-design.md)

## Global Constraints

- The interface does no calculations, it only calls `engine/`. An engine change starts with a test (see red, then code).
- The existing 71 tests and the golden test stay green. At the end of every task `npm test` and `npm run typecheck` pass, then commit + push (`main`).
- Only `.optional()` fields are added to the `Build` schema. Old `#b=` links and `d2bp.builds` records open.
- Stat, piece, brand, set and talent names and the game texts stay English in both languages. Every new interface text goes into the `tr` and `en` dictionaries together.
- Numbers follow the language: `tr-TR` or `en-US`. Percentages are stored as 0–100.
- Colours (from the spec, exactly): background `#20241F`, surface `#2A2F28`, line `#3D443A`, text `#ECE7DA`, secondary `#A3A894`, accent `#F0701A` (only the selected item and the main action), Exotic `#E4572E`, High-End `#E0B13A`, Gear Set `#6FAF5E`, Named `#C9972E`, Prototype `#8FB3C9`.
- Forbidden look: purple/navy gradient, neon blue or cyan glow, blur, shadow, gradient, the game's logo or imagery.
- Type: Barlow (body) and Barlow Condensed (numbers, headings), hosted in the repository; no request to an outside address remains.
- Commit: `git commit -F <file>`; the e-mail is the repository's noreply setting; no secrets or personal information go in.
- Turning publishing on (GitHub Pages) is asked of the user separately.

## Review Focus

1. **Old link and old record:** a build without the `fixed` field decodes and encodes back unchanged. Test: Task 1.
2. **Broken import file:** non-JSON text, an object instead of an array, a half-broken array; the app takes the valid ones without crashing and says how many records were taken. Test: Task 5 (`mergeBuilds`, `parseSavedBuilds`).
3. **Storage off (private window):** language selection and reading saved builds do not throw, they fall back to the default. Test: Task 2 (`pickLang(null, …)`), manual check Task 5.
4. **No piece to suggest:** empty gear, a build that is all Prototype/Exotic; `recalSuggestions` returns `[]`, the panel states the reason. Test: Task 1.
5. **Long names and a narrow window:** names like "Ceska Vyroba s.r.o. Kneepads" do not overflow the tile; no horizontal scrolling appears at 1000 px width. Manual check: Task 4 and Task 5.

## File structure

```
engine/recal.ts            recalibration suggestion (new)
engine/recal.test.ts
engine/share.ts            + mergeBuilds
engine/catalog.ts          + readGearAttributes, fixed mark
engine/div2hub.ts          + catalogGearAttributes
engine/schema.ts           Roll.fixed (optional)
src/i18n.ts                dictionary, pickLang, makeT, fmtNumber
src/i18n.test.ts
src/state.tsx              AppProvider + useApp (build, reference, saved builds, language)
src/labels.ts              LABEL, FLAT, effect, slot and rarity keys
src/ui.tsx                 Num, Field, RollRow, Talent, Compare
src/App.tsx                shell: top bar, left menu, screen selection, right panel
src/StatPanel.tsx          right panel
src/screens/BuildScreen.tsx
src/screens/CompareScreen.tsx
src/screens/SavedScreen.tsx
src/screens/LibraryScreen.tsx
src/screens/SettingsScreen.tsx
src/editors/WeaponEditor.tsx, GearEditor.tsx, SpecEditor.tsx,
            SourcesEditor.tsx, AssumptionsEditor.tsx, SetsList.tsx
src/tokens.css             colour, type, spacing variables
src/app.css                component styles (rewritten)
public/icon.svg            app icon (our own drawing)
.github/workflows/pages.yml
```

---

### Task 1: Recalibration suggestion (engine)

**Files:**
- Create: `engine/recal.ts`, `engine/recal.test.ts`
- Modify: `engine/schema.ts:58-62` (Roll), `engine/catalog.ts` (`attributes` inside `readGear`, new `readGearAttributes`), `engine/div2hub.ts`, `engine/catalog.test.ts`, `engine/share.test.ts`

**Interfaces:**
- Produces:
  ```ts
  // engine/recal.ts
  type Gear = Build["gear"][number];
  type Roll = Gear["attributes"][number];
  export interface RecalSuggestion { slot: Gear["slot"]; index: number; from: Roll; to: Roll; dps: number; gain: number } // gain: percent relative to the current DPS
  export function recalEligible(g: Gear): boolean; // rarity highEnd | named | gearSet
  export function recalSuggestions(build: Build, game: GameData, candidates: Roll[], limit?: number): RecalSuggestion[]; // limit defaults to 3
  // engine/catalog.ts
  export const readGearAttributes: (csv: string) => { category: string; roll: Roll }[]; // attributes.csv, compatibility "gear-minor", range_max
  // engine/div2hub.ts
  export const catalogGearAttributes: { category: string; roll: Roll }[];
  ```
- `fixed: z.boolean().optional()` is added to the `Roll` schema.

- [ ] **Step 1: Write the failing tests** (`engine/recal.test.ts`; the `game`, `base`, `vary`, `piece` helpers are set up the same way as in `engine/dps.test.ts:8-15`; `candidates` = CHC 6, CHD 12, HSD 10, Weapon Handling 8)

```ts
it("reference build: the only candidate is the gloves, the best is CHC 6 → CHD 12, about +2.5%", () => {
  const r = recalSuggestions(base, game, candidates);
  expect(r.length).toBeGreaterThan(0);
  expect(r.every((s) => s.slot === "gloves")).toBe(true);
  expect(r[0]).toMatchObject({ slot: "gloves", from: { stat: "criticalHitChance", value: 6 }, to: { stat: "criticalHitDamage", value: 12 } });
  expect(r[0].gain).toBeCloseTo(2.52, 1);
  expect(r[0].dps).toBeCloseTo(dps(base, game).dps * (1 + r[0].gain / 100), 0);
});
it("sorted, only those that bring a gain, at most limit", () => {
  const r = recalSuggestions(base, game, candidates, 2);
  expect(r.length).toBeLessThanOrEqual(2);
  expect(r.every((s) => s.gain > 0)).toBe(true);
  expect(r.map((s) => s.gain)).toEqual([...r.map((s) => s.gain)].sort((a, b) => b - a));
});
it("a stat already on the piece is not suggested (the gloves have HSD)", () => {
  expect(recalSuggestions(base, game, candidates, 99).some((s) => s.to.stat === "headshotDamage")).toBe(false);
});
it("without a recalibrated mark the attributes are tried one by one: gloves HSD 8.2 → CHD 12 takes the lead", () => {
  const b = vary((b) => piece(b, "gloves").attributes.forEach((a) => delete a.recalibrated));
  const r = recalSuggestions(b, game, candidates, 99);
  expect(r[0]).toMatchObject({ from: { stat: "headshotDamage" }, to: { stat: "criticalHitDamage", value: 12 } });
  expect(r[0].gain).toBeCloseTo(2.7, 1);
});
it("a fixed attribute is not tried", () => {
  const b = vary((b) => {
    const g = piece(b, "gloves");
    g.attributes.forEach((a) => delete a.recalibrated);
    g.attributes.find((a) => a.stat === "headshotDamage")!.fixed = true;
  });
  expect(recalSuggestions(b, game, candidates, 99).every((s) => s.from.stat === "criticalHitChance")).toBe(true);
});
it("no suggestion for Prototype and Exotic pieces", () => {
  const b = vary((b) => void (piece(b, "gloves").rarity = "prototype"));
  expect(recalSuggestions(b, game, candidates)).toEqual([]);
  expect(recalSuggestions({ ...base, gear: [] }, game, candidates)).toEqual([]);
});
it("the input build is not mutated", () => {
  const before = JSON.stringify(base);
  recalSuggestions(base, game, candidates);
  expect(JSON.stringify(base)).toBe(before);
});
```

Add to `engine/catalog.test.ts`:

```ts
it("a fixed gear attribute from the catalog is marked fixed", () => {
  const all = catalogGear.flatMap((g) => g.attributes);
  expect(all.length).toBeGreaterThan(0);
  expect(all.every((r) => r.fixed === true)).toBe(true);
});
it("gear attribute maximums: CHC 6, CHD 12, HSD 10, Weapon Handling 8", () => {
  const max = (stat: string) => catalogGearAttributes.find((a) => a.roll.stat === stat)?.roll.value;
  expect([max("criticalHitChance"), max("criticalHitDamage"), max("headshotDamage"), max("weaponHandling")]).toEqual([6, 12, 10, 8]);
});
```

Add to `engine/share.test.ts` (Review Focus 1):

```ts
it("an old build without the fixed field decodes and encodes back unchanged", () => {
  const old = Build.parse(buildJson); // the file has no fixed
  expect(decodeBuild(encodeBuild(old))).toEqual(old);
});
```

- [ ] **Step 2: See red.** Run: `npx vitest run engine/recal.test.ts engine/catalog.test.ts engine/share.test.ts`. Expected: the recal and catalog tests FAIL ("recalSuggestions is not a function" / `fixed` undefined); the share test may pass.
- [ ] **Step 3: Add `fixed` to `Roll`; in `readGear` put `fixed: true` on the `attributes` rolls; write `readGearAttributes` and `catalogGearAttributes`.** Same pattern as `readWeaponAttributes` (catalog.ts:83), compatibility `gear-minor`, the `category` column is carried over.
- [ ] **Step 4: Write `recalEligible` and `recalSuggestions`.** Indexes to try on each eligible piece: if one is marked `recalibrated`, only that one; otherwise all that are not `fixed`. For each index × each candidate, replace that attribute with the candidate in a copy of the build (with `recalibrated: true`) and call `dps()`. Skip: if the candidate's stat is already on the piece (including the replaced attribute itself). Those with `gain <= 0` are dropped, the rest are sorted by DPS descending, and `limit` of them are returned.
- [ ] **Step 5: See green.** Run: `npm test` and `npm run typecheck`. Expected: all PASS (71 + the new tests). If an existing catalog test breaks on `toEqual` because of `fixed`, `fixed: true` is added to the expected value.
- [ ] **Step 6: Commit + push.** Message: `Recal tips: engine function, Roll.fixed, gear attribute maximums`.

---

### Task 2: Language infrastructure

Note (4 December 2026): `pickLang` now takes only the stored value and returns English unless Turkish was chosen.

**Files:**
- Create: `src/i18n.ts`, `src/i18n.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type Lang = "tr" | "en";
  export const LANG_STORE = "d2bp.lang";
  export const dict: { tr: Dict; en: Dict };            // en: typeof tr; a missing key does not compile
  export type Key = keyof Dict;
  export function pickLang(stored: string | null, navigatorLang: string): Lang; // stored if it is "tr"|"en"; otherwise "tr" if navigatorLang starts with "tr", else "en"
  export function makeT(lang: Lang): (key: Key, vars?: Record<string, string | number>) => string; // "{name}" placeholders
  export function fmtNumber(lang: Lang, n: number, digits: number): string; // tr-TR / en-US
  ```

- [ ] **Step 1: Write the failing tests** (`src/i18n.test.ts`)

```ts
it("the stored language wins; otherwise the browser language; an unknown value is ignored", () => {
  expect(pickLang("en", "tr-TR")).toBe("en");
  expect(pickLang(null, "tr-TR")).toBe("tr");
  expect(pickLang(null, "de-DE")).toBe("en");
  expect(pickLang("xx", "tr")).toBe("tr");
});
it("placeholders are filled", () => {
  expect(makeT("tr")("saved.done", { name: "A" })).toBe('"A" kaydedildi.');
  expect(makeT("en")("saved.done", { name: "A" })).toBe('"A" saved.');
});
it("number format follows the language", () => {
  expect(fmtNumber("tr", 7136226, 0)).toBe("7.136.226");
  expect(fmtNumber("en", 7136226, 0)).toBe("7,136,226");
  expect(fmtNumber("tr", 64.7, 1)).toBe("64,7");
});
it("both dictionaries have the same keys and no empty text", () => {
  expect(Object.keys(dict.en).sort()).toEqual(Object.keys(dict.tr).sort());
  expect(Object.values(dict.en).every((v) => v.trim() !== "")).toBe(true);
});
```

- [ ] **Step 2: See red.** Run: `npx vitest run src/i18n.test.ts`. Expected: FAIL (the module does not exist).
- [ ] **Step 3: Write `src/i18n.ts`.** All the Turkish interface text in today's `src/App.tsx` goes into the dictionary (buttons, hints, `aria-label`s, status messages, slot names `slot.mask`…, game mode names `mode.open`…, table headings). The English equivalents are written plainly: sentence case, no "please" and no exclamation marks. Example keys: `saved.done` = `"{name}" kaydedildi.` / `"{name}" saved.`; `nav.build`, `nav.compare`, `nav.saved`, `nav.library`, `nav.settings`.
- [ ] **Step 4: See green.** Run: `npm test`, `npm run typecheck`.
- [ ] **Step 5: Commit + push.** Message: `Language groundwork: tr/en dictionary, pickLang, number format`.

---

### Task 3: Splitting the interface (same behaviour)

The look does not change in this task; the aim is to move the 826-line file into the new structure and connect the text to the dictionary.

**Files:**
- Create: `src/state.tsx`, `src/labels.ts`, `src/ui.tsx`, `src/StatPanel.tsx`, `src/screens/*.tsx` (Build, Compare, Saved; Library and Settings as empty skeletons), `src/editors/*.tsx`
- Modify: `src/App.tsx` (becomes the shell), `src/main.tsx` (wraps in `AppProvider`), `index.html` (`lang` is set at run time)

**Interfaces:**
- Consumes: `makeT`, `fmtNumber`, `pickLang`, `LANG_STORE`, `Lang`, `Key` (Task 2).
- Produces:
  ```ts
  // src/state.tsx
  export type Screen = "build" | "compare" | "saved" | "library" | "settings";
  export type Selected = "weapon" | Gear["slot"] | "spec" | "sources" | "assumptions";
  export function AppProvider(props: { children: ReactNode }): JSX.Element;
  export function useApp(): {
    build: Build; reference: Build; baseline: Build; saved: Build[]; message: string;
    edit(fn: (b: Build) => void): void; open(b: Build): void; setReference(b: Build): void;
    save(): void; remove(name: string): void; share(): Promise<void>;
    now: Summary; nowDps: ReturnType<typeof dps>; ref: { s: Summary; d: ReturnType<typeof dps> };
    lang: Lang; setLang(l: Lang): void; t: ReturnType<typeof makeT>; fmt(n: number, digits: number): string;
    screen: Screen; setScreen(s: Screen): void; selected: Selected; setSelected(s: Selected): void;
  };
  // src/labels.ts
  export const LABEL: Record<StatKey, string>; export const FLAT: Set<StatKey>;
  export const SLOT_KEYS: [Gear["slot"], Key][]; export const RARITY: Record<Gear["rarity"], string>;
  export function effect(r: Roll, fmt: (n: number, d: number) => string): string;
  ```
- `src/ui.tsx`: `Num`, `Field`, `RollRow`, `Talent`, `Compare` are moved with today's signatures; they get their text through `useApp().t`.

- [ ] **Step 1: Move.** `App.tsx:8-35` (reading/writing saved builds, opening from `#b=`) and `App.tsx:216-250` (state, save, delete, share) to `state.tsx`; `App.tsx:41-109, 141-145` to `labels.ts`; `App.tsx:148-213` to `ui.tsx`; the side panel (`App.tsx:275-343`) to `StatPanel.tsx` and `CompareScreen.tsx`; the cards to the matching `editors/` files. For now the shell switches screens with a bare menu (five buttons).
- [ ] **Step 2: Connect the text to the dictionary.** No hard-coded Turkish text remains under `src/`. Check: a `Grep` search for `[çğıöşüÇĞİÖŞÜ]` in `src/**/*.tsx` matches only in comment lines.
- [ ] **Step 3: When the language changes, `document.documentElement.lang` is updated;** the choice is written to `LANG_STORE` (inside try/catch).
- [ ] **Step 4: Verify.** Run: `npm test`, `npm run typecheck`. Preview (`planner`): the build is edited and DPS changes; save, open, set as reference, delete and copy link work; when the language changes the text and the number format change; no errors in the console.
- [ ] **Step 5: Commit + push.** Message: `UI split into screens, text from the dictionary`.

---

### Task 4: Visual identity, shell and the Build screen

At the start of this task the design skills are loaded: `frontend-design:frontend-design`, `anthropic-skills:ui-ux-pro-max`, `anthropic-skills:design-taste-frontend`. The spec's "Visual direction" and "What must not happen" sections take precedence over the defaults of these skills.

**Files:**
- Create: `src/tokens.css`
- Modify: `src/app.css` (rewritten), `src/App.tsx`, `src/StatPanel.tsx`, `src/screens/BuildScreen.tsx`, `src/editors/*.tsx`, `src/ui.tsx` (recalibration mark on `RollRow`), `index.html` (the Google Fonts lines are deleted), `package.json` (`@fontsource/barlow`, `@fontsource/barlow-condensed`)

**Interfaces:**
- Consumes: `useApp()` (Task 3), `recalSuggestions`, `recalEligible`, `catalogGearAttributes` (Task 1).
- Produces: `tokens.css` variables: `--bg`, `--surface`, `--line`, `--text`, `--text-2`, `--accent`, `--rarity-exotic|highEnd|gearSet|named|prototype`, `--gain`, `--loss`, `--warn`, `--font-body`, `--font-num`. The later screens use only these.

- [ ] **Step 1: Tokens and type.** `tokens.css` with the values in Global Constraints; `--gain`, `--loss`, `--warn` are chosen so that they give AA contrast on the same dark background. The 400/500/600 weights from Fontsource are imported in `main.tsx`. Figures use `font-variant-numeric: tabular-nums`. Motion only responds to the user's action and is turned off under `prefers-reduced-motion: reduce`.
- [ ] **Step 2: Shell.** Grid: left menu 200 px, middle `minmax(0, 1fr)`, right panel 340 px; below 1100 px the right panel moves below the middle. Top bar: build name (editable), Save (main action, accent colour), Copy link. Menu items are real `<button>`s; the selected item has `aria-current="page"`.
- [ ] **Step 3: Build screen.** Weapon strip + 6 gear tiles (3 columns) + the Specialization, Sources and Assumptions tiles. Tile: rarity colour on the left edge, piece name (one line, ellipsis + `title` if it overflows), brand/set, core type, a short summary of the attributes. The selected tile gets an accent border (`aria-pressed`). Below, the matching editor according to `selected`; set and brand bonuses (`SetsList`) at the bottom.
- [ ] **Step 4: Recalibration mark.** A "recal" checkbox on the gear attribute row; when it is ticked it is removed from the other attributes on the same piece. On a `fixed` attribute the box is disabled and the "fixed" label is shown.
- [ ] **Step 5: Right panel.** DPS (large, difference from the reference), Weapon Damage, CHC (cap bar, wasted points warning with sign + text), CHD, HSD, RPM, magazine, reload. Recalibration suggestions below: `recalSuggestions(build, game, offensive candidates)`; each row is "Gloves: CHC 6 → CHD 12, +2.5%" and an "Apply" button (writes to the build). If there is no suggestion, the reason: `recal.none.ineligible` if there is no eligible piece, `recal.none.best` if there is. Offensive candidates: those in `catalogGearAttributes` with `category === "offensive"`.
- [ ] **Step 6: Verify.** Run: `npm test`, `npm run typecheck`. In the preview at 1440×900 and 1000×800: no horizontal scrolling; the tile does not overflow when "Ceska Vyroba s.r.o. Kneepads" is selected; the menu → tile → editor round can be done with the keyboard only and the focus ring is visible; check in both languages. No `fonts.googleapis.com` request in the network tab.
- [ ] **Step 7: Commit + push,** then **STOP: show the screenshot to the user and get approval of the look.** Do not move on to Task 5 before approval comes.

---

### Task 5: Compare, Saved, Library, Settings

**Files:**
- Modify: `engine/share.ts`, `engine/share.test.ts`, `src/screens/CompareScreen.tsx`, `SavedScreen.tsx`, `LibraryScreen.tsx`, `SettingsScreen.tsx`, `src/state.tsx`, `src/i18n.ts`

**Interfaces:**
- Produces:
  ```ts
  // engine/share.ts
  export function mergeBuilds(current: Build[], incoming: Build[], overwrite: boolean): { list: Build[]; added: number; replaced: number; skipped: number };
  // src/state.tsx (added to useApp)
  exportSaved(): void;                       // downloads d2bp-builds.json
  importSaved(text: string, overwrite: boolean): { added: number; replaced: number; skipped: number; invalid: boolean };
  ```

- [ ] **Step 1: Write the failing tests** (`engine/share.test.ts`)

```ts
it("mergeBuilds: a new name is added; the same name is skipped when overwrite is false and replaced when true", () => {
  const a = { ...base, name: "A" }, a2 = { ...base, name: "A", assumptions: { ...base.assumptions, accuracy: 50 } }, b = { ...base, name: "B" };
  expect(mergeBuilds([a], [a2, b], false)).toMatchObject({ added: 1, replaced: 0, skipped: 1 });
  const r = mergeBuilds([a], [a2, b], true);
  expect(r).toMatchObject({ added: 1, replaced: 1, skipped: 0 });
  expect(r.list.find((x) => x.name === "A")!.assumptions.accuracy).toBe(50);
});
it("parseSavedBuilds: non-JSON text, an object and a half-broken array do not crash", () => {
  expect(parseSavedBuilds("merhaba")).toEqual([]);
  expect(parseSavedBuilds('{"name":"x"}')).toEqual([]);
  expect(parseSavedBuilds(JSON.stringify([base, { name: 1 }]))).toHaveLength(1);
});
```

- [ ] **Step 2: See red.** Run: `npx vitest run engine/share.test.ts`. Expected: `mergeBuilds` FAIL; if any of the `parseSavedBuilds` lines break, the function is fixed.
- [ ] **Step 3: Write `mergeBuilds`, see green.**
- [ ] **Step 4: Compare screen.** Reference selection, "Reset to reference", the full difference table (today's `Compare` rows).
- [ ] **Step 5: Saved screen.** List (name, DPS, Open, Set as reference, Delete), Copy link, Export, Import (`<input type="file" accept="application/json">`). If a record with the same name exists, the user is asked before it is overwritten. The result message has numbers: `saved.imported` = "{added} added, {replaced} replaced, {skipped} skipped." If the file cannot be read, `saved.importInvalid`. Empty state: one sentence + "Save this build".
- [ ] **Step 6: Library screen.** One search box, three sections: talents (`catalogTalents`), brand and set bonuses (`game.brands`, `game.gearSets`), attribute maximums (`catalogGearAttributes`, `catalogWeaponAttributes`). The search covers name and text, case-insensitive. If there are no results, `library.empty`.
- [ ] **Step 7: Settings screen.** Language selection; data sources and attribution (div2hub/game-data, CC BY 4.0, link; thedivision.fandom.com brand table); the "not official, not affiliated with Ubisoft" note; version (`package.json`).
- [ ] **Step 8: Verify.** `npm test`, `npm run typecheck`. In the preview: export → delete the saved builds → import, the saved builds come back; a broken file is imported and the app shows a message without crashing; the app opens with browser storage off (private window); the four screens do not overflow at 1000 px; check in both languages.
- [ ] **Step 9: Commit + push.** Message: `Compare, Saved (export/import), Library, Settings screens`.

---

### Task 6: Installation, documents and publishing

**Files:**
- Create: `public/icon.svg`, `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-512.png`, `.github/workflows/pages.yml`
- Modify: `vite.config.ts`, `package.json`, `src/main.tsx` (SW registration if needed), `CLAUDE.md`, `README.md`, `PLAN.md` (section 3)

- [ ] **Step 1: Icon.** `public/icon.svg`: our own drawing (not the game emblem), background `#20241F`, mark `#F0701A`. The PNGs are generated from the SVG.
- [ ] **Step 2: `vite.config.ts`.** `defineConfig(({ command }) => ({ base: command === "build" ? "/division2-build-planner/" : "/", plugins: [react(), VitePWA({ registerType: "autoUpdate", manifest: { name: "Division 2 Build Planner", short_name: "Build Planner", lang: "tr", display: "standalone", background_color: "#20241F", theme_color: "#20241F", icons: [...] } })] }))`. If the plugin cannot be installed or the build breaks: a hand-written `manifest.webmanifest` + a small `sw.js` with a network-first strategy.
- [ ] **Step 3: Local verification.** Run: `npm run build` then `npx vite preview`. Expected: manifest and service worker inside `dist/`; in the browser's Application tab the manifest has no errors and the service worker is active; when the network is turned off and the page is reloaded the app opens.
- [ ] **Step 4: Documents.** `CLAUDE.md`: the "Interface text is Turkish" rule becomes "Turkish and English; new text is added to both dictionaries together", and the "Layout" section describes the new `src/` layout. `README.md`: new screenshot, installation steps, the "not official" note. `PLAN.md` section 3: status and the new version line; note for 3.2: Protection from Elites 12.0 on the mask and chest sits inside `attributes`, in div2hub PfE is only a gear mod (most likely the mod in the mod slot; to be verified in game).
- [ ] **Step 5: Commit + push** (except the workflow file). `npm test` and `npm run typecheck` pass.
- [ ] **Step 6: STOP: ask the user.** "Shall I turn on GitHub Pages and publish?" If approval comes: `pages.yml` (checkout → setup-node → `npm ci` → `npm test` → `npm run typecheck` → `npm run build` → `actions/upload-pages-artifact` (`dist`) → `actions/deploy-pages`) is added, the Pages source in the repository settings is set to "GitHub Actions", and it is pushed.
- [ ] **Step 7: Publishing verification.** The workflow is green; the published address opens; "install as app" appears in Edge and it installs; the installed app opens with the network off; when an old `#b=` code is appended to the new address the build opens.
