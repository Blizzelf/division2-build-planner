import { CLASS_CORE } from "./catalog";
import { dpsTotal } from "./dps";
import type { Build, GameData, Schematic, StatKey } from "./schema";
import { survival } from "./survival";

type Gear = Build["gear"][number];
type Weapon = Build["weapon"];
type Roll = Gear["attributes"][number];
export type RangeOf = (stat: StatKey) => { min: number; max: number } | undefined;

// A talent Schematic's one effect; an attribute Schematic has none
const swap = (s: Schematic) => s.effects.flatMap((e) => (e.kind === "talent" ? [e] : []))[0];
export const isTalentSchematic = (s: Schematic) => !!swap(s);
// A talent Schematic needs a talent it may replace: the item has one, it is not a fixed one, and it is not the same talent already
const swappable = (talent: string | undefined, s: Schematic) => !swap(s) || (!!talent && talent !== swap(s).talent && swap(s).from.includes(talent));
// Names repeat (Rifleman is an attribute and a talent Schematic, both fit a rifle), so lists and selects go by key.
// wornKey: the key of the Schematic on an item, "" when it has none
export const schematicKey = (s: Schematic) => (swap(s) ? `talent:${s.name}` : s.name);
export const wornKey = (x?: { name: string; talentBefore?: string }) => (!x ? "" : x.talentBefore !== undefined ? `talent:${x.name}` : x.name);

// Schematics go only on Prototype pieces (prototype-rules.md 2.1); a gear set one needs a gear set piece, a brand one a brand piece
export const schematicFits = (g: Gear, s: Schematic) =>
  g.rarity === "prototype" &&
  swappable(g.talent, s) &&
  (!s.slot || s.slot === g.slot) &&
  (s.fits === "prototype" || (s.fits === "gearSet" && !!g.gearSet) || (s.fits === "brandSet" && !!g.brand));

// On a weapon marked Prototype: the weapon Schematics of its class or of any class, and the any-item ones
export const weaponSchematicFits = (w: Weapon, s: Schematic) =>
  !!w.prototype && swappable(w.talent, s) && (s.fits === "prototype" || (s.fits === "weapon" && (!s.weaponType || s.weaponType === w.type)));

// Marks the weapon Prototype. A weapon saved before the catalog flagged a named weapon's own third attribute carries no flag:
// when the catalog weapon of the same name fixes that stat, the line is fixed here too (as recal does for gear).
export function markPrototype(w: Weapon, catalog: Weapon[]): Weapon {
  const known = catalog.find((c) => c.name === w.name)?.attribute;
  const own = !!w.attribute && !!known?.fixed && known.stat === w.attribute.stat;
  return { ...w, prototype: true, ...(own && { attribute: { ...w.attribute!, fixed: true } }) };
}

const round1 = (x: number) => Math.round(x * 10) / 10;

