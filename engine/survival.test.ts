import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import { catalogGame as game } from "./div2hub";
import { Build } from "./schema";
import { aggregate } from "./stats";
import { survival } from "./survival";

const build = Build.parse(buildJson);
const slotArmor = game.survival!.slotArmor;

describe("survival data", () => {
  it("has the level 40 base armor of each slot and the base health", () => {
    expect(slotArmor).toEqual({ mask: 80297, chest: 157961, backpack: 130844, holster: 111889, kneepads: 98726, gloves: 80297 });
    expect(game.survival!.baseHealth).toBe(270000);
    expect(game.caps).toContainEqual({ stat: "protectionFromElites", value: 80 });
  });
});

describe("armor and health", () => {
  it("a piece without expertise gives its base armor once", () => {
    const b = structuredClone(build);
    b.gear.forEach((g) => delete g.expertise);
    // (660,014 base + 170,000 core) × 1.10 watch
    expect(survival(b, game).armor).toBeCloseTo((660014 + 170000) * 1.1, 3);
  });

  it("two Entropy augments add up", () => {
    const one = structuredClone(build);
    const two = structuredClone(build);
    two.gear.find((g) => g.slot === "holster")!.augment = { id: "entropy", level: 1, value: 5 };
    const r1 = survival(one, game);
    const r2 = survival(two, game);
    expect(r2.health - r1.health).toBeCloseTo(0.05 * r1.armor * 1.1, 3);
  });

  it("a missing slot adds no armor and does not fail", () => {
    const b = structuredClone(build);
    b.gear = b.gear.filter((g) => g.slot !== "chest");
    expect(survival(b, game).armor).toBeLessThan(survival(build, game).armor);
  });
});

describe("survival score", () => {
  const r = survival(build, game);
  it("the sample build: PfE 24 and half the hits from elites", () => {
    expect(r.pfe).toBe(24);
    expect(r.eliteShare).toBe(50);
    expect(r.score).toBeCloseTo((r.armor + r.health) / (0.5 * 0.76 + 0.5), 3);
  });

  it("no hits from elites: the score is armor plus health; all from elites: PfE counts in full", () => {
    const share = (n: number) => {
      const b = structuredClone(build);
      b.assumptions.eliteShare = n;
      return survival(b, game).score;
    };
    expect(share(0)).toBeCloseTo(r.armor + r.health, 3);
    expect(share(100)).toBeCloseTo((r.armor + r.health) / 0.76, 3);
  });

  it("Protection from Elites stops at 80", () => {
    const b = structuredClone(build);
    b.other.push({ source: "test", stats: [{ stat: "protectionFromElites", value: 71 }] });
    expect(survival(b, game).pfe).toBe(80);
    // the player sees the wasted part like the CHC cap
    expect(aggregate(b, game).warnings).toContainEqual({ stat: "protectionFromElites", total: 95, cap: 80, wasted: 15 });
  });

  it("armor regen and armor on kill are shown but do not change the score", () => {
    const b = structuredClone(build);
    b.other.push({ source: "test", stats: [{ stat: "armorRegen", value: 5000 }, { stat: "armorOnKill", value: 18935 }] });
    const x = survival(b, game);
    expect([x.armorRegen, x.armorOnKill]).toEqual([5000, 18935]);
    expect(x.score).toBe(r.score);
  });
});

describe("survival and game modes", () => {
  it("Entropy gives no health where augments are off", () => {
    const raid = structuredClone(build);
    raid.assumptions.mode = "raid";
    const none = structuredClone(build);
    none.gear.forEach((g) => g.augment?.id === "entropy" && delete g.augment);
    expect(survival(raid, game).health).toBeCloseTo(survival(none, game).health, 6);
  });
});
