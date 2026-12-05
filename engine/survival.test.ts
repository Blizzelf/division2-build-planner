import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import { catalogGame as game } from "./div2hub";
import { Build } from "./schema";
import { dps, simulateStacks } from "./dps";
import { aggregate } from "./stats";
import { survival } from "./survival";

const build = Build.parse(buildJson);
const slotArmor = game.survival!.slotArmor;
// The sample build wears one Quantum Lv1 (1.6%) on the chest: at the default 4 hits a second 11.35% of the hits are resisted
const U = (2 * 4 * 0.016) / (1 + 2 * 4 * 0.016);
const Q = 1 - 0.7 * U;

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
  it("the sample build: PfE 36 (three gear mods of 12) and half the hits from elites", () => {
    expect(r.pfe).toBe(36);
    expect(r.eliteShare).toBe(50);
    expect(r.score).toBeCloseTo((r.armor + r.health) / ((0.5 * 0.64 + 0.5) * Q), 3);
  });

  it("no hits from elites: the score is armor plus health; all from elites: PfE counts in full", () => {
    const share = (n: number) => {
      const b = structuredClone(build);
      b.assumptions.eliteShare = n;
      return survival(b, game).score;
    };
    expect(share(0)).toBeCloseTo((r.armor + r.health) / Q, 3);
    expect(share(100)).toBeCloseTo((r.armor + r.health) / (0.64 * Q), 3);
  });

  it("Protection from Elites stops at 80", () => {
    const b = structuredClone(build);
    b.other.push({ source: "test", stats: [{ stat: "protectionFromElites", value: 71 }] });
    expect(survival(b, game).pfe).toBe(80);
    // the player sees the wasted part like the CHC cap
    expect(aggregate(b, game).warnings).toContainEqual({ stat: "protectionFromElites", total: 107, cap: 80, wasted: 27 });
  });

  it("armor regen and armor on kill are shown but do not change the score", () => {
    const b = structuredClone(build);
    b.other.push({ source: "test", stats: [{ stat: "armorRegen", value: 5000 }, { stat: "armorOnKill", value: 18935 }] });
    const x = survival(b, game);
    expect([x.armorRegen, x.armorOnKill]).toEqual([5000, 18935]);
    expect(x.score).toBe(r.score);
  });
});

describe("bonus armor talents", () => {
  const withTalent = (name: string, fn: (b: Build) => void = () => {}) => {
    const b = structuredClone(build);
    b.gear.find((g) => g.slot === "backpack")!.talent = name;
    fn(b);
    return survival(b, game);
  };
  const plain = survival(build, game);

  it("Adrenaline Rush: 60% of Total Armor as bonus armor, by its uptime", () => {
    const r = withTalent("Adrenaline Rush");
    expect(r.bonusArmor).toBeCloseTo(plain.armor * 0.6 * 0.5, 3);
    expect(r.score).toBeCloseTo((r.armor + r.bonusArmor + r.health) / ((0.5 * 0.64 + 0.5) * Q), 3);
    expect(withTalent("Adrenaline Rush", (b) => void (b.assumptions.talentUptime = { "Adrenaline Rush": 100 })).bonusArmor).toBeCloseTo(plain.armor * 0.6, 3);
  });

  it("Glass Cannon: +50% damage taken divides the score and the shield by 1.5", () => {
    const glass = (fn: (b: Build) => void = () => {}) =>
      withTalent("Unbreakable", (b) => {
        b.gear.find((g) => g.slot === "chest")!.talent = "Glass Cannon";
        fn(b);
      });
    const without = withTalent("Unbreakable");
    expect(glass().damageTaken).toBe(50);
    expect(without.damageTaken).toBe(0);
    expect(glass().score).toBeCloseTo(without.score / 1.5, 3);
    const shield = (b: Build) => void ((b.skills = [{ name: "Crusader Shield", shieldHealth: 900000 }]), (b.assumptions.shieldCover = 100));
    const s = glass(shield);
    expect(s.scoreWithShield).toBeCloseTo(s.score + 900000 / 1.5, 3);
  });

  it("Unbreakable: one 95% refill counts in full", () => {
    expect(withTalent("Unbreakable").bonusArmor).toBeCloseTo(plain.armor * 0.95, 3);
  });

  it("Protector counts only with a shield out", () => {
    expect(withTalent("Protector").bonusArmor).toBe(0);
    expect(withTalent("Protector", (b) => void (b.skills = [{ name: "Crusader Shield" }])).bonusArmor).toBeCloseTo(plain.armor * 0.05 * 0.5, 3);
  });

  it("Protector gives nothing with a shield that is locked (a Striker Shield without its Firewall node)", () => {
    expect(withTalent("Protector", (b) => void ((b.skills = [{ name: "Striker Shield" }]), (b.specialization = { id: "firewall", tiers: {} }))).bonusArmor).toBe(0);
  });

  it("the sample build has none: its score stays", () => {
    expect(plain.bonusArmor).toBe(0);
    expect(plain.score).toBeCloseTo((plain.armor + plain.health) / ((0.5 * 0.64 + 0.5) * Q), 3);
  });
});

