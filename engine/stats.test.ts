import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import { catalogGame as game } from "./div2hub";
import { Build } from "./schema";
import { activeSets, aggregate, delta } from "./stats";
import { survival } from "./survival";

// The sample build's specialization is read from the catalog tree; the golden test must hold together with the catalog
const build = Build.parse(buildJson);

describe("golden: PLAN.md 1.2 in-game stat screen", () => {
  const r = aggregate(build, game);

  it("percent stats match the stat screen", () => {
    expect(r.totals.criticalHitChance).toBeCloseTo(64.7, 5);
    expect(r.totals.criticalHitDamage).toBeCloseTo(152.7, 5);
    expect(r.totals.headshotDamage).toBeCloseTo(83.2, 5);
    expect(r.totals.healthDamage).toBeCloseTo(21.0, 5);
  });

  it("SHD Watch carries the 16 stats read in game plus the health bonus", () => {
    const watch = build.other.find((o) => o.source.startsWith("SHD Watch"))!;
    expect(watch.verified).toBe(true);
    expect(watch.stats).toHaveLength(17);
    expect(watch.stats.find((s) => s.stat === "reloadSpeed")?.value).toBe(10);
    expect(r.totals.ammoCapacity).toBe(20);
    expect(r.totals.health).toBe(34830);
  });

  it("weapon damage 129,118 (base damage from div2hub, difference in the calibration bucket, ±0.01%)", () => {
    expect(Math.abs(r.weapon.damage - 129118)).toBeLessThan(13);
  });

  it("RPM 977 (850 base + Striker 3-piece 15%)", () => {
    expect(r.weapon.rpm).toBe(977);
  });

  it("reload 1.4 s = 2.24 / (1 + 60%); bonus is Weapon Handling 25 + Reload Speed 35 (25 of it does not show in Breakdown)", () => {
    expect((r.totals.weaponHandling ?? 0) + (r.totals.reloadSpeed ?? 0)).toBeCloseTo(60, 5);
    expect(r.weapon.reloadSec).toBeCloseTo(1.4, 5);
  });

  // Armor 1.1M / Health 395.0k on the screen; the formulas are in PLAN.md 3.2 (Health matches to four digits)
  it("armor 1,084,369 shows as 1.1M and health 394,953 as 395.0k", () => {
    const r = survival(build, game);
    expect(r.armor).toBeCloseTo(1084369, -1);
    expect((r.armor / 1e6).toFixed(1)).toBe("1.1");
    expect(r.health).toBeCloseTo(394953, -1);
    expect((r.health / 1e3).toFixed(1)).toBe("395.0");
  });

  // Stats tab, Defense and Skill Slot 1 (game video, PLAN.md 3.3): the screen shows whole numbers
  it("the Stats tab's exact numbers: Armor 1,084,370, Max Health 394,954, Striker Shield tier 2 with 2,203,227 health", () => {
    // Memento's Protection from Elites mod was fitted after that screen was read (PLAN.md 1.1)
    const then = build.gear.map((g) => (g.slot === "backpack" ? { ...g, mod: undefined } : g));
    const r = survival({ ...build, gear: then, skills: [{ name: "Striker Shield" }, { name: "Reviver Hive" }] }, game);
    expect(Math.abs(r.armor - 1084370)).toBeLessThanOrEqual(1);
    expect(Math.abs(r.health - 394954)).toBeLessThanOrEqual(1);
    expect(r.pfe).toBe(24);
    expect(survival(build, game).pfe).toBe(36);
    expect(r.lockedSkills).toEqual([]); // the sample build's Firewall has the Striker node
    expect(r.shield).toMatchObject({ name: "Striker Shield", tier: 2, fromGame: false });
    expect(Math.round(r.shield!.health)).toBe(2203227);
  });

  it("without Entropy the health is the old screen's 335.3k", () => {
    const b = structuredClone(build);
    b.gear.forEach((g) => g.augment?.id === "entropy" && delete g.augment);
    expect((survival(b, game).health / 1e3).toFixed(1)).toBe("335.3");
  });

  it("warns about the wasted amount when CHC exceeds the cap", () => {
    expect(r.warnings).toHaveLength(1);
    expect(r.warnings[0]).toMatchObject({ stat: "criticalHitChance", cap: 60 });
    expect(r.warnings[0].wasted).toBeCloseTo(4.7, 5);
  });
});

