import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import gameJson from "../data/y8/game.json";
import { catalogGame } from "./div2hub";
import { dps, dpsTotal, simulateStacks } from "./dps";
import { Build, GameData } from "./schema";
import { aggregate } from "./stats";

const game = GameData.parse(gameJson);
const sample = Build.parse(buildJson);
// The mechanics below are checked without talent effects; Memento's Kill Confirmed is checked under "talents"
const base = structuredClone(sample);
delete base.gear.find((g) => g.slot === "backpack")!.talent;
const vary = (fn: (b: Build) => void) => {
  const b = structuredClone(base);
  fn(b);
  return b;
};
const piece = (b: Build, slot: string) => b.gear.find((g) => g.slot === slot)!;
const noAugments = (b: Build) => b.gear.forEach((g) => delete g.augment);
// the season event stays as the build has it: the sample build's Critical Hit Chance 64.7 is under its cap of 85
const perfectAim = (b: Build) => void (b.assumptions = { accuracy: 100, headshotRate: 0, healthShare: 0, events: b.assumptions.events });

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
    const bullet = s.weapon.damage * (1 + 0.0065 * r.avgStacks) * (1 + 0.647 * 1.527);
    expect(r.bulletDamage).toBeCloseTo(bullet, 3);
    expect(r.dps).toBeCloseTo((bullet * 87) / (87 / (977 / 60) + 1.4), 3);
  });

  it("headshot rate and health damage share enter the multiplier", () => {
    const b = vary((b) => {
      noAugments(b);
      b.assumptions = { accuracy: 100, headshotRate: 50, healthShare: 100, events: b.assumptions.events };
    });
    const ratio = dps(b, game).bulletDamage / dps(clean, game).bulletDamage;
    expect(ratio).toBeCloseTo(((1 + 0.647 * 1.527 + 0.5 * 0.832) * 1.21) / (1 + 0.647 * 1.527), 5);
  });

  it("CHC below the cap is used as is", () => {
    const b = vary((b) => {
      noAugments(b);
      perfectAim(b);
      // no watch and no season event: gear and weapon only
      b.other = [];
      b.assumptions.events = [];
    });
    const r = dps(b, game);
    const expected = aggregate(b, game).weapon.damage * (1 + 0.0065 * r.avgStacks) * (1 + 0.297 * 0.827);
    expect(r.bulletDamage).toBeCloseTo(expected, 3);
  });

  describe("damage to target out of cover", () => {
    const withDtoc = (share?: number, g = game) =>
      dps(
        vary((b) => {
          noAugments(b);
          perfectAim(b);
          b.weapon.attribute = { stat: "outOfCoverDamage", value: 14 };
          if (share !== undefined) b.assumptions.outOfCoverShare = share;
        }),
        g,
      );
    const plain = dps(clean, game);

    it("DTOC 14 multiplies bullet damage by 1.07 at share 50, by 1 at share 0, by 1.14 at share 100", () => {
      expect(withDtoc(50).bulletDamage / plain.bulletDamage).toBeCloseTo(1.07, 6);
      expect(withDtoc(0).bulletDamage / plain.bulletDamage).toBeCloseTo(1, 6);
      expect(withDtoc(100).bulletDamage / plain.bulletDamage).toBeCloseTo(1.14, 6);
    });

    it("without the assumption the share is the game data's 50; game data without it counts DTOC as 0", () => {
      expect(game.outOfCoverShare).toBe(50);
      expect(withDtoc().bulletDamage / plain.bulletDamage).toBeCloseTo(1.07, 6);
      const { outOfCoverShare, ...old } = game;
      expect(withDtoc(undefined, old).bulletDamage / plain.bulletDamage).toBeCloseTo(1, 6);
    });

    // Shooting range (PLAN.md 3.3): 369,301 on armor = card 140,850 × 2.30 (200 stacks) × 1.14, and health / armor exactly 1.28
    it("it is a multiplier of its own, next to the Striker stacks and Health Damage", () => {
      const s = aggregate(clean, game);
      const r = withDtoc(100);
      expect(r.bulletDamage).toBeCloseTo(s.weapon.damage * (1 + 0.0065 * r.avgStacks) * (1 + 0.647 * 1.527) * 1.14, 3);
      const onHealth = dps(
        vary((b) => {
          noAugments(b);
          b.assumptions = { accuracy: 100, headshotRate: 0, healthShare: 100, outOfCoverShare: 100, events: b.assumptions.events };
          b.weapon.attribute = { stat: "outOfCoverDamage", value: 14 };
        }),
        game,
      );
      expect(onHealth.bulletDamage / plain.bulletDamage).toBeCloseTo(1.21 * 1.14, 6);
    });

    it("a build without DTOC gives the same DPS whatever the share", () => {
      const at = (share: number) => dpsTotal({ ...sample, assumptions: { ...sample.assumptions, outOfCoverShare: share } }, catalogGame);
      expect(at(0)).toBe(dpsTotal(sample, catalogGame));
      expect(at(100)).toBe(dpsTotal(sample, catalogGame));
    });
  });

  it("the season event: Critical Hit Chance counts up to the cap of 85; without the event the build is at 39.7 of 60 with a 70-round magazine", () => {
    const off = vary((b) => {
      noAugments(b);
      perfectAim(b);
      b.assumptions.events = [];
    });
    const r = dps(off, game);
    expect(r.magazine).toBe(70);
    expect(dps(clean, game).magazine).toBe(87);
    expect(r.bulletDamage).toBeCloseTo(aggregate(off, game).weapon.damage * (1 + 0.0065 * r.avgStacks) * (1 + 0.397 * 1.027), 3);
    // past the cap in force the rest is wasted: 94.7 counts as 85 with the event, 69.7 as 60 without
    const more = (b: Build) => void b.other.push({ source: "test", stats: [{ stat: "criticalHitChance", value: 30 }] });
    const [overOn, overOff] = [vary((b) => (noAugments(b), perfectAim(b), more(b))), vary((b) => (noAugments(b), perfectAim(b), more(b), void (b.assumptions.events = [])))];
    expect(dps(overOn, game).bulletDamage).toBeCloseTo(aggregate(overOn, game).weapon.damage * (1 + 0.0065 * dps(overOn, game).avgStacks) * (1 + 0.85 * 1.527), 3);
    expect(dps(overOff, game).bulletDamage).toBeCloseTo(aggregate(overOff, game).weapon.damage * (1 + 0.0065 * dps(overOff, game).avgStacks) * (1 + 0.6 * 1.027), 3);
  });

  it("halving accuracy roughly halves DPS", () => {
    const half = vary((b) => {
      noAugments(b);
      b.assumptions = { accuracy: 50, headshotRate: 0, healthShare: 0, events: b.assumptions.events };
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

describe("dpsTotal", () => {
  it("is the same number as dps().dps, without the per-talent breakdown", () => {
    expect(dpsTotal(sample, catalogGame)).toBe(dps(sample, catalogGame).dps);
    expect(dpsTotal(base, game)).toBe(dps(base, game).dps);
  });
});

describe("talents", () => {
  // no Striker stacks, no augments, every bullet hits: each talent's share is easy to see
  const plain = vary((b) => {
    noAugments(b);
    perfectAim(b);
    b.gear.forEach((g) => delete g.gearSet);
  });
  const withTalent = (name: string, uptime?: number, fn: (b: Build) => void = () => {}) =>
    structuredClone({ ...plain, weapon: { ...plain.weapon, talent: name }, assumptions: { ...plain.assumptions, ...(uptime !== undefined && { talentUptime: { [name]: uptime } }) } }) as Build;
  const ratio = (b: Build, g = game) => dps(b, g).dps / dps(plain, g).dps;

  it("batch 2 buffs count by their default uptime: Vicious Cycle and Intimidate join the weapon damage pool, Septic Shock amplifies", () => {
    const pool = (n: number) => {
      const b = structuredClone(plain);
      b.other.push({ source: "test", stats: [{ stat: "weaponDamage", value: n }] });
      return dps(b, game).dps;
    };
    expect(dps(withTalent("Vicious Cycle"), game).dps).toBeCloseTo(pool(22.5), 3);
    expect(ratio(withTalent("Septic Shock"))).toBeCloseTo(1.1, 6);
  });

  it("Intimidate counts only with bonus armor from another talent; Unbreakable's repair and a Protector without a shield give none", () => {
    const on = (b: Build, backpack: string, wd = 0) => {
      const x = structuredClone(b);
      x.gear.find((g) => g.slot === "backpack")!.talent = backpack;
      if (wd) x.other.push({ source: "test", stats: [{ stat: "weaponDamage", value: wd }] });
      return dps(x, game).dps;
    };
    const intimidate = withTalent("Intimidate", 100);
    expect(on(intimidate, "Adrenaline Rush")).toBeCloseTo(on(plain, "Adrenaline Rush", 36), 3);
    expect(on(intimidate, "Unbreakable")).toBeCloseTo(on(plain, "Unbreakable"), 6);
    expect(on(intimidate, "Protector")).toBeCloseTo(on(plain, "Protector"), 6);
    expect(on({ ...intimidate, skills: [{ name: "Crusader Shield" }] }, "Protector")).toBeCloseTo(on({ ...plain, skills: [{ name: "Crusader Shield" }] }, "Protector", 36), 3);
  });

  it("the per-talent breakdown lists only talents that change damage", () => {
    const b = structuredClone(withTalent("Intimidate", 100));
    b.gear.find((g) => g.slot === "backpack")!.talent = "Adrenaline Rush";
    expect(dps(b, game).talents.map((x) => x.name)).toEqual(["Intimidate"]);
  });

  it("batch 3: Glass Cannon amplifies always; Vigilance joins total weapon damage; Optimist the WD pool; Strained adds CHD", () => {
    const extra = (stats: Build["other"][number]["stats"]) => {
      const b = structuredClone(plain);
      b.other.push({ source: "test", stats });
      return dps(b, game).dps;
    };
    expect(ratio(withTalent("Glass Cannon"))).toBeCloseTo(1.25, 6);
    // no uptime to set: a typed one is ignored
    expect(ratio(withTalent("Glass Cannon", 0))).toBeCloseTo(1.25, 6);
    expect(dps(withTalent("Optimist"), game).dps).toBeCloseTo(extra([{ stat: "weaponDamage", value: 15.75 }]), 3);
    expect(dps(withTalent("Strained"), game).dps).toBeCloseTo(extra([{ stat: "criticalHitDamage", value: 25 }]), 3);
    // total weapon damage is its own multiplier: 25 × 50% = ×1.125 with no Striker stacks
    expect(ratio(withTalent("Vigilance"))).toBeCloseTo(1.125, 6);
    // shock ammo adds nothing
    expect(ratio(withTalent("Actum Est"))).toBeCloseTo(1, 9);
  });

  it("an amplified buff counts by its default uptime: Weakest Link 30% × 50%", () => {
    expect(ratio(withTalent("Weakest Link"))).toBeCloseTo(1.15, 6);
    expect(dps(withTalent("Weakest Link"), game).talents).toEqual([{ name: "Weakest Link", effect: expect.closeTo(0.15, 6) }]);
  });

  it("the build's own uptime wins; 0 means no effect", () => {
    expect(ratio(withTalent("Weakest Link", 100))).toBeCloseTo(1.3, 6);
    expect(ratio(withTalent("Weakest Link", 0))).toBeCloseTo(1, 9);
  });

  it("a weapon damage buff joins the additive WD pool", () => {
    const pooled = vary((b) => {
      Object.assign(b, structuredClone(plain));
      b.other.push({ source: "test", stats: [{ stat: "weaponDamage", value: 30 }] });
    });
    expect(dps(withTalent("In Sync", 100), game).dps).toBeCloseTo(dps(pooled, game).dps, 3);
  });

  it("talents count in a mode where augments are off", () => {
    const raid = withTalent("Weakest Link");
    raid.assumptions.mode = "raid";
    expect(ratio(raid)).toBeCloseTo(1.15, 6);
  });

  it("Obliterate: one stack per critical hit for 10 s, at most 20, from CHC under the cap in force", () => {
    const r = dps(plain, game);
    const critsPerSec = (r.magazine * 1 * 0.647) / r.cycleSec; // CHC 64.7, under the season event's cap of 85
    const stacks = Math.min(20, critsPerSec * 10);
    expect(ratio(withTalent("Obliterate"))).toBeCloseTo(1 + stacks / 100, 6);
  });

  it("Obliterate does nothing without critical hits", () => {
    const noCrit = (b: Build) => {
      b.gear.forEach((g) => (g.attributes = g.attributes.filter((a) => a.stat !== "criticalHitChance")));
      b.other.forEach((o) => (o.stats = o.stats.filter((x) => x.stat !== "criticalHitChance")));
      b.assumptions.events = []; // the season event gives Critical Hit Chance too
      b.weapon.coreAttrs = b.weapon.coreAttrs.filter((a) => a.stat !== "criticalHitChance");
      b.weapon.mods = b.weapon.mods.filter((a) => a.stat !== "criticalHitChance");
      if (b.weapon.attribute?.stat === "criticalHitChance") delete b.weapon.attribute;
      b.weapon.modSlots?.forEach((m) => m.mod && (m.mod.stats = m.mod.stats.filter((x) => x.stat !== "criticalHitChance")));
    };
    const off = withTalent("Obliterate");
    noCrit(off);
    const none = structuredClone(off);
    delete none.weapon.talent;
    expect(dps(off, game).dps).toBeCloseTo(dps(none, game).dps, 6);
  });

  it("Measured: top half faster and weaker, bottom half slower and stronger", () => {
    const s = aggregate(plain, game);
    const r = dps(plain, game);
    const pool = (s.totals.weaponDamage ?? 0) + (s.totals.assaultRifleDamage ?? 0);
    const rest = r.bulletDamage / s.weapon.damage;
    const top = plain.weapon.baseDamage * (1 + (pool - 25) / 100) * rest;
    const bottom = s.weapon.damage * 1.3 * rest;
    const rps = s.weapon.rpm / 60;
    const half = r.magazine / 2;
    const expected = (half * (top + bottom)) / (half / (rps * 1.25) + half / (rps * 0.82) + s.weapon.reloadSec);
    expect(dps(withTalent("Measured"), game).dps).toBeCloseTo(expected, 3);
  });

  it("Heartstopper: amplified stacks on hits, one lost per second, times the pulsed share", () => {
    const s = aggregate(plain, game);
    const r = dps(plain, game);
    const avg = simulateStacks({ rps: s.weapon.rpm / 60, magazine: r.magazine, reloadSec: s.weapon.reloadSec, accuracy: 1, maxStacks: 50, decay: [{ upTo: 50, perSec: 1 }] });
    expect(ratio(withTalent("Heartstopper"))).toBeCloseTo(1 + 0.8 * 1.1 * avg / 100, 6);
  });

  // Heartbreaker's chest and backpack talents, named on pieces so the test does not lean on the set's catalog entry
  const heart = (onPieces: Record<string, string> = {}, uptime?: number) => {
    const b = withTalent("Heartstopper", uptime);
    for (const [slot, name] of Object.entries(onPieces)) b.gear.find((g) => g.slot === slot)!.talent = name;
    return b;
  };
  const stacks = (max: number) => {
    const s = aggregate(plain, game);
    return simulateStacks({ rps: s.weapon.rpm / 60, magazine: dps(plain, game).magazine, reloadSec: s.weapon.reloadSec, accuracy: 1, maxStacks: max, decay: [{ upTo: max, perSec: 1 }] });
  };

  it("Max BPM raises Heartstopper's limit to 100: the average goes past 50 and the amplified damage follows; Cold changes no damage", () => {
    expect(stacks(100)).toBeGreaterThan(50);
    expect(ratio(heart({ chest: "Max BPM" }))).toBeCloseTo(1 + (0.8 * 1.1 * stacks(100)) / 100, 6);
    expect(ratio(heart())).toBeCloseTo(1 + (0.8 * 1.1 * stacks(50)) / 100, 6);
    expect(dps(heart({ mask: "Cold" }), game).dps).toBe(dps(heart(), game).dps);
    expect(dps(heart({ chest: "Max BPM", mask: "Cold" }), game).dps).toBe(dps(heart({ chest: "Max BPM" }), game).dps);
  });

  it("Max BPM and Cold without Heartstopper change nothing; the breakdown names Max BPM's share and not Cold", () => {
    const alone = structuredClone(plain);
    alone.gear.find((g) => g.slot === "chest")!.talent = "Max BPM";
    alone.gear.find((g) => g.slot === "mask")!.talent = "Cold";
    expect(dps(alone, game).dps).toBe(dps(plain, game).dps);
    const r = dps(heart({ chest: "Max BPM", mask: "Cold" }), game);
    expect(r.talents.map((x) => x.name).sort()).toEqual(["Heartstopper", "Max BPM"]);
    expect(r.talents.find((x) => x.name === "Max BPM")!.effect).toBeCloseTo(ratio(heart({ chest: "Max BPM" })) / ratio(heart()) - 1, 6);
  });

  it("Heartstopper's bonus armor is a source: Intimidate turns on with it alone, and nothing loops", () => {
    const b = heart({ chest: "Intimidate" });
    b.assumptions.talentUptime = { Intimidate: 100 };
    const pooled = heart();
    pooled.other.push({ source: "test", stats: [{ stat: "weaponDamage", value: 36 }] });
    expect(dps(b, game).dps).toBeCloseTo(dps(pooled, game).dps, 3);
    // review: with no hit on a pulsed enemy there is no bonus armor, so Intimidate stays off
    const off = heart({ chest: "Intimidate" });
    off.assumptions.talentUptime = { Intimidate: 100, Heartstopper: 0 };
    expect(dps(off, game).dps).toBeCloseTo(dps(plain, game).dps, 3);
  });

  it("Kill Confirmed on the sample build: +15 weapon damage on average", () => {
    const off = structuredClone(sample);
    off.assumptions.talentUptime = { "Kill Confirmed": 0 };
    const pooled = structuredClone(off);
    pooled.other.push({ source: "test", stats: [{ stat: "weaponDamage", value: 15 }] });
    expect(dps(sample, catalogGame).dps).toBeCloseTo(dps(pooled, catalogGame).dps, 3);
    expect(dps(sample, catalogGame).dps).toBeGreaterThan(dps(off, catalogGame).dps);
  });

  it("talents change DPS only, not the stat totals the game shows", () => {
    expect(aggregate(withTalent("In Sync", 100), game).totals).toEqual(aggregate(plain, game).totals);
  });
});

describe("specialization talents", () => {
  // no Striker stacks, no augments, every bullet hits, no tree: each node's share is easy to see
  const plain = vary((b) => {
    noAugments(b);
    perfectAim(b);
    b.gear.forEach((g) => delete g.gearSet);
    delete b.specialization;
  });
  const withSpec = (id: string, tiers: Record<string, number>, fn: (b: Build) => void = () => {}) => {
    const b = structuredClone(plain);
    b.specialization = { id, tiers };
    fn(b);
    return b;
  };
  const other = (stat: "headshotDamage" | "rateOfFire" | "weaponHandling", value: number) => (b: Build) => void b.other.push({ source: "test", stats: [{ stat, value }] });
  const run = (b: Build) => dps(b, catalogGame);

  it("One in the Head: headshot damage by tier, with a Rifle or a Marksman Rifle only", () => {
    const aim = (type: Build["weapon"]["type"]) => (b: Build) => {
      b.weapon.type = type;
      b.assumptions.headshotRate = 50;
    };
    const build = (tier: number, type: Build["weapon"]["type"], extra = 0) =>
      withSpec("sharpshooter", tier ? { "One in the Head": tier } : {}, (b) => {
        aim(type)(b);
        if (extra) other("headshotDamage", extra)(b);
      });
    expect(run(build(5, "Rifle")).dps).toBeCloseTo(run(build(0, "Rifle", 15)).dps, 3);
    expect(run(build(2, "MMR")).dps).toBeCloseTo(run(build(0, "MMR", 6)).dps, 3);
    expect(run(build(5, "Rifle")).dps).toBeGreaterThan(run(build(0, "Rifle")).dps);
    expect(run(build(5, "Rifle")).talents).toEqual([{ name: "Sharpshooter One in the Head", effect: expect.any(Number) }]);
    // an assault rifle gets nothing and the talent is not listed
    expect(run(build(5, "AR")).dps).toBeCloseTo(run(build(0, "AR")).dps, 6);
    expect(run(build(5, "AR")).talents).toEqual([]);
  });

  it("Barrage: +5% rate of fire for its uptime (30% estimated); the build's own uptime wins", () => {
    const barrage = (uptime?: number) => withSpec("gunner", { Barrage: 1 }, (b) => uptime !== undefined && void (b.assumptions.talentUptime = { "Gunner Barrage": uptime }));
    expect(run(barrage()).dps).toBeCloseTo(run(withSpec("gunner", {}, other("rateOfFire", 1.5))).dps, 3);
    expect(run(barrage(100)).dps).toBeCloseTo(run(withSpec("gunner", {}, other("rateOfFire", 5))).dps, 3);
    expect(run(barrage(0)).dps).toBeCloseTo(run(withSpec("gunner", {})).dps, 6);
    expect(run(barrage(100)).talents).toEqual([{ name: "Gunner Barrage", effect: expect.any(Number) }]);
    expect(run(barrage(100)).talents[0].effect).toBeGreaterThan(0);
  });

  it("Emplacement: +10% weapon handling for its uptime, so a shorter reload", () => {
    const b = withSpec("gunner", { Emplacement: 1 }, (x) => void (x.assumptions.talentUptime = { "Gunner Emplacement": 100 }));
    const pooled = withSpec("gunner", {}, other("weaponHandling", 10));
    expect(run(b).cycleSec).toBeCloseTo(run(pooled).cycleSec, 9);
    expect(run(b).cycleSec).toBeLessThan(run(withSpec("gunner", {})).cycleSec);
  });

  it("the nodes change DPS only, not the stat totals the game shows", () => {
    const b = withSpec("gunner", { Barrage: 1, Emplacement: 1 });
    expect(aggregate(b, catalogGame).totals).toEqual(aggregate(withSpec("gunner", {}), catalogGame).totals);
  });

  it("a node's name typed as a weapon talent does not turn the node on", () => {
    const b = withSpec("gunner", {}, (x) => void (x.weapon.talent = "Gunner Barrage"));
    expect(run(b).talents).toEqual([]);
    expect(run(b).dps).toBeCloseTo(run(withSpec("gunner", {})).dps, 6);
  });

  it("the sample build (Firewall, assault rifle) is unchanged: 7,882,933", () => {
    expect(Math.round(dps(sample, catalogGame).dps)).toBe(7882933);
  });
});

describe("talents at the edges", () => {
  it("an empty magazine gives 0 DPS, not NaN", () => {
    const b = structuredClone(sample);
    noAugments(b);
    b.weapon.magSize = 0;
    b.weapon.mods = b.weapon.mods.filter((m) => m.stat !== "magazineSize");
    b.weapon.modSlots?.forEach((s) => s.mod && (s.mod.stats = s.mod.stats.filter((m) => m.stat !== "magazineSize")));
    b.assumptions.talentUptime = {};
    const r = dps(b, catalogGame);
    expect(r.magazine).toBe(0);
    expect(r.dps).toBe(0);
    expect(r.talents.every((x) => x.effect === 0)).toBe(true);
  });

  it("a talent adds nothing, not NaN, when DPS is 0", () => {
    const b = structuredClone(sample);
    b.assumptions = { ...b.assumptions, accuracy: 0 };
    expect(dps(b, catalogGame).talents).toEqual([{ name: "Kill Confirmed", effect: 0 }]);
  });
});
