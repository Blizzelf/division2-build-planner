import type { Build, GameData } from "./schema";
import { activeSets, specSummary } from "./stats";

// Specialization nodes the build has taken that talentEffects calculates, with the tier taken.
// The name is "<Tree> <Node>", so a node cannot be mistaken for a gear talent. A node that needs another weapon type is left out.
export function specTalents(build: Build, game: GameData): { name: string; tier: number }[] {
  const s = specSummary(build, game);
  if (!s) return [];
  return s.nodes.flatMap((n) => {
    const name = `${s.spec.name} ${n.node.name}`;
    const def = n.tier > 0 ? game.talentEffects?.find((t) => t.talent === name) : undefined;
    const applies = def?.effects.some((e) => e.kind !== "stat" || !e.weaponTypes || e.weaponTypes.includes(build.weapon.type));
    return applies ? [{ name, tier: n.tier }] : [];
  });
}

// A "<Tree> <Node>" name; typed as a gear or weapon talent it does not turn the node on
const isSpecName = (name: string, game: GameData) => !!game.specializations?.some((s) => s.nodes.some((n) => name === `${s.name} ${n.name}`));

// Talents the build has on: gear and weapon talents, set talents whose piece count is met, and calculated specialization nodes. Each name once.
export function activeTalents(build: Build, game: GameData): string[] {
  const sets = activeSets(build, game).flatMap((s) => s.def.bonuses.flatMap((b) => (b.talent && s.pieces >= b.pieces ? [b.talent] : [])));
  const worn = [...build.gear.flatMap((g) => (g.talent ? [g.talent] : [])), ...(build.weapon.talent ? [build.weapon.talent] : [])].filter((n) => !isSpecName(n, game));
  return [...new Set([...worn, ...sets, ...specTalents(build, game).map((x) => x.name)])];
}

// Gear, weapon and set talent names the engine calculates: talentEffects, and each gear set's stacking, chest and backpack talents.
// Specialization nodes are not in it; specTalents lists those for a build.
export function countedTalents(game: GameData): Set<string> {
  return new Set([
    ...(game.talentEffects ?? []).map((t) => t.talent).filter((n) => !isSpecName(n, game)),
    ...game.gearSets.flatMap((s) => [
      ...s.bonuses.flatMap((b) => (b.stacking && b.talent ? [b.talent] : [])),
      ...(s.chestTalent ? [s.chestTalent.name] : []),
      ...(s.backpackTalent ? [s.backpackTalent.name] : []),
    ]),
  ]);
}

// A counted talent that changes only toughness, not DPS (bonus armor, or another talent's bonus armor per stack)
export function toughnessOnly(name: string, game: GameData) {
  const effects = game.talentEffects?.find((t) => t.talent === name)?.effects ?? [];
  return effects.length > 0 && effects.every((e) => e.kind === "bonusArmor" || e.kind === "damageTaken" || (e.kind === "stackMod" && e.maxStacks === undefined));
}

// The build's conditional talents and the uptime in use (the build's own, else the default)
export function talentUptimes(build: Build, game: GameData): { talent: string; uptime: number; note?: string }[] {
  return activeTalents(build, game).flatMap((name) => {
    const def = game.talentEffects?.find((t) => t.talent === name);
    const e = def?.effects.find((x) => "uptime" in x);
    if (!def || !e || !("uptime" in e) || e.uptime === undefined) return [];
    return [{ talent: name, uptime: build.assumptions.talentUptime?.[name] ?? e.uptime, ...(def.note && { note: def.note }) }];
  });
}