describe("Heartbreaker: Heartstopper's stacks are bonus armor too; Max BPM and Cold change them", () => {
  // talents named on pieces, so the test does not lean on the set's catalog entry
  const heart = (onPieces: Record<string, string> = {}, fn: (b: Build) => void = () => {}) => {
    const b = structuredClone(build);
    b.weapon.talent = "Heartstopper";
    for (const [slot, name] of Object.entries(onPieces)) b.gear.find((g) => g.slot === slot)!.talent = name;
    fn(b);
    return b;
  };
  const stacks = (b: Build, max: number) => {
    const s = aggregate(b, game);
    return simulateStacks({ rps: s.weapon.rpm / 60, magazine: dps(b, game).magazine, reloadSec: s.weapon.reloadSec, accuracy: b.assumptions.accuracy / 100, maxStacks: max, decay: [{ upTo: max, perSec: 1 }] });
  };
  const plain = survival(build, game);

  it("4 pieces: bonus armor = Total Armor × 1.25% × average stacks × the 80% pulse share; it is a bonus armor source", () => {
    const b = heart();
    const r = survival(b, game);
    expect(stacks(b, 50)).toBeGreaterThan(40);
    expect(r.bonusArmor).toBeCloseTo(plain.armor * 0.0125 * stacks(b, 50) * 0.8, 3);
    expect(r.bonusSources).toEqual(["Heartstopper"]);
    expect(r.score).toBeCloseTo((r.armor + r.bonusArmor + r.health) / ((0.5 * 0.64 + 0.5) * Q), 3);
    expect([r.armor, r.health]).toEqual([plain.armor, plain.health]);
  });

  it("Cold makes it 2.5% a stack; Max BPM lets the average pass 50; both together", () => {
    const of = (b: Build) => survival(b, game).bonusArmor;
    const [cold, bpm, both] = [heart({ mask: "Cold" }), heart({ chest: "Max BPM" }), heart({ chest: "Max BPM", mask: "Cold" })];
    expect(of(cold)).toBeCloseTo(plain.armor * 0.025 * stacks(cold, 50) * 0.8, 3);
    expect(stacks(bpm, 100)).toBeGreaterThan(50);
    expect(of(bpm)).toBeCloseTo(plain.armor * 0.0125 * stacks(bpm, 100) * 0.8, 3);
    expect(of(both)).toBeCloseTo(plain.armor * 0.025 * stacks(both, 100) * 0.8, 3);
    // never past the full-stack figure: 250% of Total Armor
    expect(survival(heart({ chest: "Max BPM", mask: "Cold" }, (b) => void (b.assumptions.talentUptime = { Heartstopper: 100 })), game).bonusArmor).toBeLessThanOrEqual(plain.armor * 2.5);
  });

  it("the pulse share is the build's own when set; at 0, or with no shot landing, there is no bonus armor and the score is a number", () => {
    const at = (uptime: number) => survival(heart({}, (b) => void (b.assumptions.talentUptime = { Heartstopper: uptime })), game);
    expect(at(100).bonusArmor).toBeCloseTo(at(50).bonusArmor * 2, 3);
    expect(at(0).bonusArmor).toBe(0);
    // review: stacks that give no bonus armor are no source of it either (Intimidate must not turn on)
    expect(at(0).bonusSources).toEqual([]);
    const blind = survival(heart({ chest: "Max BPM", mask: "Cold" }, (b) => void (b.assumptions.accuracy = 0)), game);
    expect(blind.bonusArmor).toBe(0);
    expect(blind.bonusSources).toEqual([]);
    // review: an empty magazine fires nothing, so it builds no stacks
    const empty = survival(heart({}, (b) => void ((b.weapon.magSize = 0), (b.weapon.mods = b.weapon.mods.filter((m) => m.stat !== "magazineSize")))), game);
    expect(empty.bonusArmor).toBe(0);
    expect(empty.bonusSources).toEqual([]);
    expect(blind.score).toBeCloseTo(plain.score, 3);
  });

  it("Max BPM and Cold without Heartstopper give nothing; game data without the bonus armor number keeps Heartstopper to damage only", () => {
    const alone = structuredClone(build);
    alone.gear.find((g) => g.slot === "chest")!.talent = "Max BPM";
    alone.gear.find((g) => g.slot === "mask")!.talent = "Cold";
    expect(survival(alone, game).bonusArmor).toBe(0);
    expect(survival(alone, game).bonusSources).toEqual([]);
    const old = { ...game, talentEffects: game.talentEffects!.map((t) => (t.talent === "Heartstopper" ? { ...t, effects: t.effects.map(({ bonusArmor, ...e }: any) => e) } : t)) };
    expect(survival(heart(), old).bonusArmor).toBe(0);
    expect(survival(heart(), old).bonusSources).toEqual([]);
  });
});

