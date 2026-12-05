import type { Build, GameData, StatKey, WeaponType } from "./schema";

type Augment = NonNullable<Build["gear"][number]["augment"]>;
// A piece's augment percent: the value read in game if typed, else the level's value from the table (stops at the top level)
export function augmentValue(a: Pick<Augment, "id" | "level" | "value">, game: GameData): number {
  if (a.value !== undefined) return a.value;
  const t = game.augments?.find((x) => x.id === a.id);
  // rounded to the table's two decimals, so 1.2 + 0.2 × 6 is 2.4 and not 2.4000000000000004
  return t ? Math.round((t.base + t.step * (Math.min(a.level, t.maxLevel) - 1)) * 100) / 100 : 0;
}

export interface Contribution { source: string; stat: StatKey; value: number }
export interface CapWarning { stat: StatKey; total: number; cap: number; wasted: number }

export const TYPE_DAMAGE: Record<WeaponType, StatKey> = {
  AR: "assaultRifleDamage",
  SMG: "smgDamage",
  LMG: "lmgDamage",
  MMR: "marksmanRifleDamage",
  Rifle: "rifleDamage",
  Shotgun: "shotgunDamage",
  Pistol: "pistolDamage",
};

// Total point cap of the spec tree; not in the data, taken from the div2hub README (165 in game)
export const SPEC_POINTS = 165;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export function specSummary(build: Build, game: GameData) {
  const sel = build.specialization;
  const spec = sel && game.specializations?.find((s) => s.id === sel.id);
  if (!sel || !spec) return undefined;
  const nodes = spec.nodes.map((node) => {
    const tier = Math.min(sel.tiers[node.name] ?? 0, node.costs.length);
    return { node, tier, cost: sum(node.costs.slice(0, tier)) };
  });
  const hub = (name?: string) => spec.hubs.find((h) => h.name === name);
  // Tree order (PLAN 3.3): a node opens once its parent node is at tier 1; a hub passes the question up to its own parent.
  // A break is reported, not enforced: the node's effect still counts.
  const missing = (parent?: string): string | undefined => {
    if (!parent) return undefined;
    const h = hub(parent);
    if (h) return missing(h.parent);
    return nodes.find((n) => n.node.name === parent)?.tier ? undefined : parent;
  };
  // The catalog's total can differ from the game's; the fix is known only for a tree with every node outside the hubs fully upgraded
  const fix = game.specPointFixes?.find((f) => f.spec === spec.id);
  const full = nodes.every((n) => hub(n.node.parent) || n.tier === n.node.costs.length);
  return {
    spec,
    nodes,
    points: sum(nodes.map((n) => n.cost)) + (fix && full ? fix.points : 0),
    ...(fix && full && { pointsNote: fix.note }),
    problems: nodes.flatMap((n) => {
      const needs = n.tier ? missing(n.node.parent) : undefined;
      return needs ? [{ node: n.node.name, needs }] : [];
    }),
    hubs: spec.hubs.map((h) => ({ ...h, used: sum(nodes.filter((n) => n.node.parent === h.name).map((n) => n.cost)) })),
    effects: nodes.flatMap((n) => (n.tier ? n.node.effects[n.tier - 1] : [])),
  };
}

// Sets with at least one piece in the build (gear sets first, then brands) and their piece counts
export function activeSets(build: Build, game: GameData) {
  return ([[game.gearSets, "gearSet"], [game.brands, "brand"]] as const).flatMap(([defs, key]) =>
    defs.flatMap((def) => {
      const pieces = build.gear.filter((g) => g[key] === def.id).length;
      return pieces ? [{ kind: key, def, pieces }] : [];
    }),
  );
}

// The season events the build has switched on (assumptions.events) that the game data knows
export const activeEvents = (build: Build, game: GameData) => (game.events ?? []).filter((e) => build.assumptions.events?.includes(e.id));

