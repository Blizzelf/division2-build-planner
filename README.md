# Division 2 Build Planner

A build calculator for The Division 2 that runs in your browser. It adds up stats from gear, weapon, mods and augments, warns when you go over a cap, and estimates DPS. Its main job is to answer one question at once: "what happens if I recalibrate this attribute to that?"

**Open the app: https://blizzelf.github.io/division2-build-planner/**

No server, no account. Everything runs in your browser.

> This is a fan project. It is not affiliated with Ubisoft or Massive Entertainment.

![Build screen: navigation on the left, tiles for the weapon and the six gear slots in the middle, and on the right DPS, the Critical Hit Chance cap bar, the main stats and the recalibration tip](docs/screenshots/build.jpg)

The colour on a tile's left edge is the piece's rarity. The right panel stays on every screen, so you see the effect of a change as you make it.

## What it does

- **Recalibration tips.** Ranks the changes that gain the most DPS on pieces that can be recalibrated; "Apply" writes one into the build.
- **Stat totals.** Six gear slots, the weapon, mods, set and brand bonuses. The engine tracks which number comes from which source.
- **Cap warning.** Shows how many points are wasted once Critical Hit Chance passes the cap in force: 60, or 85 while a season event raises it.
- **What-if.** Change a value and see the difference in DPS and every stat against a reference build.
- **DPS estimate.** Includes crits, headshots, target type, reload and a Striker stack simulation. Paradox and Echo augments count.
- **Game mode.** Augments are off in Raid, Incursion, Dark Zone and Conflict.
- **Save and share.** Builds are stored in the browser. "Copy link" puts the build into the address; whoever opens it sees the same build.
- **Compare.** Set any saved build as the reference and read the differences in a table.
- **Export and import.** Back up saved builds as one JSON file, or move them to another browser.
- **Library.** Attribute maximums, brand and set bonuses, and talent texts behind one search box.
- **English and Turkish.** The app starts in English; switch to Turkish in Settings. Stat, item and talent names stay in the game's English in both.

## Install as an app

The planner is an installable web app. Open [the app](https://blizzelf.github.io/division2-build-planner/) in Edge or Chrome and press the "Install app" icon in the address bar. It gets a desktop icon, opens in its own window, and works offline after the first visit.

Saved builds live in the browser and are tied to the address they were saved at. Use "Export" and "Import" on the Saved screen to move them.

## Running it locally

Needs Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Then open `http://localhost:5173`.

```bash
npm test          # engine tests
npm run typecheck # type check
npm run build     # static files in dist/, service worker included
npx vite preview  # serves the built app at http://localhost:4173/division2-build-planner/
```

## Entering your own build

The app opens with the sample build in `builds/blizzelf-striker.json`. Two ways to enter yours:

1. **In the app:** change the values to match your in-game screens, give the build a name, press "Save".
2. **From a file:** copy the sample file, edit it, and point the import in `src/state.tsx` at your file.

On the Build screen, pressing a tile opens its editor below. The Specialization tile picks a tree and tiers. A gear mod is chosen in the editor of a piece that has a mod slot. Weapon mods are chosen from the Optics, Magazine, Muzzle and Underbarrel lists in the weapon editor; each list shows only mods that fit the weapon. The weapon's third attribute is chosen there too. Bonuses from outside gear, such as the SHD Watch, are added row by row under the Sources tile. Accuracy, headshot rate and game mode are under Assumptions.

If you have recalibrated an attribute, tick "recal" on its row: the tip engine then only tries changing that attribute on that piece (the game allows one recalibration slot per piece).

## How far to trust the numbers

Short answer: good for comparing two builds **against each other**, not for absolute DPS.

- Temporary season events change the numbers. The sample build's stat screen was read during the Redline Overdrive event (December 2026: +25% Critical Hit Chance and its cap, +50% Critical Hit Damage, +25% magazine and reload speed), so the event is switched on under Assumptions. Untick it to see the build without it.
- Weapon base values and gear set bonuses come from the [div2hub/game-data](https://github.com/div2hub/game-data) community dataset, and brand bonuses from the [Fandom wiki table](https://thedivision.fandom.com/wiki/Brand_Sets). Neither is verified in game, apart from the values listed as verified in PLAN.md.
- Augment percentages, accuracy and headshot rate are **assumptions** you can change in the app.
- DPS is for sustained fire once stacks have settled. The ramp-up at the start of a fight is not counted.
- The damage formula is the community model (crit and headshot damage are additive).
- The recalibration rules (Prototype and Exotic pieces cannot be recalibrated, one slot per piece) come from Ubisoft's help page and patch notes and are not verified in game. Prototype Schematics are modeled: the attribute ones with the values read in game, the talent ones as a talent swap.
- Game values are from December 2026 (Year 8) and change with patches.

What is verified, what is estimated and what the model leaves out is listed in section 3 of [PLAN.md](PLAN.md).

## Scope

Fully modeled today: Striker's Battlegear, 37 brands, the Echo and Paradox augments. Entropy and Quantum count in toughness (Quantum as an estimated average).

Selectable from the catalog: 291 weapons (base damage, RPM, magazine, reload, fixed cores and mods), 519 gear pieces (named and exotic included; cores and fixed attributes at max roll), 30 gear sets (2 and 3 piece bonuses) and 6 specialization trees (tiers, point limit; "Increases X by N%" tiers are added to stats). Bonuses of equipped sets and brands are shown with the in-game text of set, gear and weapon talents.

Not there yet: 4-piece talents of sets other than Striker and Heartbreaker, gear and exotic talents outside the counted list (Coyote's Mask, Headhunter, Ranger...), and most conditional talents and items of specializations. About 50 talents count today, the conditional ones at an estimated uptime you can change.

## Layout

| Folder | Contents |
|---|---|
| `engine/` | UI-independent calculation engine: schema, stat totals, DPS, recalibration tips, share code. Tests sit next to the code. |
| `data/y8/` | Season data: caps, game modes, the Striker set and brand bonuses. |
| `data/div2hub/` | Unmodified copy of the div2hub/game-data CSV files (CC BY 4.0). Updated with `npm run data:sync`. |
| `builds/` | The sample build. Also the engine's golden test. |
| `src/` | React UI: shell, five screens (`screens/`), editors (`editors/`), the right panel, the English/Turkish dictionary (`i18n.ts`). It does no math; it calls the engine. |
| `public/` | App icon. Generated by `node scripts/make-icons.mjs`. |

Built with TypeScript, React, Vite, Zod and Vitest.

## Contributing

A value verified in game is the most useful contribution: the real number of a bonus, a weapon's base damage, the exact text of a set talent. When you open an issue, say where you read the value (screen, patch version).

Engine changes start with a test. The rules are in [CLAUDE.md](CLAUDE.md).

## License

[MIT](LICENSE). The license covers the code in this repository. The Division 2, its names and its values belong to Ubisoft.

The `data/div2hub/` folder is not covered by MIT: it is compiled by the [div2hub/game-data](https://github.com/div2hub/game-data) contributors and licensed under [CC BY 4.0](data/div2hub/LICENSE).
