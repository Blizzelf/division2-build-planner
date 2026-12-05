import type { Build, GameData, TalentEffect } from "./schema";
import { aggregate, augmentValue } from "./stats";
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

// The magazine cycle of a build and the talent effects in use: what DPS and the stacking talents both need.
// It asks nothing of survival, so survival can use it (Heartstopper's bonus armor) while DPS asks survival (Intimidate).
// skip: a talent left out, to measure what that talent adds
export function fireCycle(build: Build, game: GameData, skip?: string) {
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
  return { a, w, talents, up, s, t, acc, augment, magazine, halves, cycleSec, meanRps, perCycleSec };
}

// A stacking talent's stacks on this build, with what another worn talent changes about them (Max BPM the limit, Cold the bonus armor).
// uptime: the share of hits that count, 0 to 1. Undefined when the talent is not in use.
export function hitStacks(build: Build, game: GameData, name: string, cycle = fireCycle(build, game)) {
  const e = cycle.talents.flatMap((x) => (x.name === name && x.e.kind === "hitStacks" ? [x.e] : []))[0];
  if (!e) return undefined;
  const mods = cycle.talents.flatMap((x) => (x.e.kind === "stackMod" && x.e.talent === name ? [x.e] : []));
  // one talent changes the limit and one the bonus armor (a chest and a backpack); were there two for the same number, the first worn counts
  const maxStacks = mods.find((m) => m.maxStacks !== undefined)?.maxStacks ?? e.maxStacks;
  const bonusArmor = mods.find((m) => m.bonusArmor !== undefined)?.bonusArmor ?? e.bonusArmor ?? 0;
  // an empty magazine fires nothing; the simulation would count it as one shot
  const average = cycle.magazine <= 0 ? 0 : simulateStacks({ rps: cycle.meanRps, magazine: cycle.magazine, reloadSec: cycle.s.weapon.reloadSec, accuracy: cycle.acc, maxStacks, decay: [{ upTo: maxStacks, perSec: e.decayPerSec }] });
  return { perStack: e.perStack, maxStacks, bonusArmor, average, uptime: cycle.up(name, e.uptime) };
}
