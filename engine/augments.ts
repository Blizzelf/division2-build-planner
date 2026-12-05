import { dpsTotal } from "./dps";
import type { AugmentId, Build, GameData } from "./schema";
import { augmentValue } from "./stats";
// augmentValue is used by callers of this module; the tips leave the value out so the level table gives it
import { survival } from "./survival";

export { augmentValue };

// Augments the engine counts; the others (Amalgam, Trapper...) are not in the math, so a level adds nothing it can show
export const COUNTED: AugmentId[] = ["echo", "paradox", "entropy", "quantum"];

// Percent gain in DPS and toughness
type Gain = { dps: number; toughness: number };
export interface AugmentTip {
  slot: Build["gear"][number]["slot"];
  id: AugmentId;
  level: number;
  maxLevel: number;
  next: Gain;
  top: Gain;
}

// For each counted augment worn below its top level: what one more level and the top level add. Nothing where augments are off.
// Each level is measured against the table's value at the current level, so a typed value that disagrees with the table does not count as a gain
export function augmentTips(build: Build, game: GameData): AugmentTip[] {
  const at = (gi: number, level: number) => {
    const b = structuredClone(build);
    b.gear[gi].augment = { id: b.gear[gi].augment!.id, level };
    return { dps: dpsTotal(b, game), toughness: survival(b, game).scoreWithShield };
  };
  const gain = (gi: number, from: number, to: number): Gain => {
    const [x, y] = [at(gi, from), at(gi, to)];
    return { dps: (y.dps / x.dps - 1) * 100, toughness: (y.toughness / x.toughness - 1) * 100 };
  };
  return build.gear.flatMap((g, gi) => {
    const a = g.augment;
    const t = a && COUNTED.includes(a.id) ? game.augments?.find((x) => x.id === a.id) : undefined;
    if (!a || !t || a.level >= t.maxLevel) return [];
    const next = gain(gi, a.level, a.level + 1);
    if (next.dps <= 1e-9 && next.toughness <= 1e-9) return [];
    return [{ slot: g.slot, id: a.id, level: a.level, maxLevel: t.maxLevel, next, top: gain(gi, a.level, t.maxLevel) }];
  });
}
