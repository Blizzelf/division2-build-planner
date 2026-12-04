import type { Build, GameData } from "./schema";
import { aggregate } from "./stats";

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

export function dps(build: Build, game: GameData) {
  const s = aggregate(build, game);
  const t = (k: keyof typeof s.totals) => (s.totals[k] ?? 0) / 100;
  const a = build.assumptions;
  const w = build.weapon;
  const rps = s.weapon.rpm / 60;
  // Augments are off in Raid, Incursion, Dark Zone and Conflict (PLAN 1.3)
  const augmentsOn = game.modes.find((m) => m.id === a.mode)?.augments ?? true;
  const augment = (id: string) =>
    augmentsOn
      ? build.gear.reduce((sum, g) => sum + (g.augment?.id === id ? (g.augment.value ?? 0) : 0), 0) / 100
      : 0;

  // Paradox: chance p per bullet for +2 bullets (PLAN 2.4.4). p is capped at 0.45, otherwise the magazine goes to infinity.
  // Magazine = floor((base + mod) × (1 + percent)); in game ACR 30 + 15 mod, 25% → 56 (PLAN 3.3)
  const magazine =
    Math.floor((w.magSize + (s.totals.magazineSize ?? 0)) * (1 + t("magazineSizePercent"))) /
    (1 - 2 * Math.min(augment("paradox"), 0.45));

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
    avgStacks = simulateStacks({ rps, magazine, reloadSec: s.weapon.reloadSec, accuracy: a.accuracy / 100, maxStacks, decay: st.decay });
    break;
  }

  const chc = Math.min(t("criticalHitChance"), (game.caps.find((c) => c.stat === "criticalHitChance")?.value ?? 100) / 100);
  const health = a.healthShare / 100;
  // Community model (PLAN 2.4.3, needs verification): CHD and HSD add up; set amplification, target type and Echo are separate multipliers
  const bulletDamage =
    s.weapon.damage *
    (1 + (perStack / 100) * avgStacks) *
    (1 + chc * t("criticalHitDamage") + (a.headshotRate / 100) * t("headshotDamage")) *
    (1 + health * t("healthDamage") + (1 - health) * t("armorDamage")) *
    (1 + augment("echo"));

  const cycleSec = magazine / rps + s.weapon.reloadSec;
  return {
    dps: (bulletDamage * (a.accuracy / 100) * magazine) / cycleSec,
    bulletDamage,
    avgStacks,
    maxStacks,
    perStack,
    magazine,
    cycleSec,
  };
}
