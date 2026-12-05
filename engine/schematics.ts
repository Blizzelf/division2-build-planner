import { dpsTotal } from "./dps";
import type { Build, GameData, Schematic, StatKey } from "./schema";
import { survival } from "./survival";

type Gear = Build["gear"][number];
type Roll = Gear["attributes"][number];
export type RangeOf = (stat: StatKey) => { min: number; max: number } | undefined;

// Schematics go only on Prototype pieces (prototype-rules.md 2.1); a gear set one needs a gear set piece, a brand one a brand piece
export const schematicFits = (g: Gear, s: Schematic) =>
  g.rarity === "prototype" &&
  (!s.slot || s.slot === g.slot) &&
  (s.fits === "prototype" || (s.fits === "gearSet" ? !!g.gearSet : !!g.brand));

const round1 = (x: number) => Math.round(x * 10) / 10;

// Every legal way to apply the Schematic (prototype-rules.md 2.2): it changes the piece's attributes only (not cores, the mod
// or fixed ones), each attribute at most once, a replace never makes a duplicate stat, an added line may stack.
// A set puts the attribute pct% of the way along its Prototype range, from the High-End maximum to the Prototype maximum (read in game).
// Each replace or set may be skipped; adding never costs anything, so it is always taken.
// A change that would only lower a value the piece keeps (a set below the roll, a replace into the same stat with less) is left out: skipping it is always better.
// A replace into a stat the engine has no key for (Swap Speed...) drops the old line; an add of one adds nothing.
export function schematicOptions(g: Gear, s: Schematic, rangeOf: RangeOf): Gear[] {
  const out: Gear[] = [];
  const walk = (e: number, attrs: (Roll | null)[], used: Set<number>, added: Roll[]) => {
    if (e === s.effects.length) {
      // copies: an edit to the piece afterwards must not reach the kept `before` or the piece it was made from
      out.push({ ...g, attributes: structuredClone(attrs.filter((a): a is Roll => a !== null)), schematic: { name: s.name, added, before: structuredClone(g.attributes) } });
      return;
    }
    const fx = s.effects[e];
    if (fx.kind === "add") return walk(e + 1, attrs, used, fx.stat ? [...added, { stat: fx.stat, value: fx.value }] : added);
    walk(e + 1, attrs, used, added);
    attrs.forEach((a, i) => {
      if (!a || used.has(i) || a.fixed) return;
      let to: Roll | null;
      if (fx.kind === "replace") {
        if (fx.stat && attrs.some((b, j) => j !== i && b?.stat === fx.stat)) return;
        if (fx.stat === a.stat && fx.value <= a.value) return;
        to = fx.stat ? { stat: fx.stat, value: fx.value } : null;
      } else {
        const range = rangeOf(a.stat);
        if (!range) return;
        to = { stat: a.stat, value: round1(range.min + (fx.pct / 100) * (range.max - range.min)) };
        if (to.value <= a.value) return;
      }
      walk(e + 1, attrs.map((b, j) => (j === i ? to : b)), new Set(used).add(i), added);
    });
  };
  walk(0, g.attributes, new Set(), []);
  return out;
}

// Takes the Schematic off: the attributes before it come back when they were kept; the added lines go
export function removeSchematic(g: Gear): Gear {
  const { schematic, ...rest } = g;
  return schematic?.before ? { ...rest, attributes: schematic.before } : rest;
}

// The editor's pick: the piece with this Schematic on it, replacing any Schematic it carried.
// Someone who picks a Schematic means to use it, so the application with the most effects taken wins;
// among those, the one that keeps DPS × toughness highest.
export function pickSchematic(build: Build, game: GameData, gi: number, s: Schematic, rangeOf: RangeOf): Gear {
  const base = removeSchematic(build.gear[gi]);
  // lines added, plus the piece's lines that are no longer there as they were (changed or dropped)
  const taken = (o: Gear) => o.schematic!.added.length + base.attributes.filter((a) => !o.attributes.some((x) => x.stat === a.stat && x.value === a.value)).length;
  const worth = (o: Gear) => {
    const trial = structuredClone(build);
    trial.gear[gi] = o;
    return dpsTotal(trial, game) * survival(trial, game).scoreWithShield;
  };
  return schematicOptions(base, s, rangeOf)
    .map((o) => ({ o, taken: taken(o), worth: worth(o) }))
    .reduce((a, b) => (b.taken > a.taken || (b.taken === a.taken && b.worth > a.worth) ? b : a)).o;
}

// dps, toughness: percent gain against the build as it is; piece: what Apply puts in the slot
export interface SchematicTip {
  slot: Gear["slot"];
  name: string;
  expertise: number;
  piece: Gear;
  dps: number;
  toughness: number;
}

// For each Prototype piece without a Schematic and each Schematic that fits it: the best application for DPS and the best
// for toughness. Below 0.05% shows as +0.0% and is no tip. Top `limit` per list.
export function schematicTips(build: Build, game: GameData, schematics: Schematic[], rangeOf: RangeOf, limit = 3) {
  const measure = (b: Build) => ({ dps: dpsTotal(b, game), toughness: survival(b, game).scoreWithShield });
  const now = measure(build);
  const dps: SchematicTip[] = [];
  const toughness: SchematicTip[] = [];
  build.gear.forEach((g, gi) => {
    if (g.schematic) return;
    for (const s of schematics.filter((x) => schematicFits(g, x))) {
      const tips = schematicOptions(g, s, rangeOf).map((piece) => {
        const trial = structuredClone(build);
        trial.gear[gi] = piece;
        const m = measure(trial);
        return { slot: g.slot, name: s.name, expertise: s.expertise, piece, dps: (m.dps / now.dps - 1) * 100, toughness: (m.toughness / now.toughness - 1) * 100 };
      });
      for (const [list, key] of [[dps, "dps"], [toughness, "toughness"]] as const) {
        const best = tips.reduce((a, b) => (b[key] > a[key] ? b : a), tips[0]);
        if (best && best[key] >= 0.05) list.push(best);
      }
    }
  });
  return {
    dps: dps.sort((a, b) => b.dps - a.dps).slice(0, limit),
    toughness: toughness.sort((a, b) => b.toughness - a.toughness).slice(0, limit),
  };
}