// Every legal way to apply the Schematic to a list of changeable lines (prototype-rules.md 2.2): each line is changed at most once,
// a fixed one never, a replace never makes a duplicate stat, an added line may stack.
// A set puts the attribute pct% of the way along its Prototype range, from the High-End maximum to the Prototype maximum (read in game).
// Each replace or set may be skipped; adding never costs anything, so it is always taken.
// A change that would only lower a value the item keeps (a set below the roll, a replace into the same stat with less) is left out: skipping it is always better.
// A replace into a stat the engine has no key for (Swap Speed...) drops the old line; an add of one adds nothing.
function applications(lines: Roll[], s: Schematic, rangeOf: RangeOf) {
  const out: { lines: Roll[]; added: Roll[] }[] = [];
  const walk = (e: number, attrs: (Roll | null)[], used: Set<number>, added: Roll[]) => {
    if (e === s.effects.length) {
      // copies: an edit to the item afterwards must not reach the kept `before` or the item it was made from
      out.push({ lines: structuredClone(attrs.filter((a): a is Roll => a !== null)), added });
      return;
    }
    const fx = s.effects[e];
    if (fx.kind === "talent") return walk(e + 1, attrs, used, added);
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
  walk(0, lines, new Set(), []);
  return out;
}

// Gear: the Schematic changes the piece's attributes only (not cores, the mod or fixed ones)
// A talent Schematic changes the talent only: one way to apply it, and no `before`, so lines edited while it is on stay when it comes off
export const schematicOptions = (g: Gear, s: Schematic, rangeOf: RangeOf): Gear[] =>
  swap(s)
    ? [{ ...g, talent: swap(s).talent, schematic: { name: s.name, added: [], talentBefore: g.talent! } }]
    : applications(g.attributes, s, rangeOf).map((o) => ({ ...g, attributes: o.lines, schematic: { name: s.name, added: o.added, before: structuredClone(g.attributes) } }));

// Weapon: only the third attribute is offered, the cores are not (ProtoLab, read in game).
// Estimated, not tried in game: a replace cannot turn the line into the class's own core stat, as recalibration cannot (Library).
export function weaponSchematicOptions(w: Weapon, s: Schematic, rangeOf: RangeOf): Weapon[] {
  const { attribute, ...rest } = w;
  const before = attribute ? [attribute] : [];
  if (swap(s)) return [{ ...w, talent: swap(s).talent, schematic: { name: s.name, added: [], talentBefore: w.talent! } }];
  return applications(before, s, rangeOf)
    .filter((o) => !o.lines[0] || o.lines[0].stat !== CLASS_CORE[w.type] || o.lines[0].stat === attribute?.stat)
    .map((o) => ({ ...rest, ...(o.lines[0] && { attribute: o.lines[0] }), schematic: { name: s.name, added: o.added, before: structuredClone(before) } }));
}

// Takes the Schematic off: the attributes before it come back when they were kept; the added lines go; a swapped talent comes back
export function removeSchematic(g: Gear): Gear {
  const { schematic, ...item } = g;
  const rest = schematic?.talentBefore === undefined ? item : { ...item, talent: schematic.talentBefore };
  return schematic?.before ? { ...rest, attributes: schematic.before } : rest;
}

export function removeWeaponSchematic(w: Weapon): Weapon {
  const { schematic, ...item } = w;
  const rest = schematic?.talentBefore === undefined ? item : { ...item, talent: schematic.talentBefore };
  if (!schematic?.before) return rest;
  const { attribute, ...bare } = rest;
  return schematic.before[0] ? { ...bare, attribute: schematic.before[0] } : bare;
}

// Someone who picks a Schematic means to use it, so the application with the most effects taken wins;
// among those, the one that keeps DPS × toughness highest.
// taken: lines added, plus the item's lines that are no longer there as they were (changed or dropped)
function pick<T extends { schematic?: { added: Roll[] } }>(options: T[], base: Roll[], lines: (o: T) => Roll[], trial: (o: T) => Build, game: GameData): T {
  const taken = (o: T) => o.schematic!.added.length + base.filter((a) => !lines(o).some((x) => x.stat === a.stat && x.value === a.value)).length;
  const worth = (o: T) => dpsTotal(trial(o), game) * survival(trial(o), game).scoreWithShield;
  return options.map((o) => ({ o, taken: taken(o), worth: worth(o) })).reduce((a, b) => (b.taken > a.taken || (b.taken === a.taken && b.worth > a.worth) ? b : a)).o;
}

// The editor's pick: the piece with this Schematic on it, replacing any Schematic it carried
export function pickSchematic(build: Build, game: GameData, gi: number, s: Schematic, rangeOf: RangeOf): Gear {
  const base = removeSchematic(build.gear[gi]);
  const trial = (o: Gear) => ({ ...build, gear: build.gear.map((g, i) => (i === gi ? o : g)) });
  return pick(schematicOptions(base, s, rangeOf), base.attributes, (o) => o.attributes, trial, game);
}

export function pickWeaponSchematic(build: Build, game: GameData, s: Schematic, rangeOf: RangeOf): Weapon {
  const base = removeWeaponSchematic(build.weapon);
  const line = (w: Weapon) => (w.attribute ? [w.attribute] : []);
  return pick(weaponSchematicOptions(base, s, rangeOf), line(base), line, (o) => ({ ...build, weapon: o }), game);
}

// dps, toughness: percent gain against the build as it is; piece / weapon: what Apply puts in the build
export type SchematicTip = { name: string; expertise: number; dps: number; toughness: number } & ({ slot: Gear["slot"]; piece: Gear } | { slot: "weapon"; weapon: Weapon });

// For each Prototype piece without a Schematic, the weapon included, and each Schematic that fits it: the best application
// for DPS and the best for toughness. Below 0.05% shows as +0.0% and is no tip. Top `limit` per list.
export function schematicTips(build: Build, game: GameData, schematics: Schematic[], rangeOf: RangeOf, limit = 3, weaponRangeOf: RangeOf = () => undefined) {
  const measure = (b: Build) => ({ dps: dpsTotal(b, game), toughness: survival(b, game).scoreWithShield });
  const now = measure(build);
  const dps: SchematicTip[] = [];
  const toughness: SchematicTip[] = [];
  const gain = (s: Schematic, trial: Build) => {
    const m = measure(trial);
    return { name: s.name, expertise: s.expertise, dps: (m.dps / now.dps - 1) * 100, toughness: (m.toughness / now.toughness - 1) * 100 };
  };
  const keep = (tips: SchematicTip[]) => {
    for (const [list, key] of [[dps, "dps"], [toughness, "toughness"]] as const) {
      const best = tips.reduce((a, b) => (b[key] > a[key] ? b : a), tips[0]);
      if (best && best[key] >= 0.05) list.push(best);
    }
  };
  build.gear.forEach((g, gi) => {
    if (g.schematic) return;
    for (const s of schematics.filter((x) => schematicFits(g, x)))
      keep(schematicOptions(g, s, rangeOf).map((piece) => ({ slot: g.slot, piece, ...gain(s, { ...build, gear: build.gear.map((x, i) => (i === gi ? piece : x)) }) })));
  });
  const w = build.weapon;
  if (!w.schematic)
    for (const s of schematics.filter((x) => weaponSchematicFits(w, x)))
      keep(weaponSchematicOptions(w, s, weaponRangeOf).map((weapon) => ({ slot: "weapon" as const, weapon, ...gain(s, { ...build, weapon }) })));
  return {
    dps: dps.sort((a, b) => b.dps - a.dps).slice(0, limit),
    toughness: toughness.sort((a, b) => b.toughness - a.toughness).slice(0, limit),
  };
}