describe("stat aggregation (without the calibration bucket, computed by hand)", () => {
  const r = aggregate({ ...build, other: [] }, game);

  it("gear + weapon mods + set/brand bonuses", () => {
    expect(r.totals.criticalHitChance).toBeCloseTo(8.7 + 6.0 + 15, 5);
    // base + mask + holster + Conductor Rail + the kneepads' Payout
    expect(r.totals.criticalHitDamage).toBeCloseTo(25 + 16.9 + 16.8 + 15 + 9.0, 5);
    // gloves + the weapon's base 55 (Payout took the kneepads' 14.0)
    expect(r.totals.headshotDamage).toBeCloseTo(8.2 + 55, 5);
    // 6 cores (113.2) + weapon expertise 10
    expect(r.totals.weaponDamage).toBeCloseTo(123.2, 5);
    // Fenris 1-piece (wiki) + the weapon's AR core (div2hub) + Firewall E.M.I 3
    expect(r.totals.assaultRifleDamage).toBe(12 + 15 + 15);
    expect(r.totals.weaponHandling).toBe(25); // Striker 2-piece 15 + grip 10
    expect(r.totals.rateOfFire).toBe(15); // Striker 3-piece
    expect(r.totals.protectionFromElites).toBe(36); // a gear mod of 12 on the mask, the chest and Memento
    expect(r.totals.armor).toBe(170000);
  });

  it("gives no warning below the cap", () => {
    expect(r.warnings).toEqual([]);
  });

  it("a set bonus is not applied below its piece threshold", () => {
    const twoStriker = build.gear.filter((g) => !["holster", "kneepads"].includes(g.slot));
    const r2 = aggregate({ ...build, gear: twoStriker, other: [] }, game);
    expect(r2.totals.weaponHandling).toBe(25);
    expect(r2.totals.rateOfFire).toBeUndefined();
    expect(r2.weapon.rpm).toBe(850);
  });
});

describe("active sets and brands", () => {
  it("reference build: 4 Striker, 1 Fenris; a set with no pieces is not listed", () => {
    expect(activeSets(build, game).map((s) => [s.def.id, s.pieces])).toEqual([
      ["striker", 4],
      ["fenris", 1],
    ]);
  });
});

describe("brand data", () => {
  it("set and brand ids are unique (a duplicate id would count the bonus twice)", () => {
    const ids = [...game.gearSets, ...game.brands].map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("the 37 brands from the wiki table are loaded", () => {
    expect(game.brands).toHaveLength(37);
  });

  it("2 Fenris: the 1- and 2-piece bonuses apply, the 3-piece does not", () => {
    const b = structuredClone(build);
    b.gear.find((g) => g.slot === "backpack")!.brand = "fenris";
    const r = aggregate({ ...b, other: [] }, game);
    expect(r.totals.assaultRifleDamage).toBe(12 + 15 + 15); // + the weapon's AR core + E.M.I
    expect(r.totals.magazineSizePercent).toBe(32);
    expect(r.totals.stability).toBeUndefined();
  });

  it("Providence 3-piece: HSD 13, CHC 8, CHD 13", () => {
    const b = structuredClone(build);
    for (const slot of ["gloves", "backpack", "kneepads"]) {
      const g = b.gear.find((x) => x.slot === slot)!;
      delete g.gearSet;
      g.brand = "providence";
    }
    const before = aggregate({ ...build, other: [] }, game).totals;
    const after = aggregate({ ...b, other: [] }, game).totals;
    expect(after.headshotDamage! - before.headshotDamage!).toBeCloseTo(13, 5);
    expect(after.criticalHitChance! - before.criticalHitChance!).toBeCloseTo(8, 5);
    expect(after.criticalHitDamage! - before.criticalHitDamage!).toBeCloseTo(13, 5);
  });
});

describe("what-if: chest CHC 8.7 → CHD (PLAN.md 1.3 item 5)", () => {
  const changed = structuredClone(build);
  changed.gear[1].attributes[0].stat = "criticalHitDamage";
  const before = aggregate(build, game);
  const after = aggregate(changed, game);
  const d = delta(before, after);
  const row = (stat: string) => d.stats.find((s) => s.stat === stat)!;

  it("CHC drops to 56.0, CHD rises to 161.4", () => {
    expect(row("criticalHitChance").after).toBeCloseTo(56.0, 5);
    expect(row("criticalHitChance").delta).toBeCloseTo(-8.7, 5);
    expect(row("criticalHitDamage").after).toBeCloseTo(161.4, 5);
    expect(row("criticalHitDamage").delta).toBeCloseTo(8.7, 5);
  });

  it("an unchanged stat has zero delta", () => {
    expect(row("headshotDamage").delta).toBe(0);
    expect(d.weapon.damage).toBe(0);
  });
});

describe("schema", () => {
  it("rejects an unknown stat key", () => {
    const bad = structuredClone(buildJson);
    bad.gear[0].attributes[0].stat = "critChance";
    expect(Build.safeParse(bad).success).toBe(false);
  });

  it("rejects two pieces in the same slot", () => {
    const bad = structuredClone(buildJson);
    bad.gear[1].slot = "mask";
    expect(Build.safeParse(bad).success).toBe(false);
  });
});