describe("Quantum: a chance of 70% damage resistance for 2 s, as an average cut", () => {
  const vary = (fn: (b: Build) => void) => {
    const b = structuredClone(build);
    fn(b);
    return b;
  };
  const piece = (b: Build, slot: string) => b.gear.find((g) => g.slot === slot)!;
  const none = vary((b) => void delete piece(b, "chest").augment);
  const base = survival(none, game);
  const uptime = (rate: number, chance: number) => ((2 * rate * chance) / 100 / (1 + (2 * rate * chance) / 100)) * 100;

  it("one Quantum Lv1 at 4 hits a second: chance 1.6, 11.35% of hits resisted, score ÷ (1 − 0.7 × 0.1135)", () => {
    const r = survival(build, game);
    expect(game.survival).toMatchObject({ hitsPerSecond: 4, quantum: { resistance: 70, seconds: 2 } });
    expect(r.quantum.chance).toBeCloseTo(1.6, 9);
    expect(r.quantum.uptime).toBeCloseTo(U * 100, 9);
    expect(r.quantum.uptime).toBeCloseTo(11.348, 3);
    expect(r.score).toBeCloseTo(base.score / Q, 3);
    expect(r.score / base.score).toBeCloseTo(1.0863, 4);
  });

  it("Armor and Health do not change with Quantum", () => {
    const r = survival(build, game);
    expect([r.armor, r.health, r.pfe]).toEqual([base.armor, base.health, base.pfe]);
  });

  it("chances add across pieces and stop at 100; a value typed on the piece's line is used, else the level's", () => {
    const two = vary((b) => void (piece(b, "holster").augment = { id: "quantum", level: 1 }));
    expect(survival(two, game).quantum.chance).toBeCloseTo(3.2, 9);
    expect(survival(two, game).quantum.uptime).toBeCloseTo(uptime(4, 3.2), 9);
    expect(survival(vary((b) => void (piece(b, "chest").augment = { id: "quantum", level: 10 })), game).quantum.chance).toBeCloseTo(4.3, 9);
    expect(survival(vary((b) => void (piece(b, "chest").augment = { id: "quantum", level: 1, value: 2.5 })), game).quantum.chance).toBeCloseTo(2.5, 9);
    const over = vary((b) => (b.gear.forEach((g) => void (g.augment = { id: "quantum", level: 1, value: 60 })), void (b.assumptions.hitsPerSecond = 1000)));
    const r = survival(over, game);
    expect(r.quantum.chance).toBe(100);
    expect(r.quantum.uptime).toBeLessThan(100);
    // never more than the 70% cut
    const plain = survival(vary((b) => b.gear.forEach((g) => delete g.augment)), game);
    expect(r.score).toBeLessThan(plain.score / 0.3);
    expect(r.score).toBeGreaterThan(plain.score / 0.301);
  });

  it("the rate: the build's own overrides the game data's 4; at 0 Quantum gives nothing; without Quantum the rate changes nothing", () => {
    const at = (b: Build, rate: number) => survival({ ...b, assumptions: { ...b.assumptions, hitsPerSecond: rate } }, game);
    expect(at(build, 8).quantum.uptime).toBeCloseTo(uptime(8, 1.6), 9);
    expect(at(build, 8).score).toBeCloseTo(base.score / (1 - 0.7 * (uptime(8, 1.6) / 100)), 3);
    expect(at(build, 0).score).toBeCloseTo(base.score, 6);
    expect(at(build, 0).quantum).toEqual({ chance: 1.6, uptime: 0 });
    for (const rate of [0, 4, 1000]) expect(at(none, rate).score).toBe(base.score);
    expect(base.quantum).toEqual({ chance: 0, uptime: 0 });
  });

  it("review: a rate so large that the product overflows still gives a number, the full 70% cut", () => {
    const r = survival({ ...build, assumptions: { ...build.assumptions, hitsPerSecond: 1e308 } }, game);
    expect(r.quantum.uptime).toBe(100);
    expect(r.score).toBeCloseTo(base.score / 0.3, 3);
    expect(Number.isFinite(r.scoreWithShield)).toBe(true);
  });

  it("game data without the Quantum numbers or the rate counts it as 0, and nothing fails", () => {
    const { hitsPerSecond, quantum, ...rest } = game.survival!;
    for (const s of [rest, { ...rest, hitsPerSecond }, { ...rest, quantum }]) {
      const r = survival(build, { ...game, survival: s });
      expect(r.score).toBeCloseTo(base.score, 6);
      expect(r.quantum.uptime).toBe(0);
    }
  });

  it("augments off (Raid): no Quantum", () => {
    const raid = (b: Build) => survival({ ...b, assumptions: { ...b.assumptions, mode: "raid" } }, game);
    expect(raid(build).quantum).toEqual({ chance: 0, uptime: 0 });
    expect(raid(build).score).toBeCloseTo(raid(none).score, 6);
  });

  it("with a shield both branches follow the new score: the shield breaking first and the player falling first", () => {
    const shielded = (b: Build, cover: number) => survival({ ...b, skills: [{ name: "Bulwark Shield" }], assumptions: { ...b.assumptions, shieldCover: cover } }, game);
    for (const cover of [20, 100]) {
      const [q, p] = [shielded(build, cover), shielded(none, cover)];
      expect(q.score).toBeCloseTo(p.score / Q, 3);
      expect(q.scoreWithShield).toBeCloseTo(Math.min(q.score + q.shield!.health, cover < 100 ? q.score / (1 - cover / 100) : Infinity), 3);
      expect(q.scoreWithShield).toBeGreaterThan(p.scoreWithShield);
    }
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

describe("shield data and build skills", () => {
  it("has the four shields with their tier 0 health and tier bonuses", () => {
    expect(game.shields).toEqual([
      { name: "Bulwark Shield", baseHealth: 2654490, tierBonus: [67, 133, 200, 266, 333, 400] },
      { name: "Crusader Shield", baseHealth: 1327245, tierBonus: [40, 66, 100, 150, 200, 250] },
      { name: "Deflector Shield", baseHealth: 2123592, tierBonus: [40, 66, 100, 150, 200, 250] },
      { name: "Striker Shield", baseHealth: 1327245, tierBonus: [40, 66, 100, 150, 200, 250] },
    ]);
  });

  it("a build holds at most two skills; an older build has none", () => {
    expect(Build.parse(buildJson).skills).toBeUndefined();
    expect(Build.safeParse({ ...buildJson, skills: [{ name: "Bulwark Shield" }, { name: "Restorer Hive", shieldHealth: 1 }] }).success).toBe(true);
    expect(Build.safeParse({ ...buildJson, skills: [{ name: "a" }, { name: "b" }, { name: "c" }] }).success).toBe(false);
  });
});

describe("shields", () => {
  const withSkills = (skills: Build["skills"], fn: (b: Build) => void = () => {}) => {
    const b = structuredClone(build);
    b.skills = skills;
    fn(b);
    return b;
  };
  const plain = survival(build, game);

  it("the sample build with a Bulwark: tier = skill tier 1 + one armor core = 2", () => {
    const r = survival(withSkills([{ name: "Bulwark Shield" }]), game);
    expect(r.shield).toEqual({ name: "Bulwark Shield", tier: 2, health: expect.closeTo(2654490 * 2.33, 3), fromGame: false });
    expect(r.scoreWithShield).toBeCloseTo(Math.min(r.score + r.shield!.health, r.score / 0.5), 3);
  });

  it("Technician's Amped (+1 Skill Tier) raises the shield tier by one", () => {
    const b = { ...build, skills: [{ name: "Bulwark Shield" }], specialization: { id: "technician", tiers: { Amped: 1 } } };
    expect(survival(b, game).shield!.tier).toBe(survival({ ...b, specialization: undefined }, game).shield!.tier + 1);
  });

  it("no skills: no shield and the score stays", () => {
    const r = survival(build, game);
    expect(r.shield).toBeUndefined();
    expect(r.scoreWithShield).toBe(r.score);
  });

  it("two shields count the larger one", () => {
    expect(survival(withSkills([{ name: "Crusader Shield" }, { name: "Bulwark Shield" }]), game).shield?.name).toBe("Bulwark Shield");
  });

  it("the shield's share of hits: 0 adds nothing, 100 adds its health", () => {
    const share = (n: number) => survival(withSkills([{ name: "Bulwark Shield" }], (b) => void (b.assumptions.shieldCover = n)), game);
    expect(share(0).scoreWithShield).toBeCloseTo(plain.score, 3);
    const full = share(100);
    expect(full.scoreWithShield).toBeCloseTo(full.score + full.shield!.health, 3);
  });

  it("the tier stops at 6", () => {
    const b = withSkills([{ name: "Crusader Shield" }], (b) => b.other.push({ source: "test", stats: [{ stat: "skillTier", value: 9 }] }));
    expect(survival(b, game).shield).toMatchObject({ tier: 6, health: expect.closeTo(1327245 * 3.5, 3) });
  });

  it("a health read in game replaces the calculation; 0 does not", () => {
    expect(survival(withSkills([{ name: "Bulwark Shield", shieldHealth: 5000000 }]), game).shield).toMatchObject({ health: 5000000, fromGame: true });
    expect(survival(withSkills([{ name: "Bulwark Shield", shieldHealth: 0 }]), game).shield?.fromGame).toBe(false);
  });

  it("Shield Health % and Skill Health % add to the tier bonus", () => {
    const b = withSkills([{ name: "Bulwark Shield" }], (b) => b.other.push({ source: "test", stats: [{ stat: "skillHealth", value: 20 }] }));
    expect(survival(b, game).shield?.health).toBeCloseTo(2654490 * (1 + (133 + 20) / 100), 3);
  });
});

describe("specialization skills", () => {
  const withSkill = (name: string, specialization?: Build["specialization"]) => ({ ...build, skills: [{ name }], specialization });
  const firewall = (tiers: Record<string, number>) => ({ id: "firewall", tiers });

  it("lists the six skills that belong to a tree, with the node that unlocks each", () => {
    expect(game.specSkills).toEqual([
      { skill: "Striker Shield", spec: "firewall", node: "Striker" },
      { skill: "Tactician Drone", spec: "sharpshooter", node: "Tactician" },
      { skill: "Banshee Pulse", spec: "gunner", node: "Banshee" },
      { skill: "Mender Seeker Mine", spec: "survivalist", node: "Mender" },
      { skill: "Artillery Turret", spec: "demolitionist", node: "Artillery" },
      { skill: "Artificer Hive", spec: "technician", node: "Artificer" },
    ]);
    for (const r of game.specSkills!) expect(game.specializations!.find((s) => s.id === r.spec)!.nodes.map((n) => n.name), r.skill).toContain(r.node);
  });

  it("the Striker Shield counts only with Firewall and its Striker node", () => {
    const ok = survival(withSkill("Striker Shield", firewall({ Striker: 1 })), game);
    expect(ok.shield?.name).toBe("Striker Shield");
    expect(ok.lockedSkills).toEqual([]);
    for (const spec of [firewall({}), { id: "gunner", tiers: { Banshee: 1 } }, undefined]) {
      const r = survival(withSkill("Striker Shield", spec), game);
      expect(r.shield).toBeUndefined();
      expect(r.scoreWithShield).toBe(r.score);
      expect(r.lockedSkills).toEqual([{ skill: "Striker Shield", spec: "Firewall", node: "Striker" }]);
    }
  });

  it("a skill that belongs to no tree is never locked", () => {
    for (const spec of [undefined, { id: "gunner", tiers: {} }]) {
      const r = survival(withSkill("Bulwark Shield", spec), game);
      expect(r.shield?.name).toBe("Bulwark Shield");
      expect(r.lockedSkills).toEqual([]);
    }
    // "Striker Drone" is an ordinary drone, not the Firewall skill
    expect(survival(withSkill("Striker Drone"), game).lockedSkills).toEqual([]);
  });

  it("a locked skill that is not a shield is listed too; a build with no skills has none", () => {
    expect(survival(withSkill("Banshee Pulse", firewall({})), game).lockedSkills).toEqual([{ skill: "Banshee Pulse", spec: "Gunner", node: "Banshee" }]);
    expect(survival(build, game).lockedSkills).toEqual([]);
    expect(survival({ ...build, specialization: undefined }, game).score).toBe(survival(build, game).score);
  });

  it("with a locked and an open shield the open one counts", () => {
    const r = survival({ ...build, skills: [{ name: "Striker Shield" }, { name: "Bulwark Shield" }], specialization: { id: "gunner", tiers: {} } }, game);
    expect(r.shield?.name).toBe("Bulwark Shield");
  });
});

describe("shield tier at the edges", () => {
  const tierWith = (extra: number) => {
    const b = structuredClone(build);
    b.skills = [{ name: "Crusader Shield" }];
    b.other.push({ source: "test", stats: [{ stat: "skillTier", value: extra }] });
    return survival(b, game).shield!;
  };
  it("a fractional skill tier rounds down instead of giving NaN", () => {
    expect(tierWith(0.5)).toMatchObject({ tier: 2, health: expect.closeTo(1327245 * 1.66, 3) });
  });
  it("a negative total gives tier 0, not -1", () => {
    expect(tierWith(-9)).toMatchObject({ tier: 0, health: 1327245 });
  });
});
