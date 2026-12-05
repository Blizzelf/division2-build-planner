import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import { catalogGame as game } from "./div2hub";
import { Build } from "./schema";
import { activeSets, aggregate, capOf, delta } from "./stats";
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
    // 30 per SHD level, level 1173
    expect(r.totals.health).toBe(35190);
  });

  it("weapon damage 129,118 (base damage from div2hub, no calibration needed, ±0.01%)", () => {
    expect(Math.abs(r.weapon.damage - 129118)).toBeLessThan(13);
  });

  it("RPM 977 (850 base + Striker 3-piece 15%)", () => {
    expect(r.weapon.rpm).toBe(977);
  });

  it("reload 1.4 s = 2.24 / (1 + 60%); bonus is Weapon Handling 25 + Reload Speed 35 (25 of it does not show in Breakdown)", () => {
    expect((r.totals.weaponHandling ?? 0) + (r.totals.reloadSpeed ?? 0)).toBeCloseTo(60, 5);
    expect(r.weapon.reloadSec).toBeCloseTo(1.4, 5);
  });

  // The Stats tab was read at SHD 1161 (3 December 2026); the sample build has moved to today's 1173, 30 health a level
  const at1161: Build = { ...build, other: build.other.map((o) => ({ ...o, stats: o.stats.map((s) => (s.stat === "health" ? { ...s, value: 34830 } : s)) })) };

  it("today's panel (SHD 1173): Armor 1.1M, Health 395.4k", () => {
    const r = survival(build, game);
    expect((r.armor / 1e6).toFixed(1)).toBe("1.1");
    // twelve levels × 30 × 1.10 above the Stats tab's 394,954: 395,350, which the panel shows as 395.4k (the planner is 0.7 under it)
    expect(Math.abs(r.health - 395350)).toBeLessThanOrEqual(1);
  });

  // Armor 1.1M / Health 395.0k on the screen; the formulas are in PLAN.md 3.2 (Health matches to four digits)
  it("at SHD 1161: armor 1,084,369 shows as 1.1M and health 394,953 as 395.0k", () => {
    const r = survival(at1161, game);
    expect(r.armor).toBeCloseTo(1084369, -1);
    expect((r.armor / 1e6).toFixed(1)).toBe("1.1");
    expect(r.health).toBeCloseTo(394953, -1);
    expect((r.health / 1e3).toFixed(1)).toBe("395.0");
  });

  // Stats tab, Defense and Skill Slot 1 (game video, PLAN.md 3.3): the screen shows whole numbers
  it("the Stats tab's exact numbers: Armor 1,084,370, Max Health 394,954, Striker Shield tier 2 with 2,203,227 health", () => {
    // Memento's Protection from Elites mod was fitted after that screen was read (PLAN.md 1.1)
    const then = build.gear.map((g) => (g.slot === "backpack" ? { ...g, mod: undefined } : g));
    const r = survival({ ...at1161, gear: then, skills: [{ name: "Striker Shield" }, { name: "Reviver Hive" }] }, game);
    expect(Math.abs(r.armor - 1084370)).toBeLessThanOrEqual(1);
    expect(Math.abs(r.health - 394954)).toBeLessThanOrEqual(1);
    expect(r.pfe).toBe(24);
    expect(survival(build, game).pfe).toBe(36);
    expect(r.lockedSkills).toEqual([]); // the sample build's Firewall has the Striker node
    expect(r.shield).toMatchObject({ name: "Striker Shield", tier: 2, fromGame: false });
    expect(Math.round(r.shield!.health)).toBe(2203227);
  });

  it("without Entropy the health is the old screen's 335.3k", () => {
    const b = structuredClone(at1161);
    b.gear.forEach((g) => g.augment?.id === "entropy" && delete g.augment);
    expect((survival(b, game).health / 1e3).toFixed(1)).toBe("335.3");
  });

  it("no cap warning: Critical Hit Chance 64.7 is under the 85 the season event allows (the warning itself is tested with the event)", () => {
    expect(r.warnings).toEqual([]);
  });
});

