import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import gameJson from "../data/y8/game.json";
import { catalogGear } from "./div2hub";
import { dps } from "./dps";
import { recalEligible, recalSuggestions } from "./recal";
import { Build, GameData } from "./schema";

const game = GameData.parse(gameJson);
const base = Build.parse(buildJson);
const vary = (fn: (b: Build) => void) => {
  const b = structuredClone(base);
  fn(b);
  return b;
};
const piece = (b: Build, slot: string) => b.gear.find((g) => g.slot === slot)!;
// The catalog's gear attribute max values (attributes.csv, range_max)
const candidates = [
  { stat: "criticalHitChance" as const, value: 6 },
  { stat: "criticalHitDamage" as const, value: 12 },
  { stat: "headshotDamage" as const, value: 10 },
  { stat: "weaponHandling" as const, value: 8 },
];

// Critical Hit Chance pushed over the cap in force (64.7 + 30 against 85): the gloves' 6 is wasted, so trading it away is a gain
const over = vary((b) => void b.other.push({ source: "test", stats: [{ stat: "criticalHitChance", value: 30 }] }));

describe("recalibration suggestion", () => {
  it("the sample build: the gloves' CHC 6 is under the cap with the season event (85) and without it (39.7 of 60), so nothing beats it: no tip", () => {
    expect(recalSuggestions(base, game, candidates, 99)).toEqual([]);
    expect(recalSuggestions({ ...base, assumptions: { ...base.assumptions, events: [] } }, game, candidates, 99)).toEqual([]);
  });

  it("over the cap: gloves are the only candidate, best is CHC 6 → CHD 12, about +4.1%", () => {
    const r = recalSuggestions(over, game, candidates);
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((s) => s.slot === "gloves")).toBe(true);
    expect(r[0]).toMatchObject({ slot: "gloves", from: { stat: "criticalHitChance", value: 6 }, to: { stat: "criticalHitDamage", value: 12 } });
    expect(r[0].gain).toBeCloseTo(4.14, 1);
    expect(r[0].dps).toBeCloseTo(dps(over, game).dps * (1 + r[0].gain / 100), 0);
  });

  it("sorted, only those with a gain, at most limit", () => {
    const r = recalSuggestions(over, game, candidates, 2);
    expect(r.length).toBeGreaterThan(0);
    expect(r.length).toBeLessThanOrEqual(2);
    expect(r.every((s) => s.gain > 0)).toBe(true);
    expect(r.map((s) => s.gain)).toEqual([...r.map((s) => s.gain)].sort((a, b) => b - a));
  });

  it("a gain small enough to show as +0.0% on screen is not suggested", () => {
    const r = recalSuggestions(over, game, candidates, 99);
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((s) => s.gain >= 0.05)).toBe(true);
  });

  it("a stat already on the piece is not suggested (the gloves have HSD)", () => {
    expect(recalSuggestions(over, game, candidates, 99).some((s) => s.to.stat === "headshotDamage")).toBe(false);
  });

  it("without a recalibration mark the attributes are tried one by one: gloves HSD 8.2 → CHD 12 takes the lead", () => {
    const b = vary((b) => piece(b, "gloves").attributes.forEach((a) => delete a.recalibrated));
    const r = recalSuggestions(b, game, candidates, 99);
    expect(r[0]).toMatchObject({ from: { stat: "headshotDamage" }, to: { stat: "criticalHitDamage", value: 12 } });
    expect(r[0].gain).toBeCloseTo(2.84, 1);
  });

  it("a fixed attribute is not tried", () => {
    const b = structuredClone(over);
    {
      const g = piece(b, "gloves");
      g.attributes.forEach((a) => delete a.recalibrated);
      g.attributes.find((a) => a.stat === "headshotDamage")!.fixed = true;
    }
    const r = recalSuggestions(b, game, candidates, 99);
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((s) => s.from.stat === "criticalHitChance")).toBe(true);
  });

  it("an old record without the fixed flag: a stat the catalog piece fixes is still not offered", () => {
    // A named catalog piece whose fixed attribute is not one of the candidates
    const named = catalogGear.find((g) => g.rarity === "named" && g.attributes.length === 1 && !candidates.some((c) => c.stat === g.attributes[0].stat))!;
    const fixedStat = named.attributes[0].stat;
    // As saved before Roll.fixed existed: same name and stats, no flag
    const old = { ...structuredClone(named), attributes: [{ stat: fixedStat, value: named.attributes[0].value }, { stat: "headshotDamage" as const, value: 5 }] };
    const b = vary((b) => void (b.gear[b.gear.findIndex((g) => g.slot === old.slot)] = old));
    const without = recalSuggestions(b, game, candidates, 99).filter((s) => s.slot === old.slot);
    expect(without.some((s) => s.from.stat === fixedStat)).toBe(true); // the gap this test pins
    const withCatalog = recalSuggestions(b, game, candidates, 99, catalogGear).filter((s) => s.slot === old.slot);
    expect(withCatalog.length).toBeGreaterThan(0);
    expect(withCatalog.every((s) => s.from.stat === "headshotDamage")).toBe(true);
  });

  it("no suggestion for prototype and exotic pieces", () => {
    const b = vary((b) => void (piece(b, "gloves").rarity = "prototype"));
    expect(recalSuggestions(b, game, candidates)).toEqual([]);
    expect(recalSuggestions({ ...base, gear: [] }, game, candidates)).toEqual([]);
    expect(base.gear.filter(recalEligible).map((g) => g.slot)).toEqual(["gloves"]);
  });

  it("the input build is not mutated", () => {
    const before = JSON.stringify(base);
    recalSuggestions(base, game, candidates);
    expect(JSON.stringify(base)).toBe(before);
  });
});
