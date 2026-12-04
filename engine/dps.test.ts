import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import gameJson from "../data/y8/game.json";
import { dps, simulateStacks } from "./dps";
import { Build, GameData } from "./schema";
import { aggregate } from "./stats";

const game = GameData.parse(gameJson);
const base = Build.parse(buildJson);
const vary = (fn: (b: Build) => void) => {
  const b = structuredClone(base);
  fn(b);
  return b;
};
const piece = (b: Build, slot: string) => b.gear.find((g) => g.slot === slot)!;
const noAugments = (b: Build) => b.gear.forEach((g) => delete g.augment);
const perfectAim = (b: Build) => void (b.assumptions = { accuracy: 100, headshotRate: 0, healthShare: 0 });

describe("simulateStacks", () => {
  const decay = [
    { upTo: 50, perSec: 1 },
    { upTo: 100, perSec: 2 },
    { upTo: 200, perSec: 3 },
  ];

  it("fast, accurate fire reaches the cap", () => {
    expect(simulateStacks({ rps: 10, magazine: 1000, reloadSec: 0, accuracy: 1, maxStacks: 100, decay })).toBeCloseTo(100, 5);
  });

  it("no stacks build up on misses", () => {
    expect(simulateStacks({ rps: 10, magazine: 50, reloadSec: 2, accuracy: 0, maxStacks: 100, decay })).toBe(0);
  });

  it("stacks stay at 1 when decay equals the fire rate", () => {
    expect(simulateStacks({ rps: 1, magazine: 10, reloadSec: 0, accuracy: 1, maxStacks: 100, decay })).toBeCloseTo(1, 5);
  });

  it("stacks lost during reload pull the average below the cap", () => {
    // by hand: reload 2 s × 3/s = 6 lost; in-magazine samples 194.7 … 200, average 197.72
    expect(simulateStacks({ rps: 10, magazine: 10, reloadSec: 2, accuracy: 1, maxStacks: 200, decay })).toBeCloseTo(197.72, 2);
  });
});

describe("dps", () => {
  const clean = vary((b) => (noAugments(b), perfectAim(b)));

  it("bullet damage × bullets that hit / cycle time", () => {
    const s = aggregate(clean, game);
    const r = dps(clean, game);
    expect(r.magazine).toBe(87);
    expect(r.maxStacks).toBe(200);
    expect(r.perStack).toBe(0.65);
    const bullet = s.weapon.damage * (1 + 0.0065 * r.avgStacks) * (1 + 0.6 * 1.437);
    expect(r.bulletDamage).toBeCloseTo(bullet, 3);
    expect(r.dps).toBeCloseTo((bullet * 87) / (87 / (977 / 60) + 1.4), 3);
  });

  it("headshot rate and health damage share enter the multiplier", () => {
    const b = vary((b) => {
      noAugments(b);
      b.assumptions = { accuracy: 100, headshotRate: 50, healthShare: 100 };
    });
    const ratio = dps(b, game).bulletDamage / dps(clean, game).bulletDamage;
    expect(ratio).toBeCloseTo(((1 + 0.6 * 1.437 + 0.5 * 0.972) * 1.21) / (1 + 0.6 * 1.437), 5);
  });

  it("CHC below the cap is used as is", () => {
    const b = vary((b) => {
      noAugments(b);
      perfectAim(b);
      b.other = [];
    });
    const r = dps(b, game);
    const expected = aggregate(b, game).weapon.damage * (1 + 0.0065 * r.avgStacks) * (1 + 0.297 * 0.737);
    expect(r.bulletDamage).toBeCloseTo(expected, 3);
  });

  it("halving accuracy roughly halves DPS", () => {
    const half = vary((b) => {
      noAugments(b);
      b.assumptions = { accuracy: 50, headshotRate: 0, healthShare: 0 };
    });
    const ratio = dps(half, game).dps / dps(clean, game).dps;
    expect(ratio).toBeGreaterThan(0.45);
    expect(ratio).toBeLessThanOrEqual(0.5);
  });

  it("Paradox enlarges the effective magazine: 87 / (1 − 2 × 3%)", () => {
    expect(dps(base, game).magazine).toBeCloseTo(87 / (1 - 0.06), 5);
  });

  it("Echo raises damage by its chance", () => {
    const echo = vary((b) => void (piece(b, "kneepads").augment = { id: "echo", level: 1, value: 5 }));
    expect(dps(echo, game).dps / dps(base, game).dps).toBeCloseTo(1.05, 5);
  });

  it("Paradox and Echo are not counted in a mode where augments are off", () => {
    const echo = (mode?: string) =>
      vary((b) => {
        piece(b, "kneepads").augment = { id: "echo", level: 1, value: 5 };
        b.assumptions.mode = mode;
      });
    const raid = dps(echo("raid"), game);
    const noAug = dps(
      vary((b) => noAugments(b)),
      game,
    );
    expect(raid.magazine).toBe(87);
    expect(raid.dps).toBeCloseTo(noAug.dps, 5);
  });

  it("augments are on when no mode is selected or the mode is unknown", () => {
    const withMode = (mode?: string) => dps(vary((b) => void (b.assumptions.mode = mode)), game).magazine;
    expect(withMode(undefined)).toBeCloseTo(87 / (1 - 0.06), 5);
    expect(withMode("open")).toBeCloseTo(87 / (1 - 0.06), 5);
    expect(withMode("yok-boyle-mod")).toBeCloseTo(87 / (1 - 0.06), 5);
  });

  it("magazine percent (2 Fenris, +32%) adds to the hidden 25%: 109 in game", () => {
    const b = vary((b) => {
      noAugments(b);
      piece(b, "backpack").brand = "fenris";
    });
    expect(dps(b, game).magazine).toBe(109); // floor((30 + 40) × 1.57); 115 if they multiplied
  });

  it("magazine is (base + mod) × percent, rounded down: ACR 30 + 15 mod, 25% → 56", () => {
    const b = vary((b) => {
      noAugments(b);
      b.weapon.mods = [{ stat: "magazineSize", value: 15 }];
    });
    expect(dps(b, game).magazine).toBe(56);
  });

  it("Quantum does not change DPS", () => {
    const noQuantum = vary((b) => void delete piece(b, "chest").augment);
    expect(dps(noQuantum, game).dps).toBe(dps(base, game).dps);
  });

  it("stack cap is 100 when the chest is not Striker", () => {
    const b = vary((b) => {
      delete piece(b, "chest").gearSet;
      piece(b, "gloves").gearSet = "striker";
    });
    expect(dps(b, game).maxStacks).toBe(100);
  });

  it("no Striker amplification below 4 pieces", () => {
    const b = vary((b) => void delete piece(b, "holster").gearSet);
    const r = dps(b, game);
    expect(r.maxStacks).toBe(0);
    expect(r.avgStacks).toBe(0);
  });

  it("with a Striker backpack the stack value comes from Risk Management", () => {
    const b = vary((b) => void (piece(b, "backpack").gearSet = "striker"));
    expect(dps(b, game).perStack).toBe(0.9);
  });
});