describe("stat aggregation (without the watch and the season event, computed by hand)", () => {
  const r = aggregate({ ...build, other: [], assumptions: { ...build.assumptions, events: [] } }, game);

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
    const r = aggregate({ ...b, other: [], assumptions: { ...b.assumptions, events: [] } }, game);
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

describe("season event: Redline Overdrive as a switch", () => {
  const off: Build = { ...build, assumptions: { ...build.assumptions, events: [] } };
  const on = aggregate(build, game);

  it("the sample build has it on: no Calibration row, the event is a source of its own, the totals are the stat screen's", () => {
    expect(build.assumptions.events).toEqual(["redline-overdrive"]);
    expect(build.other.some((o) => o.calibrated)).toBe(false);
    const mine = on.contributions.filter((c) => c.source === "Redline Overdrive (season event)").map((c) => [c.stat, c.value] as const);
    expect(new Map(mine)).toEqual(new Map([["criticalHitDamage", 50], ["criticalHitChance", 25], ["magazineSizePercent", 25], ["reloadSpeed", 25]]));
    expect(on.totals.criticalHitChance).toBeCloseTo(64.7, 5);
    expect(on.totals.criticalHitDamage).toBeCloseTo(152.7, 5);
    expect(on.weapon.reloadSec).toBeCloseTo(1.4, 5);
  });

  it("off: Critical Hit Chance 39.7, Critical Hit Damage 102.7, no magazine percent, reload 2.24 / 1.35; nothing else moves", () => {
    const r = aggregate(off, game);
    expect(r.totals.criticalHitChance).toBeCloseTo(39.7, 5);
    expect(r.totals.criticalHitDamage).toBeCloseTo(102.7, 5);
    expect(r.totals.magazineSizePercent ?? 0).toBe(0);
    expect((r.totals.weaponHandling ?? 0) + (r.totals.reloadSpeed ?? 0)).toBeCloseTo(35, 5);
    expect(r.weapon.reloadSec).toBeCloseTo(2.24 / 1.35, 6);
    const moved = new Set(["criticalHitChance", "criticalHitDamage", "magazineSizePercent", "reloadSpeed"]);
    for (const [stat, value] of Object.entries(on.totals)) if (!moved.has(stat)) expect(r.totals[stat as keyof typeof r.totals], stat).toBe(value);
    expect(r.weapon.damage).toBe(on.weapon.damage);
    expect(r.weapon.rpm).toBe(on.weapon.rpm);
  });

  it("the cap in force: Critical Hit Chance 85 with the event and 60 without; Protection from Elites stays 80", () => {
    expect(capOf(on, "criticalHitChance")).toBe(85);
    expect(capOf(aggregate(off, game), "criticalHitChance")).toBe(60);
    for (const b of [build, off]) expect(capOf(aggregate(b, game), "protectionFromElites")).toBe(80);
    // 64.7 is under 85: nothing is wasted; pushed past it, the warning names the cap in force
    expect(on.warnings).toEqual([]);
    const more = (b: Build, value: number) => aggregate({ ...b, other: [...b.other, { source: "test", stats: [{ stat: "criticalHitChance" as const, value }] }] }, game).warnings;
    expect(more(build, 30)).toEqual([{ stat: "criticalHitChance", total: expect.closeTo(94.7, 5), cap: 85, wasted: expect.closeTo(9.7, 5) }]);
    expect(more(off, 30)).toEqual([{ stat: "criticalHitChance", total: expect.closeTo(69.7, 5), cap: 60, wasted: expect.closeTo(9.7, 5) }]);
  });

  it("an unknown event id, and game data without events, are the build without the event", () => {
    const { events, ...bare } = game;
    const cases: [Build, typeof game][] = [[{ ...build, assumptions: { ...build.assumptions, events: ["no-such-event"] } }, game], [build, bare]];
    for (const [b, g] of cases) {
      const r = aggregate(b, g);
      expect(r.totals.criticalHitChance).toBeCloseTo(39.7, 5);
      expect(capOf(r, "criticalHitChance")).toBe(60);
      expect(r.contributions.some((c) => c.source.includes("season event"))).toBe(false);
    }
  });

  it("every cap an event raises has a base cap in the game data (otherwise it would be dropped silently)", () => {
    for (const e of game.events ?? []) for (const c of e.caps) expect(game.caps.map((x) => x.stat), `${e.id} ${c.stat}`).toContain(c.stat);
  });

  it("the event's numbers are the card's: +50 CHD, +25 CHC, +25 CHC cap, +25% magazine, +25 Reload Speed", () => {
    const e = game.events!.find((x) => x.id === "redline-overdrive")!;
    expect(e.name).toBe("Redline Overdrive");
    expect(e.caps).toEqual([{ stat: "criticalHitChance", value: 25 }]);
    expect(e.stats).toHaveLength(4);
    expect(e.note).toMatch(/8 December 2026/);
  });
});

