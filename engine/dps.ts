import { fireCycle, hitStacks, simulateStacks } from "./cycle";
import type { Build, GameData } from "./schema";
import { survival } from "./survival";
import { capOf, TYPE_DAMAGE } from "./stats";

// The stack simulation lives with the magazine cycle; callers of this module keep finding it here
export { simulateStacks };

// skip: a talent left out, to measure what that talent adds
function core(build: Build, game: GameData, skip?: string) {
  const cycle = fireCycle(build, game, skip);
  const { a, w, talents, up, s, t, acc, augment, magazine, halves, cycleSec, meanRps, perCycleSec } = cycle;

  // Stacking set bonus: the first set that meets its piece threshold. The set chest/backpack overrides the values.
  let perStack = 0;
  let maxStacks = 0;
  let avgStacks = 0;
  for (const set of game.gearSets) {
    const worn = build.gear.filter((g) => g.gearSet === set.id);
    const st = set.bonuses.find((b) => b.stacking && worn.length >= b.pieces)?.stacking;
    if (!st) continue;
    const has = (slot: string) => worn.some((g) => g.slot === slot);
    perStack = (has("backpack") && set.backpackTalent?.perStack) || st.perStack;
    maxStacks = (has("chest") && set.chestTalent?.maxStacks) || st.maxStacks;
    avgStacks = simulateStacks({ rps: meanRps, magazine, reloadSec: s.weapon.reloadSec, accuracy: acc, maxStacks, decay: st.decay });
    break;
  }

  // A buff that needs bonus armor counts only while a talent gives it; asked only when such a buff is on
  const bonusArmor = talents.some(({ e }) => e.kind === "buff" && e.withBonusArmor) && survival(build, game).bonusSources.length > 0;
  const chc = Math.min(t("criticalHitChance"), capOf(s, "criticalHitChance") / 100);
  // Talent buckets (community model, PLAN 2.4.3): weapon damage pool, total weapon damage, amplified
  let wd = 0;
  let twd = perStack * avgStacks;
  let amplified = 1;
  for (const { name, e } of talents) {
    if (e.kind === "buff" && (!e.withBonusArmor || bonusArmor)) {
      // always on: no uptime to set, so a typed one is ignored
      const on = e.uptime === undefined ? 1 : up(name, e.uptime);
      if (e.bucket === "weaponDamage") wd += e.value * on;
      else if (e.bucket === "totalWeaponDamage") twd += e.value * on;
      else amplified *= 1 + (e.value * on) / 100;
    } else if (e.kind === "critStacks") {
      // each stack lasts e.seconds, so the average count is the critical hits landed in that window
      twd += e.perStack * Math.min(e.maxStacks, perCycleSec(magazine * acc * chc) * e.seconds);
    } else if (e.kind === "hitStacks") {
      // the limit may be another talent's doing (Max BPM)
      const h = hitStacks(build, game, name, cycle)!;
      amplified *= 1 + (h.perStack * h.average * h.uptime) / 100;
    }
  }

  const health = a.healthShare / 100;
  const outOfCover = (a.outOfCoverShare ?? game.outOfCoverShare ?? 0) / 100;
  const pool = (s.totals.weaponDamage ?? 0) + (s.totals[TYPE_DAMAGE[w.type]] ?? 0) + wd;
  // Community model (PLAN 2.4.3): CHD and HSD add up; set amplification, target type and Echo are separate multipliers.
  // Read on the shooting range (PLAN 3.3): Health Damage and damage to target out of cover each multiply on their own.
  const bullet = (extraWd: number, extraTwd: number) =>
    w.baseDamage *
    (1 + (pool + extraWd) / 100) *
    (1 + (twd + extraTwd) / 100) *
    (1 + chc * t("criticalHitDamage") + (a.headshotRate / 100) * t("headshotDamage")) *
    (1 + health * t("healthDamage") + (1 - health) * t("armorDamage")) *
    (1 + outOfCover * t("outOfCoverDamage")) *
    (1 + augment("echo")) *
    amplified;
  const bulletDamage = halves ? (bullet(halves.top.weaponDamage, 0) + bullet(0, halves.bottom.totalWeaponDamage)) / 2 : bullet(0, 0);

  return {
    dps: perCycleSec(bulletDamage * acc * magazine),
    bulletDamage,
    avgStacks,
    maxStacks,
    perStack,
    magazine,
    cycleSec,
    // a talent that only gives bonus armor, or only changes another's bonus armor (Cold), changes toughness, not damage
    modeled: [...new Set(talents.filter((x) => x.e.kind !== "bonusArmor" && x.e.kind !== "damageTaken" && !(x.e.kind === "stackMod" && x.e.maxStacks === undefined)).map((x) => x.name))],
  };
}

// The DPS alone. dps() runs the model once more per talent for its breakdown; a caller that compares many builds does not need that.
export const dpsTotal = (build: Build, game: GameData) => core(build, game).dps;

export function dps(build: Build, game: GameData) {
  const r = core(build, game);
  const { modeled, ...rest } = r;
  // What each talent adds: DPS with it over DPS without it
  return {
    ...rest,
    talents: modeled.map((name) => {
      const without = core(build, game, name).dps;
      return { name, effect: without > 0 ? r.dps / without - 1 : 0 };
    }),
  };
}
