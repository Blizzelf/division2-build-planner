# div2hub/game-data copy

The CSV files in this folder were copied **unmodified** from the [div2hub/game-data](https://github.com/div2hub/game-data) repository, at commit `ad478ec7dadd8b62a495a08359fbcf3fee54b7fb` (27 November 2026, Y8S4).

- Compilation licence: [Creative Commons Attribution 4.0 International](LICENSE) (CC BY 4.0). Copyright belongs to the div2hub/game-data contributors.
- Game content belongs to Ubisoft and Massive Entertainment.
- The MIT licence of this repository does not cover this folder.

To update, change the `COMMIT` value in `scripts/sync-div2hub.mjs`, run `npm run data:sync`, then `npm test`.

Files used: the weapon CSVs, `weapon_mods.csv`, `attributes.csv`, the 6 slot files under `gear/`, `gear/brand_sets.csv`, `gear/gear_sets.csv`, `gear/gear_mods.csv`, the 6 trees under `specializations/` and `specialization_talents.csv`, `stats.csv` (stat name → id), `gear/gear_talents.csv` and `weapons/weapon_talents.csv` (talent texts; shown in the interface, not used in calculations), `skills/skills.csv` (skill variant names only; no skill numbers).
