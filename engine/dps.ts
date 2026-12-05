import type { Build, GameData, TalentEffect } from "./schema";
import { survival } from "./survival";
import { aggregate, augmentValue, TYPE_DAMAGE } from "./stats";
import { activeTalents, specTalents } from "./talents";

interface StackSim {
  rps: number;
  magazine: number;
  reloadSec: number;
  accuracy: number; // 0..1
  maxStacks: number;
  decay: { upTo: number; perSec: number }[];
}

// Time step = one shot. Runs deterministically on the expected value (`accuracy` stacks per hit),
// repeating until the magazine-cycle average settles. Returns the average stacks at the moment of firing.
// shortcut: steady state of sustained fire, the climb from 0 at the start of a fight is not counted; add a duration parameter when a short-fight model is needed
export function simulateStacks({ rps, magazine, reloadSec, accuracy, maxStacks, decay }: StackSim) {
  if (maxStacks <= 0 || accuracy <= 0) return 0;
  const dt = 1 / rps;
  const decayStep = (s: number) =>
    Math.max(0, s - (decay.find((d) => s <= d.upTo) ?? decay[decay.length - 1]).perSec * dt);
  const shots = Math.max(1, Math.round(magazine));
  const reloadSteps = Math.round(reloadSec * rps);

  let s = 0;
  let avg = 0;
  for (let cycle = 0; cycle < 10_000; cycle++) {
    let sum = 0;
    for (let i = 0; i < shots; i++) {
      s = Math.min(maxStacks, s + accuracy);
      sum += s;
      s = decayStep(s);
    }
    for (let i = 0; i < reloadSteps; i++) s = decayStep(s);
    const prev = avg;
    avg = sum / shots;
    if (Math.abs(avg - prev) < 1e-9) break;
  }
  return avg;
}

// skip: a talent left out, to measure what that talent adds
function core(build: Build, game: GameData, skip?: string) {
  const a = build.assumptions;
  const w = build.weapon;
  const talents = activeTalents(build, game)
    .filter((name) => name !== skip)
    .flatMap((name) => (game.talentEffects?.find((x) => x.talent === name)?.effects ?? []).map((e) => ({ name, e })))
    .filter(({ e }) => e.kind !== "stat" || !e.weaponTypes || e.weaponTypes.includes(w.type));
  const up = (name: string, fallback: number) => (a.talentUptime?.[name] ?? fallback) / 100;
  // A conditional stat (a tree node's rate of fire, headshot damage...) joins the totals at value × uptime, so fire rate and reload follow it
  const tiers = new Map(specTalents(build, game).map((x) => [x.name, x.tier]));
  const s = aggregate(
    build,
    game,
    talents.flatMap(({ name, e }) =>
      e.kind === "stat" ? [{ stat: e.stat, value: e.values[Math.min(tiers.get(name) ?? e.values.length, e.values.length) - 1] * up(name, e.uptime ?? 100) }] : [],
    ),
  );
  const t = (k: keyof typeof s.totals) => (s.totals[k] ?? 0) / 100;
  const rps = s.weapon.rpm / 60;
  const acc = a.accuracy / 100;
  // Augments are off in Raid, Incursion, Dark Zone and Conflict (PLAN 1.3)
  const augmentsOn = game.modes.find((m) => m.id === a.mode)?.augments ?? true;
  const augment = (id: string) =>
    augmentsOn
      ? build.gear.reduce((sum, g) => sum + (g.augment?.id === id ? augmentValue(g.augment, game) : 0), 0) / 100
      : 0;

  // Paradox: chance p per bullet for +2 bullets (PLAN 2.4.4). p is capped at 0.45, otherwise the magazine goes to infinity.
  // Magazine = floor((base + mod) × (1 + percent)); in game ACR 30 + 15 mod, 25% → 56 (PLAN 3.3)
  const magazine =
    Math.floor((w.magSize + (s.totals.magazineSize ?? 0)) * (1 + t("magazineSizePercent"))) /
    (1 - 2 * Math.min(augment("paradox"), 0.45));

  const halves = talents.find((x) => x.e.kind === "halves")?.e as Extract<TalentEffect, { kind: "halves" }> | undefined;

  // shortcut: a talent's rate of fire multiplies the fire rate; how it combines with the Rate of Fire stat is not verified
  const rpsTop = halves ? rps * (1 + halves.top.rateOfFire / 100) : rps;
  const rpsBottom = halves ? rps * (1 + halves.bottom.rateOfFire / 100) : rps;
  const firingSec = magazine / 2 / rpsTop + magazine / 2 / rpsBottom;
  const cycleSec = firingSec + s.weapon.reloadSec;
  // An empty magazine fires nothing; keep the plain fire rate so nothing divides by zero
  const meanRps = firingSec > 0 ? magazine / firingSec : rps;
  const perCycleSec = (n: number) => (cycleSec > 0 ? n / cycleSec : 0);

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
  const chc = Math.min(t("criticalHitChance"), (game.caps.find((c) => c.stat === "criticalHitChance")?.value ?? 100) / 100);
  // Talent buckets (community model, PLAN 2.4.3): weapon damage pool, total weapon damage, amplified
  let wd = 0;
  let twd = perStack * avgStacks;
  let amplified = 1;
  for (const { name, e } of talents) {
    if (e.kind === "buff" && (!e.withBonusArmor || bonusArmor)) {
      if (e.bucket === "weaponDamage") wd += e.value * up(name, e.uptime);
      else if (e.bucket === "totalWeaponDamage") twd += e.value * up(name, e.uptime);
      else amplified *= 1 + (e.value * up(name, e.uptime)) / 100;
    } else if (e.kind === "critStacks") {
      // each stack lasts e.seconds, so the average count is the critical hits landed in that window
      twd += e.perStack * Math.min(e.maxStacks, perCycleSec(magazine * acc * chc) * e.seconds);
    } else if (e.kind === "hitStacks") {
      const avg = simulateStacks({ rps: meanRps, magazine, reloadSec: s.weapon.reloadSec, accuracy: acc, maxStacks: e.maxStacks, decay: [{ upTo: e.maxStacks, perSec: e.decayPerSec }] });
      amplified *= 1 + (e.perStack * avg * up(name, e.uptime)) / 100;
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
    // a talent that only gives bonus armor changes toughness, not damage
    modeled: [...new Set(talents.filter((x) => x.e.kind !== "bonusArmor").map((x) => x.name))],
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
