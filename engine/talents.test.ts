import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import gameJson from "../data/y8/game.json";
import { catalogGame } from "./div2hub";
import { Build, GameData } from "./schema";
import { activeTalents, countedTalents, specTalents, talentUptimes, toughnessOnly } from "./talents";

const game = GameData.parse(gameJson);
const base = Build.parse(buildJson);
const effects = (name: string) => game.talentEffects?.find((t) => t.talent === name);

describe("talent effect data", () => {
  it("has the talents with their source", () => {
    const sources = Object.fromEntries((game.talentEffects ?? []).map((t) => [t.talent, t.source]));
    expect(sources).toEqual({
      Obliterate: "library",
      "Perfect Obliterate": "div2hub",
      Measured: "library",
      "Kill Confirmed": "div2hub",
      "Weakest Link": "div2hub",
      "In Sync": "library",
      Heartstopper: "game",
      "Max BPM": "game",
      Cold: "div2hub",
      "Sharpshooter One in the Head": "game",
      "Gunner Barrage": "game",
      "Gunner Emplacement": "game",
      "Vicious Cycle": "div2hub",
      Intimidate: "library",
      "Septic Shock": "div2hub",
      "Bullet Hell": "div2hub",
      "Adrenaline Rush": "library",
      Protector: "library",
      Unbreakable: "library",
      "Perfect Intimidate": "div2hub",
      "Perfect Adrenaline Rush": "div2hub",
      "Perfect Protector": "div2hub",
      "Perfect Unbreakable": "div2hub",
    });
  });

  it("holds the game's numbers", () => {
    expect(effects("Obliterate")?.effects).toEqual([{ kind: "critStacks", perStack: 1, maxStacks: 20, seconds: 10 }]);
    expect(effects("Perfect Obliterate")?.effects).toEqual([{ kind: "critStacks", perStack: 1, maxStacks: 24, seconds: 10 }]);
    expect(effects("Measured")?.effects).toEqual([{ kind: "halves", top: { rateOfFire: 25, weaponDamage: -25 }, bottom: { rateOfFire: -18, totalWeaponDamage: 30 } }]);
    expect(effects("Heartstopper")?.effects).toEqual([{ kind: "hitStacks", perStack: 1.1, maxStacks: 50, decayPerSec: 1, uptime: 80, bonusArmor: 1.25 }]);
    // the chest and backpack talents of Heartbreaker change Heartstopper's stacks
    expect(effects("Max BPM")?.effects).toEqual([{ kind: "stackMod", talent: "Heartstopper", maxStacks: 100 }]);
    expect(effects("Cold")?.effects).toEqual([{ kind: "stackMod", talent: "Heartstopper", bonusArmor: 2.5 }]);
    expect(effects("Weakest Link")?.effects).toEqual([{ kind: "buff", bucket: "amplified", value: 30, uptime: 50 }]);
  });

  it("holds batch 2: full stacks times the stack value, uptime estimated", () => {
    // Vicious Cycle 30 x 1.5, Intimidate 9 x 4, Septic Shock 9 stacks: +20% damage taken
    expect(effects("Vicious Cycle")?.effects).toEqual([{ kind: "buff", bucket: "weaponDamage", value: 45, uptime: 50 }]);
    // Intimidate needs bonus armor from another talent
    expect(effects("Intimidate")?.effects).toEqual([{ kind: "buff", bucket: "weaponDamage", value: 36, uptime: 50, withBonusArmor: true }]);
    expect(effects("Perfect Intimidate")?.effects).toEqual([{ kind: "buff", bucket: "weaponDamage", value: 40, uptime: 50, withBonusArmor: true }]);
    expect(effects("Septic Shock")?.effects).toEqual([{ kind: "buff", bucket: "amplified", value: 20, uptime: 50 }]);
    // Adrenaline Rush 3 x 20; Protector only while a shield is out; Unbreakable one 95% refill per fight
    expect(effects("Adrenaline Rush")?.effects).toEqual([{ kind: "bonusArmor", value: 60, uptime: 50 }]);
    expect(effects("Protector")?.effects).toEqual([{ kind: "bonusArmor", value: 5, uptime: 50, withShield: true }]);
    // Unbreakable repairs armor: it is no bonus armor for Intimidate
    expect(effects("Unbreakable")?.effects).toEqual([{ kind: "bonusArmor", value: 95, uptime: 100, repair: true }]);
    expect(effects("Perfect Unbreakable")?.effects).toEqual([{ kind: "bonusArmor", value: 100, uptime: 100, repair: true }]);
    expect(effects("Perfect Adrenaline Rush")?.effects).toEqual([{ kind: "bonusArmor", value: 69, uptime: 50 }]);
    expect(effects("Perfect Protector")?.effects).toEqual([{ kind: "bonusArmor", value: 25, uptime: 50, withShield: true }]);
    // the catalog already gives Bullet King a 1000 magazine and no reload
    expect(effects("Bullet Hell")?.effects).toEqual([]);
  });

  it("marks every assumed uptime as estimated", () => {
    for (const t of game.talentEffects ?? [])
      if (t.effects.some((e) => "uptime" in e)) expect(t.note).toMatch(/estimated/);
  });
});

