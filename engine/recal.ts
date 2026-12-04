import { dps } from "./dps";
import type { Build, GameData } from "./schema";

type Gear = Build["gear"][number];
type Roll = Gear["attributes"][number];

// gain: percent relative to current DPS
export interface RecalSuggestion {
  slot: Gear["slot"];
  index: number;
  from: Roll;
  to: Roll;
  dps: number;
  gain: number;
}

// Prototype (Y8: Schematics instead) and exotic pieces cannot be recalibrated. Source is the web, not verified in game.
export const recalEligible = (g: Gear) => g.rarity === "highEnd" || g.rarity === "named" || g.rarity === "gearSet";

// One recalibration slot per piece: if an attribute is marked only that one is tried, otherwise each non-fixed one.
// Core and talent recalibration is not suggested (the schema has no field for it).
// catalog: builds saved before Roll.fixed existed carry no flag; a stat the catalog piece of the same name fixes counts as fixed.
export function recalSuggestions(build: Build, game: GameData, candidates: Roll[], limit = 3, catalog: Gear[] = []): RecalSuggestion[] {
  const now = dps(build, game).dps;
  const out: RecalSuggestion[] = [];
  build.gear.forEach((g, gi) => {
    if (!recalEligible(g)) return;
    const known = catalog.find((c) => c.slot === g.slot && c.name === g.name);
    const fixed = (a: Roll) => a.fixed || !!known?.attributes.some((f) => f.fixed && f.stat === a.stat);
    const marked = g.attributes.findIndex((a) => a.recalibrated);
    const indexes = marked >= 0 ? [marked] : g.attributes.flatMap((a, i) => (fixed(a) ? [] : [i]));
    for (const index of indexes)
      for (const c of candidates) {
        // The same stat cannot be on a piece twice (including the attribute being replaced)
        if (g.attributes.some((a) => a.stat === c.stat)) continue;
        const trial = structuredClone(build);
        const to: Roll = { stat: c.stat, value: c.value, recalibrated: true };
        trial.gear[gi].attributes[index] = to;
        const d = dps(trial, game).dps;
        const gain = (d / now - 1) * 100;
        // Below 0.05 shows as "+0.0%" at one decimal; not counted as a suggestion
        if (gain >= 0.05) out.push({ slot: g.slot, index, from: g.attributes[index], to, dps: d, gain });
      }
  });
  return out.sort((a, b) => b.dps - a.dps).slice(0, limit);
}
