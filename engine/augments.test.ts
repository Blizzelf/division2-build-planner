import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import augmentsCsv from "../data/div2hub/augments.csv?raw";
import gameJson from "../data/y8/game.json";
import { augmentTips, augmentValue } from "./augments";
import { readAugments } from "./catalog";
import { catalogGame } from "./div2hub";
import { dpsTotal } from "./dps";
import { Build, GameData } from "./schema";
import { survival } from "./survival";

const sample = Build.parse(buildJson);

describe("augment table", () => {
  it("reads the nine augments: level 1 value, step per level, ten levels", () => {
    const t = readAugments(augmentsCsv);
    expect(t.map((a) => a.id).sort()).toEqual(["amalgam", "anomaly", "atomize", "echo", "entropy", "paradox", "quantum", "synesthesia", "trapper"]);
    expect(t.find((a) => a.id === "paradox")).toMatchObject({ base: 1.5, step: 0.5, maxLevel: 10, text: expect.stringContaining("refilling your Magazine by 2") });
    expect(t.find((a) => a.id === "echo")).toMatchObject({ base: 1.2, step: 0.2, maxLevel: 10 });
    expect(catalogGame.augments).toEqual(t.map(({ id, base, step, maxLevel }) => ({ id, base, step, maxLevel })));
  });

  it("the level 1 values read in game match: Paradox 1.5, Quantum 1.6, Entropy 5", () => {
    for (const [id, v] of [["paradox", 1.5], ["quantum", 1.6], ["entropy", 5]] as const) expect(augmentValue({ id, level: 1 }, catalogGame)).toBeCloseTo(v, 9);
  });
});

describe("augment value", () => {
  it("comes from the level when none is typed; a value read in game wins", () => {
    expect(augmentValue({ id: "paradox", level: 10 }, catalogGame)).toBeCloseTo(6, 9);
    expect(augmentValue({ id: "echo", level: 4 }, catalogGame)).toBeCloseTo(1.8, 9);
    expect(augmentValue({ id: "paradox", level: 10, value: 2 }, catalogGame)).toBe(2);
  });

  it("has no float noise: Echo level 7 is 2.4, Quantum level 2 is 1.9", () => {
    expect(augmentValue({ id: "echo", level: 7 }, catalogGame)).toBe(2.4);
    expect(augmentValue({ id: "quantum", level: 2 }, catalogGame)).toBe(1.9);
  });

  it("stops at the top level and is 0 where the game data has no table", () => {
    expect(augmentValue({ id: "paradox", level: 15 }, catalogGame)).toBeCloseTo(6, 9);
    expect(augmentValue({ id: "paradox", level: 3 }, GameData.parse(gameJson))).toBe(0);
  });

  it("the engine uses it: a level without a typed value counts like the value", () => {
    const typed = structuredClone(sample);
    const bare = structuredClone(sample);
    bare.gear.forEach((g) => g.augment && delete g.augment.value);
    expect(dpsTotal(bare, catalogGame)).toBeCloseTo(dpsTotal(typed, catalogGame), 6);
    expect(survival(bare, catalogGame).health).toBeCloseTo(survival(typed, catalogGame).health, 6);
  });
});

describe("level up tips", () => {
  const tips = augmentTips(sample, catalogGame);

  it("one per counted augment worn below the top level: Paradox on mask and holster for DPS, Entropy on kneepads for toughness", () => {
    expect(tips.map((x) => [x.slot, x.id, x.level])).toEqual([
      ["mask", "paradox", 1],
      ["holster", "paradox", 1],
      ["kneepads", "entropy", 1],
    ]);
    const mask = tips[0];
    expect(mask.next.dps).toBeGreaterThan(0);
    expect(mask.top.dps).toBeGreaterThan(mask.next.dps);
    expect(mask.next.toughness).toBe(0);
    expect(tips[2].next.toughness).toBeGreaterThan(0);
    expect(tips[2].next.dps).toBe(0);
  });

  it("the gain is the engine's own: Paradox to level 2 on the mask", () => {
    const b = structuredClone(sample);
    b.gear.find((g) => g.slot === "mask")!.augment = { id: "paradox", level: 2, value: 2 };
    expect(tips[0].next.dps).toBeCloseTo((dpsTotal(b, catalogGame) / dpsTotal(sample, catalogGame) - 1) * 100, 6);
  });

  it("measures a level against the table's own value at the current level, not a typed value that disagrees", () => {
    const typed = structuredClone(sample);
    typed.gear.find((g) => g.slot === "mask")!.augment = { id: "paradox", level: 1, value: 0.2 };
    expect(augmentTips(typed, catalogGame)[0].next.dps).toBeCloseTo(tips[0].next.dps, 6);
  });

  it("none at the top level, none for an augment the engine does not count, none where augments are off", () => {
    const top = structuredClone(sample);
    top.gear.forEach((g) => g.augment && (g.augment = { ...g.augment, level: 10, value: undefined }));
    expect(augmentTips(top, catalogGame)).toEqual([]);
    expect(tips.some((x) => x.id === "quantum")).toBe(false);
    expect(augmentTips({ ...sample, assumptions: { ...sample.assumptions, mode: "raid" } }, catalogGame)).toEqual([]);
  });
});