describe("activeTalents", () => {
  it("lists gear, weapon and 4-piece set talents once each", () => {
    const names = activeTalents(base, catalogGame);
    expect(names).toEqual(expect.arrayContaining(["Kill Confirmed", "Actum Est", "Striker's Gamble"]));
    expect(new Set(names).size).toBe(names.length);
  });

  it("counts a talent worn on two pieces once", () => {
    const b = structuredClone(base);
    b.gear.forEach((g) => (g.talent = "Obliterate"));
    expect(activeTalents(b, catalogGame).filter((n) => n === "Obliterate")).toHaveLength(1);
  });

  it("leaves out a set talent below four pieces", () => {
    const b = structuredClone(base);
    b.gear.filter((g) => g.gearSet === "striker").slice(1).forEach((g) => delete g.gearSet);
    expect(activeTalents(b, catalogGame)).not.toContain("Striker's Gamble");
  });

  it("reads an older build without talent uptimes", () => {
    expect(Build.parse(buildJson).assumptions.talentUptime).toBeUndefined();
    expect(Build.safeParse({ ...buildJson, assumptions: { ...buildJson.assumptions, talentUptime: { "Kill Confirmed": 120 } } }).success).toBe(false);
  });
});

describe("specTalents", () => {
  const withSpec = (id: string, tiers: Record<string, number>, type: Build["weapon"]["type"] = "AR") => ({ ...base, weapon: { ...base.weapon, type }, specialization: { id, tiers } });

  it("lists the taken nodes the engine calculates, keyed by tree and node, with the tier", () => {
    expect(specTalents(withSpec("gunner", { Barrage: 1, Emplacement: 1, Incessant: 3 }), catalogGame)).toEqual([
      { name: "Gunner Emplacement", tier: 1 },
      { name: "Gunner Barrage", tier: 1 },
    ]);
    expect(specTalents(withSpec("gunner", {}), catalogGame)).toEqual([]);
    expect(specTalents(base, catalogGame)).toEqual([]); // the sample build's Firewall has none
  });

  it("leaves out a node that does not apply to the weapon type", () => {
    expect(specTalents(withSpec("sharpshooter", { "One in the Head": 4 }, "Rifle"), catalogGame)).toEqual([{ name: "Sharpshooter One in the Head", tier: 4 }]);
    expect(specTalents(withSpec("sharpshooter", { "One in the Head": 4 }, "AR"), catalogGame)).toEqual([]);
  });

  it("they are active talents, and the conditional ones ask for an uptime", () => {
    const b = withSpec("gunner", { Barrage: 1 });
    expect(activeTalents(b, catalogGame)).toContain("Gunner Barrage");
    expect(talentUptimes(b, catalogGame)).toContainEqual({ talent: "Gunner Barrage", uptime: 30, note: expect.stringContaining("estimated") });
    // always on with the right weapon: no uptime to ask
    expect(talentUptimes(withSpec("sharpshooter", { "One in the Head": 5 }, "Rifle"), catalogGame).map((x) => x.talent)).not.toContain("Sharpshooter One in the Head");
  });

  it("they are not gear talents: a piece or weapon card never shows a node's name as counted", () => {
    const counted = countedTalents(catalogGame);
    for (const n of ["Sharpshooter One in the Head", "Gunner Barrage", "Gunner Emplacement"]) expect(counted.has(n), n).toBe(false);
  });
});

describe("countedTalents", () => {
  it("has the modeled talents and the Striker talents, not the others", () => {
    const counted = countedTalents(catalogGame);
    for (const n of ["Obliterate", "Kill Confirmed", "Striker's Gamble", "Press the Advantage", "Risk Management"]) expect(counted.has(n)).toBe(true);
    for (const n of ["Vicious Cycle", "Intimidate", "Septic Shock", "Bullet Hell", "Adrenaline Rush", "Protector", "Unbreakable"]) expect(counted.has(n), n).toBe(true);
    expect(counted.has("Actum Est")).toBe(false);
  });

  it("tells toughness talents apart from damage talents", () => {
    expect(toughnessOnly("Adrenaline Rush", catalogGame)).toBe(true);
    expect(toughnessOnly("Unbreakable", catalogGame)).toBe(true);
    expect(toughnessOnly("Intimidate", catalogGame)).toBe(false);
    expect(toughnessOnly("Actum Est", catalogGame)).toBe(false);
    // Cold changes bonus armor only; Max BPM raises the stack limit, which is damage too
    expect(toughnessOnly("Cold", catalogGame)).toBe(true);
    expect(toughnessOnly("Max BPM", catalogGame)).toBe(false);
    expect(toughnessOnly("Heartstopper", catalogGame)).toBe(false);
    for (const name of ["Heartstopper", "Max BPM", "Cold"]) expect(countedTalents(catalogGame).has(name), name).toBe(true);
  });
});

describe("talentUptimes", () => {
  it("lists the build's conditional talents with the uptime in use", () => {
    expect(talentUptimes(base, catalogGame)).toEqual([{ talent: "Kill Confirmed", uptime: 50, note: expect.stringContaining("estimated") }]);
    const b = structuredClone(base);
    b.assumptions.talentUptime = { "Kill Confirmed": 20 };
    expect(talentUptimes(b, catalogGame)[0].uptime).toBe(20);
  });

  it("leaves out talents that need no uptime", () => {
    const b = structuredClone(base);
    b.weapon.talent = "Obliterate";
    expect(talentUptimes(b, catalogGame).map((x) => x.talent)).toEqual(["Kill Confirmed"]);
  });
});
