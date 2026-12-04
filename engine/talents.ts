import type { Build, GameData } from "./schema";
import { activeSets } from "./stats";

// Talents the build has on: gear and weapon talents, and set talents whose piece count is met. Each name once.
export function activeTalents(build: Build, game: GameData): string[] {
  const sets = activeSets(build, game).flatMap((s) => s.def.bonuses.flatMap((b) => (b.talent && s.pieces >= b.pieces ? [b.talent] : [])));
  return [...new Set([...build.gear.flatMap((g) => (g.talent ? [g.talent] : [])), ...(build.weapon.talent ? [build.weapon.talent] : []), ...sets])];
}

// Talent names the engine calculates: talentEffects, and each gear set's stacking, chest and backpack talents
export function countedTalents(game: GameData): Set<string> {
  return new Set([
    ...(game.talentEffects ?? []).map((t) => t.talent),
    ...game.gearSets.flatMap((s) => [
      ...s.bonuses.flatMap((b) => (b.stacking && b.talent ? [b.talent] : [])),
      ...(s.chestTalent ? [s.chestTalent.name] : []),
      ...(s.backpackTalent ? [s.backpackTalent.name] : []),
    ]),
  ]);
}

// The build's conditional talents and the uptime in use (the build's own, else the default)
export function talentUptimes(build: Build, game: GameData): { talent: string; uptime: number; note?: string }[] {
  return activeTalents(build, game).flatMap((name) => {
    const def = game.talentEffects?.find((t) => t.talent === name);
    const e = def?.effects.find((x) => "uptime" in x);
    if (!def || !e || !("uptime" in e)) return [];
    return [{ talent: name, uptime: build.assumptions.talentUptime?.[name] ?? e.uptime, ...(def.note && { note: def.note }) }];
  });
}
