import { dps } from "./dps";
import type { Build, GameData } from "./schema";

type Gear = Build["gear"][number];
type Roll = Gear["attributes"][number];

// gain: şimdiki DPS'e göre yüzde
export interface RecalSuggestion {
  slot: Gear["slot"];
  index: number;
  from: Roll;
  to: Roll;
  dps: number;
  gain: number;
}

// Prototype (Y8: yerine Schematics var) ve exotic parçalar recal edilemez. Kaynak web, oyundan doğrulanmadı.
export const recalEligible = (g: Gear) => g.rarity === "highEnd" || g.rarity === "named" || g.rarity === "gearSet";

// Parça başına tek recal yuvası: işaretli attribute varsa yalnız o, yoksa sabit olmayanların her biri denenir.
// Core ve talent recal'ı önerilmez (şemada karşılığı yok).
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
        // Aynı stat parçada iki kez olamaz (değiştirilen attribute'un kendisi dahil)
        if (g.attributes.some((a) => a.stat === c.stat)) continue;
        const trial = structuredClone(build);
        const to: Roll = { stat: c.stat, value: c.value, recalibrated: true };
        trial.gear[gi].attributes[index] = to;
        const d = dps(trial, game).dps;
        const gain = (d / now - 1) * 100;
        // 0,05'in altı bir ondalıkla "+%0,0" görünür; öneri sayılmaz
        if (gain >= 0.05) out.push({ slot: g.slot, index, from: g.attributes[index], to, dps: d, gain });
      }
  });
  return out.sort((a, b) => b.dps - a.dps).slice(0, limit);
}
