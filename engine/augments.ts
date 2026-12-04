import { dpsTotal } from "./dps";
import type { AugmentId, Build, GameData } from "./schema";
import { augmentValue } from "./stats";
import { survival } from "./survival";

export { augmentValue };

// Augments the engine counts; the others (Quantum, Amalgam...) are not in the math, so a level adds nothing it can show
const COUNTED: AugmentId[] = ["echo", "paradox", "entropy"];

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
export function augmentTips(build: Build, game: GameData): AugmentTip[] {
  const now = { dps: dpsTotal(build, game), toughness: survival(build, game).scoreWithShield };
  const at = (gi: number, level: number): Gain => {
    const b = structuredClone(build);
    const a = b.gear[gi].augment!;
    b.gear[gi].augment = { id: a.id, level, value: augmentValue({ id: a.id, level }, game) };
    return { dps: (dpsTotal(b, game) / now.dps - 1) * 100, toughness: (survival(b, game).scoreWithShield / now.toughness - 1) * 100 };
  };
  return build.gear.flatMap((g, gi) => {
    const a = g.augment;
    const t = a && COUNTED.includes(a.id) ? game.augments?.find((x) => x.id === a.id) : undefined;
    if (!a || !t || a.level >= t.maxLevel) return [];
    const next = at(gi, a.level + 1);
    if (next.dps <= 1e-9 && next.toughness <= 1e-9) return [];
    return [{ slot: g.slot, id: a.id, level: a.level, maxLevel: t.maxLevel, next, top: at(gi, t.maxLevel) }];
  });
}
