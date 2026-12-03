import type { Build, GameData, StatKey, WeaponType } from "./schema";

export interface Contribution { source: string; stat: StatKey; value: number }
export interface CapWarning { stat: StatKey; total: number; cap: number; wasted: number }

const TYPE_DAMAGE: Record<WeaponType, StatKey> = {
  AR: "assaultRifleDamage",
  SMG: "smgDamage",
  LMG: "lmgDamage",
  MMR: "marksmanRifleDamage",
  Rifle: "rifleDamage",
  Shotgun: "shotgunDamage",
  Pistol: "pistolDamage",
};

// Build'de en az bir parçası olan setler (önce gear setler, sonra markalar) ve parça sayıları
export function activeSets(build: Build, game: GameData) {
  return ([[game.gearSets, "gearSet"], [game.brands, "brand"]] as const).flatMap(([defs, key]) =>
    defs.flatMap((def) => {
      const pieces = build.gear.filter((g) => g[key] === def.id).length;
      return pieces ? [{ kind: key, def, pieces }] : [];
    }),
  );
}

export function aggregate(build: Build, game: GameData) {
  const contributions: Contribution[] = [];
  const add = (source: string, rolls: { stat: StatKey; value: number }[]) =>
    rolls.forEach(({ stat, value }) => contributions.push({ source, stat, value }));

  add("Temel", game.base);

  // shortcut: gear expertise (+%30 armor) toplanmıyor, baz armor değeri bilinmiyor; armor hesabı gerektiğinde ekle
  for (const g of build.gear) {
    add(g.name, g.core.map((c) => ({ stat: c.type, value: c.value })));
    add(g.name, g.attributes);
    if (g.mod) add(g.name, [g.mod]);
  }

  const w = build.weapon;
  add(w.name, [...w.coreAttrs, ...(w.attribute ? [w.attribute] : []), ...w.mods]);
  // PLAN 2.4.3: expertise additive WD havuzunda (topluluk modeli, doğrulanmalı)
  if (w.expertise) add(`${w.name} (expertise)`, [{ stat: "weaponDamage", value: w.expertise }]);

  for (const { def, pieces } of activeSets(build, game))
    for (const b of def.bonuses) if (pieces >= b.pieces) add(`${def.name} (${b.pieces})`, b.effects);

  for (const o of build.other) add(o.source, o.stats);

  const totals: Partial<Record<StatKey, number>> = {};
  for (const c of contributions) totals[c.stat] = (totals[c.stat] ?? 0) + c.value;
  const t = (s: StatKey) => totals[s] ?? 0;

  const warnings: CapWarning[] = game.caps
    .filter((c) => t(c.stat) > c.value)
    .map((c) => ({ stat: c.stat, total: t(c.stat), cap: c.value, wasted: t(c.stat) - c.value }));

  return {
    contributions,
    totals,
    warnings,
    weapon: {
      damage: w.baseDamage * (1 + (t("weaponDamage") + t(TYPE_DAMAGE[w.type])) / 100),
      rpm: Math.floor((w.rpm * (100 + t("rateOfFire"))) / 100),
    },
  };
}

export type Summary = ReturnType<typeof aggregate>;

export function delta(before: Summary, after: Summary) {
  const stats = [...new Set([...Object.keys(before.totals), ...Object.keys(after.totals)])] as StatKey[];
  const d = (k: keyof Summary["weapon"]) => after.weapon[k] - before.weapon[k];
  return {
    stats: stats.map((stat) => {
      const b = before.totals[stat] ?? 0;
      const a = after.totals[stat] ?? 0;
      return { stat, before: b, after: a, delta: a - b };
    }),
    weapon: { damage: d("damage"), rpm: d("rpm") },
  };
}