// extra: stats from conditional talents, already averaged over their uptime; only the DPS model passes them
export function aggregate(build: Build, game: GameData, extra: { stat: StatKey; value: number }[] = []) {
  const contributions: Contribution[] = [];
  const add = (source: string, rolls: { stat: StatKey; value: number }[]) =>
    rolls.forEach(({ stat, value }) => contributions.push({ source, stat, value }));

  add("Base", game.base);

  // shortcut: gear expertise (+30% armor) is not summed, the base armor value is unknown; add it when armor math is needed
  for (const g of build.gear) {
    add(g.name, g.core.map((c) => ({ stat: c.type, value: c.value })));
    add(g.name, g.attributes);
    if (g.mod) add(g.name, [g.mod]);
    if (g.schematic) add(`${g.name} (${g.schematic.name})`, g.schematic.added);
  }

  const w = build.weapon;
  add(w.name, [...w.coreAttrs, ...(w.attribute ? [w.attribute] : []), ...w.mods, ...(w.modSlots ?? []).flatMap((s) => s.mod?.stats ?? [])]);
  if (w.schematic) add(`${w.name} (${w.schematic.name})`, w.schematic.added);
  // PLAN 2.4.3: expertise is in the additive WD pool (community model, needs verification)
  if (w.expertise) add(`${w.name} (expertise)`, [{ stat: "weaponDamage", value: w.expertise }]);

  for (const { def, pieces } of activeSets(build, game))
    for (const b of def.bonuses) if (pieces >= b.pieces) add(`${def.name} (${b.pieces})`, b.effects);

  const spec = specSummary(build, game);
  if (spec) add(`Specialization (${spec.spec.name})`, spec.effects);

  for (const o of build.other) add(o.source, o.stats);
  const events = activeEvents(build, game);
  for (const e of events) add(`${e.name} (season event)`, e.stats);
  add("Talents (average)", extra);

  const totals: Partial<Record<StatKey, number>> = {};
  for (const c of contributions) totals[c.stat] = (totals[c.stat] ?? 0) + c.value;
  const t = (s: StatKey) => totals[s] ?? 0;

  // The caps in force: the game's, raised by what a running event adds (Redline Overdrive: Critical Hit Chance cap +25)
  const caps = game.caps.map((c) => ({ stat: c.stat, value: c.value + sum(events.flatMap((e) => e.caps.filter((x) => x.stat === c.stat).map((x) => x.value))) }));
  const warnings: CapWarning[] = caps
    .filter((c) => t(c.stat) > c.value)
    .map((c) => ({ stat: c.stat, total: t(c.stat), cap: c.value, wasted: t(c.stat) - c.value }));

  return {
    contributions,
    totals,
    caps,
    warnings,
    weapon: {
      damage: w.baseDamage * (1 + (t("weaponDamage") + t(TYPE_DAMAGE[w.type])) / 100),
      rpm: Math.floor((w.rpm * (100 + t("rateOfFire"))) / 100),
      // The game's Reload Speed Bonus is Weapon Handling + Reload Speed; 2.24 / 1.6 = 1.4 matches the stat screen
      reloadSec: w.reloadSec / (1 + (t("weaponHandling") + t("reloadSpeed")) / 100),
    },
  };
}

export type Summary = ReturnType<typeof aggregate>;

// The cap in force for a stat, in percent; 100 where the game has none
export const capOf = (s: Pick<Summary, "caps">, stat: StatKey) => s.caps.find((c) => c.stat === stat)?.value ?? 100;

export function delta(before: Summary, after: Summary) {
  const stats = [...new Set([...Object.keys(before.totals), ...Object.keys(after.totals)])] as StatKey[];
  const d = (k: keyof Summary["weapon"]) => after.weapon[k] - before.weapon[k];
  return {
    stats: stats.map((stat) => {
      const b = before.totals[stat] ?? 0;
      const a = after.totals[stat] ?? 0;
      return { stat, before: b, after: a, delta: a - b };
    }),
    weapon: { damage: d("damage"), rpm: d("rpm"), reloadSec: d("reloadSec") },
  };
}
