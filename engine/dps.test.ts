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

  it("hızlı ve isabetli ateşte sınıra dayanır", () => {
    expect(simulateStacks({ rps: 10, magazine: 1000, reloadSec: 0, accuracy: 1, maxStacks: 100, decay })).toBeCloseTo(100, 5);
  });

  it("ıskalayınca stack birikmez", () => {
    expect(simulateStacks({ rps: 10, magazine: 50, reloadSec: 2, accuracy: 0, maxStacks: 100, decay })).toBe(0);
  });

  it("decay ateş hızına eşitse stack 1'de kalır", () => {
    expect(simulateStacks({ rps: 1, magazine: 10, reloadSec: 0, accuracy: 1, maxStacks: 100, decay })).toBeCloseTo(1, 5);
  });

  it("reload sırasında düşen stack ortalamayı sınırın altına çeker", () => {
    // elle: reload 2 sn × 3/sn = 6 kayıp; şarjör içi kayıtlar 194.7 … 200, ortalama 197.72
    expect(simulateStacks({ rps: 10, magazine: 10, reloadSec: 2, accuracy: 1, maxStacks: 200, decay })).toBeCloseTo(197.72, 2);
  });
});

describe("dps", () => {
  const clean = vary((b) => (noAugments(b), perfectAim(b)));

  it("mermi hasarı × isabetli mermi / döngü süresi", () => {
    const s = aggregate(clean, game);
    const r = dps(clean, game);
    expect(r.magazine).toBe(87);
    expect(r.maxStacks).toBe(200);
    expect(r.perStack).toBe(0.65);
    const bullet = s.weapon.damage * (1 + 0.0065 * r.avgStacks) * (1 + 0.6 * 1.437);
    expect(r.bulletDamage).toBeCloseTo(bullet, 3);
    expect(r.dps).toBeCloseTo((bullet * 87) / (87 / (977 / 60) + 1.4), 3);
  });

  it("kafa vuruşu oranı ve can hasarı payı çarpana girer", () => {
    const b = vary((b) => {
      noAugments(b);
      b.assumptions = { accuracy: 100, headshotRate: 50, healthShare: 100 };
    });
    const ratio = dps(b, game).bulletDamage / dps(clean, game).bulletDamage;
    expect(ratio).toBeCloseTo(((1 + 0.6 * 1.437 + 0.5 * 0.972) * 1.21) / (1 + 0.6 * 1.437), 5);
  });

  it("sınırın altındaki CHC olduğu gibi kullanılır", () => {
    const b = vary((b) => {
      noAugments(b);
      perfectAim(b);
      b.other = [];
    });
    const r = dps(b, game);
    const expected = aggregate(b, game).weapon.damage * (1 + 0.0065 * r.avgStacks) * (1 + 0.297 * 0.737);
    expect(r.bulletDamage).toBeCloseTo(expected, 3);
  });

  it("isabet yarıya inince DPS yaklaşık yarıya iner", () => {
    const half = vary((b) => {
      noAugments(b);
      b.assumptions = { accuracy: 50, headshotRate: 0, healthShare: 0 };
    });
    const ratio = dps(half, game).dps / dps(clean, game).dps;
    expect(ratio).toBeGreaterThan(0.45);
    expect(ratio).toBeLessThanOrEqual(0.5);
  });

  it("Paradox efektif şarjörü büyütür: 87 / (1 − 2 × %3)", () => {
    expect(dps(base, game).magazine).toBeCloseTo(87 / (1 - 0.06), 5);
  });

  it("Echo hasarı şansı kadar artırır", () => {
    const echo = vary((b) => void (piece(b, "kneepads").augment = { id: "echo", level: 1, value: 5 }));
    expect(dps(echo, game).dps / dps(base, game).dps).toBeCloseTo(1.05, 5);
  });

  it("augment'lerin kapalı olduğu modda Paradox ve Echo sayılmaz", () => {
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

  it("mod seçilmemişse ya da bilinmiyorsa augment'ler açık", () => {
    const withMode = (mode?: string) => dps(vary((b) => void (b.assumptions.mode = mode)), game).magazine;
    expect(withMode(undefined)).toBeCloseTo(87 / (1 - 0.06), 5);
    expect(withMode("open")).toBeCloseTo(87 / (1 - 0.06), 5);
    expect(withMode("yok-boyle-mod")).toBeCloseTo(87 / (1 - 0.06), 5);
  });

  it("şarjör yüzdesi (2 Fenris, +%30) gizli %25'e eklenir, oyundaki gibi aşağı yuvarlanır", () => {
    const b = vary((b) => {
      noAugments(b);
      piece(b, "backpack").brand = "fenris";
    });
    expect(dps(b, game).magazine).toBe(108); // aşağı((30 + 40) × 1,55)
  });

  it("şarjör (baz + mod) × yüzde, aşağı yuvarlanır: ACR 30 + 15 mod, %25 → 56", () => {
    const b = vary((b) => {
      noAugments(b);
      b.weapon.mods = [{ stat: "magazineSize", value: 15 }];
    });
    expect(dps(b, game).magazine).toBe(56);
  });

  it("Quantum DPS'i değiştirmez", () => {
    const noQuantum = vary((b) => void delete piece(b, "chest").augment);
    expect(dps(noQuantum, game).dps).toBe(dps(base, game).dps);
  });

  it("göğüs Striker değilse stack sınırı 100", () => {
    const b = vary((b) => {
      delete piece(b, "chest").gearSet;
      piece(b, "gloves").gearSet = "striker";
    });
    expect(dps(b, game).maxStacks).toBe(100);
  });

  it("4 parçanın altında Striker amplifikasyonu yok", () => {
    const b = vary((b) => void delete piece(b, "holster").gearSet);
    const r = dps(b, game);
    expect(r.maxStacks).toBe(0);
    expect(r.avgStacks).toBe(0);
  });

  it("çanta Striker ise stack değeri Risk Management'tan gelir", () => {
    const b = vary((b) => void (piece(b, "backpack").gearSet = "striker"));
    expect(dps(b, game).perStack).toBe(0.9);
  });
});
