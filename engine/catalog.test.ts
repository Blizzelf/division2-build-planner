import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import gameJson from "../data/y8/game.json";
import gameTalents from "../data/y8/talents.json";
import brandSetsCsv from "../data/div2hub/gear/brand_sets.csv?raw";
import gearTalentsCsv from "../data/div2hub/gear/gear_talents.csv?raw";
import weaponTalentsCsv from "../data/div2hub/weapons/weapon_talents.csv?raw";
import { brandId, CLASS_CORE, parseCsv, toRoll, withCatalogSets } from "./catalog";
import { catalogGame, catalogSkills, catalogGear, catalogGearAttributes, catalogGearMods, catalogSets, catalogTalents, catalogWeaponAttributes, catalogWeaponMods, catalogWeapons } from "./div2hub";
import { Build, GameData } from "./schema";
import { SPEC_POINTS, aggregate, specSummary } from "./stats";

describe("CSV parsing", () => {
  it("keeps a comma inside quotes and a doubled quote intact", () => {
    expect(parseCsv('a,b\r\n"x, y","say ""hi"""\n')).toEqual([{ a: "x, y", b: 'say "hi"' }]);
  });

  it("converts a div2hub stat id to the model's stat", () => {
    expect(toRoll("magazine-size", "40")).toEqual({ stat: "magazineSize", value: 40 });
    expect(toRoll("magazine-size", "30%")).toEqual({ stat: "magazineSizePercent", value: 30 });
    expect(toRoll("damage-to-armor", "12%")).toEqual({ stat: "armorDamage", value: 12 });
    expect(toRoll("critical-hit-chance", "-10%")).toEqual({ stat: "criticalHitChance", value: -10 });
    expect(toRoll("dtoc", "12%")).toEqual({ stat: "outOfCoverDamage", value: 12 });
    expect(toRoll("swap-speed", "15%")).toBeNull();
  });
});

describe("div2hub weapon catalog", () => {
  it("291 weapons in 7 types, all pass the Build schema; the zero-damage Cooler (water gun) is skipped", () => {
    expect(catalogWeapons).toHaveLength(291);
    expect(catalogWeapons.some((c) => c.weapon.name === "Cooler")).toBe(false);
    for (const c of catalogWeapons) expect(Build.shape.weapon.safeParse(c.weapon).success, c.weapon.name).toBe(true);
    expect(catalogWeapons.filter((c) => c.rarity === "exotic")).toHaveLength(49);
  });

  // PLAN 3.3: the stat screen's Headshot Damage total holds only with St. Elmo's base 55 (the hsd column)
  it("a weapon carries its base headshot damage: AR 55, SMG 50, LMG 65, Rifle 80, Shotgun 45, none on a marksman rifle", () => {
    const base = (type: string) => [...new Set(catalogWeapons.filter((c) => c.weapon.type === type && c.rarity === "highEnd").map((c) => c.weapon.coreAttrs.find((a) => a.fixed && a.stat === "headshotDamage")?.value))];
    expect(["AR", "SMG", "LMG", "Rifle", "Shotgun", "MMR"].map(base)).toEqual([[55], [50], [65], [80], [45], [undefined]]);
  });

  it("St. Elmo's Engine: base values, fixed cores and mods", () => {
    const c = catalogWeapons.find((x) => x.weapon.name === "St. Elmo's Engine")!;
    expect(c.rarity).toBe("exotic");
    expect(c.weapon).toMatchObject({ type: "AR", baseDamage: 46917.5, rpm: 850, magSize: 30, reloadSec: 2.24, talent: "Actum Est" });
    // Bullet Hell (never reloads) is already in the numbers: no reload time
    expect(catalogWeapons.find((x) => x.weapon.name === "Bullet King")!.weapon).toMatchObject({ magSize: 1000, reloadSec: 0, talent: "Bullet Hell" });
    expect(c.weapon.coreAttrs).toEqual([
      { stat: "assaultRifleDamage", value: 15 },
      { stat: "healthDamage", value: 21 },
      { stat: "headshotDamage", value: 55, fixed: true },
    ]);
    expect(c.weapon.mods).toEqual(
      expect.arrayContaining([
        { stat: "criticalHitDamage", value: 15 },
        { stat: "magazineSize", value: 40 },
        { stat: "criticalHitChance", value: 15 },
        { stat: "weaponHandling", value: 10 },
      ]),
    );
    expect(c.weapon.modSlots).toEqual([]);
  });
});

describe("div2hub weapon 3rd attribute", () => {
  it("12 selectable attributes at max value; DTOC 10 is one of them, swap speed is not in the model", () => {
    expect(catalogWeaponAttributes).toHaveLength(12);
    expect(catalogWeaponAttributes).toContainEqual({ stat: "outOfCoverDamage", value: 10 });
    expect(catalogWeaponAttributes).toContainEqual({ stat: "criticalHitDamage", value: 10 });
    expect(catalogWeaponAttributes).toContainEqual({ stat: "rateOfFire", value: 5 });
    // the game value wins over div2hub's 10 (Library, and a ProtoLab preview: PLAN.md 3.3)
    expect(catalogWeaponAttributes).toContainEqual({ stat: "healthDamage", value: 9.5 });
  });

  it("an LMG carries its second core, DTOC 12; Fox's Prayer its fixed DTOC 8", () => {
    const m60 = catalogWeapons.find((x) => x.weapon.name === "Classic M60")!.weapon;
    expect(m60.coreAttrs).toContainEqual({ stat: "outOfCoverDamage", value: 12 });
    const lmgs = catalogWeapons.filter((x) => x.weapon.type === "LMG");
    expect(lmgs.every((x) => x.weapon.coreAttrs.some((a) => a.stat === "outOfCoverDamage"))).toBe(true);
    expect(catalogGear.find((g) => g.name === "Fox's Prayer")!.attributes).toEqual([{ stat: "outOfCoverDamage", value: 8, fixed: true }]);
  });

  it("CLASS_CORE names each class's second core (the stat the game does not offer as its third attribute); a pistol has none", () => {
    for (const c of catalogWeapons.filter((x) => x.rarity === "highEnd")) {
      const second = c.weapon.coreAttrs.filter((a) => !a.fixed).map((a) => a.stat)[1];
      expect(CLASS_CORE[c.weapon.type], c.weapon.name).toBe(second);
    }
    expect(CLASS_CORE.Pistol).toBeUndefined();
  });

  it("a named weapon carries its fixed attribute; empty where it is selectable", () => {
    const w = (name: string) => catalogWeapons.find((x) => x.weapon.name === name)!.weapon;
    expect(w("Maxim 9").attribute).toEqual({ stat: "headshotDamage", value: 9, fixed: true });
    expect(w("St. Elmo's Engine").attribute).toBeUndefined();
  });
});

describe("div2hub weapon mods", () => {
  it("91 selectable mods; fixed (named/exotic) mods are not in the list", () => {
    expect(catalogWeaponMods).toHaveLength(91);
    expect(catalogWeaponMods.find((m) => m.name === "Sturdy Extended 5.56 Mag")).toEqual({
      name: "Sturdy Extended 5.56 Mag",
      category: "magazine",
      compatibility: ["mag-5.56"],
      stats: [
        { stat: "magazineSize", value: 20 },
        { stat: "reloadSpeed", value: -10 },
      ],
    });
    expect(catalogWeaponMods.some((m) => m.name === "Insulated Magazine")).toBe(false);
  });

  it("a weapon carries its empty mod slots and their compatible types", () => {
    expect(catalogWeapons.find((x) => x.weapon.name === "ACR")!.weapon.modSlots).toEqual([
      { slot: "optics", type: "optics-normal" },
      { slot: "magazine", type: "mag-5.56" },
      { slot: "muzzle", type: "muzzle-5.56" },
      { slot: "underbarrel", type: "underbarrel-long" },
    ]);
  });

  it("stats of a mod fitted to a slot enter the totals", () => {
    const base = Build.parse(buildJson);
    const b = structuredClone(base);
    b.weapon.modSlots = [
      { slot: "magazine", type: "mag-5.56", mod: { name: "Tactical 5.56 Mag", stats: [{ stat: "criticalHitDamage", value: 10 }] } },
    ];
    const diff = aggregate(b, catalogGame).totals.criticalHitDamage! - aggregate(base, catalogGame).totals.criticalHitDamage!;
    expect(diff).toBeCloseTo(10, 5);
  });
});

describe("div2hub gear piece catalog", () => {
  const piece = (name: string) => catalogGear.find((g) => g.name === name)!;

  it("519 pieces in 6 slots, all pass the Build schema", () => {
    expect(catalogGear).toHaveLength(519);
    for (const g of catalogGear) expect(Build.shape.gear.element.safeParse(g).success, g.name).toBe(true);
  });

  it("every brand name in the catalog maps to a brand in the game data (except Improvised, which has no bonus)", () => {
    const names = parseCsv(brandSetsCsv).map((r) => r.name);
    expect(names).toHaveLength(38);
    const missing = names.filter((n) => n !== "Improvised" && !brandId(n, catalogGame));
    expect(missing).toEqual([]);
    expect(brandId("Ceska Vyroba s.r.o.", catalogGame)).toBe("ceska");
    expect(brandId("Golan Gear Ltd", catalogGame)).toBe("golan");
  });

  it("brand piece: default core at max value, selectable attributes empty", () => {
    expect(piece("Fenris Group AB Gloves")).toMatchObject({
      slot: "gloves",
      rarity: "highEnd",
      brand: "fenris",
      core: [{ type: "weaponDamage", value: 15 }],
      attributes: [],
    });
  });

  it("a set piece maps to the set id and carries its fixed talent", () => {
    expect(piece("Striker's Battlegear Chest")).toMatchObject({ slot: "chest", rarity: "gearSet", gearSet: "striker", talent: "Press the Advantage" });
  });

  it("exotic: fixed cores, fixed attributes and talent", () => {
    expect(piece("Memento")).toMatchObject({
      slot: "backpack",
      rarity: "exotic",
      core: [
        { type: "weaponDamage", value: 15 },
        { type: "armor", value: 170000 },
        { type: "skillTier", value: 1 },
      ],
      attributes: [],
      talent: "Kill Confirmed",
    });
    expect(piece("Coyote's Mask")).toMatchObject({
      rarity: "exotic",
      attributes: [
        { stat: "criticalHitChance", value: 6 },
        { stat: "criticalHitDamage", value: 12 },
      ],
      talent: "Pack Instincts",
    });
  });

  it("named: carries its brand and fixed attribute", () => {
    const g = piece("Contractor's Gloves");
    expect(g).toMatchObject({ rarity: "named", brand: "petrov" });
    expect(g.attributes[0].stat).toBe("armorDamage");
  });

  it("mod slot: mask/chest/backpack have one, gloves do not; Improvised gloves do", () => {
    expect(piece("Fenris Group AB Mask").modSlot).toBe(true);
    expect(piece("Fenris Group AB Gloves").modSlot).toBe(false);
    expect(piece("Improvised Gloves").modSlot).toBe(true);
  });
});

describe("div2hub gear attributes", () => {
  it("a fixed gear attribute from the catalog is flagged fixed", () => {
    const all = catalogGear.flatMap((g) => g.attributes);
    expect(all.length).toBeGreaterThan(0);
    expect(all.every((r) => r.fixed === true)).toBe(true);
  });

  it("gear attribute max values: CHC 6, CHD 12, HSD 10, Weapon Handling 8", () => {
    const max = (stat: string) => catalogGearAttributes.find((a) => a.roll.stat === stat)?.roll.value;
    expect([max("criticalHitChance"), max("criticalHitDamage"), max("headshotDamage"), max("weaponHandling")]).toEqual([6, 12, 10, 8]);
    expect(catalogGearAttributes.find((a) => a.roll.stat === "criticalHitDamage")?.category).toBe("offensive");
  });
});

describe("div2hub gear mods", () => {
  it("17 mods, each converts to a stat in the model, at max value", () => {
    expect(catalogGearMods).toHaveLength(17);
    expect(catalogGearMods.find((m) => m.roll.stat === "criticalHitDamage")).toEqual({
      category: "offensive",
      roll: { stat: "criticalHitDamage", value: 12 },
    });
    expect(catalogGearMods.find((m) => m.roll.stat === "armorOnKill")?.roll.value).toBe(18935);
    expect(new Set(catalogGearMods.map((m) => m.category))).toEqual(new Set(["offensive", "defensive", "skill"]));
  });
});

describe("div2hub talent texts", () => {
  it("set, chest/backpack and exotic talent texts are found by name", () => {
    expect(catalogTalents["Striker's Gamble"]).toMatch(/0\.65%.*100 times/);
    expect(catalogTalents["Press the Advantage"]).toMatch(/from 100 to 200/);
    expect(catalogTalents["Kill Confirmed"]).toBeTruthy();
    for (const s of catalogSets) for (const b of s.bonuses) if (b.talent) expect(catalogTalents[b.talent], b.talent).toBeTruthy();
    for (const g of catalogGear) if (g.talent) expect(catalogTalents[g.talent], g.talent).toBeTruthy();
  });

  it("weapon talent texts are found too, with no name clash with gear talents", () => {
    const gearNames = parseCsv(gearTalentsCsv).map((r) => r.name);
    const weaponNames = new Set(parseCsv(weaponTalentsCsv).map((r) => r.name));
    expect(gearNames.filter((n) => weaponNames.has(n))).toEqual([]);
    expect(catalogTalents["Actum Est"]).toMatch(/shock ammo/);
    expect(catalogTalents["Perfect Ranger"]).toMatch(/every 3m/);
    for (const c of catalogWeapons) if (c.weapon.talent) expect(catalogTalents[c.weapon.talent], c.weapon.talent).toBeTruthy();
  });

  it("talent text read in game replaces the div2hub text", () => {
    expect(catalogTalents["Soft Spot"]).toBe("Destroying a Weakpoint grants +27% Weapon Damage for 10s.");
    expect(catalogTalents["Tech Support"]).toMatch(/for 20s/);
    const csvNames = new Set([...parseCsv(gearTalentsCsv), ...parseCsv(weaponTalentsCsv)].map((r) => r.name));
    expect(Object.keys(gameTalents).filter((n) => !csvNames.has(n))).toEqual([]);
  });
});

describe("div2hub specialization trees", () => {
  const specs = catalogGame.specializations!;
  const sharp = specs.find((s) => s.id === "sharpshooter")!;
  const node = (name: string) => sharp.nodes.find((n) => n.name === name)!;

  it("6 trees; every talent tier has text", () => {
    expect(specs.map((s) => s.name)).toEqual(["Demolitionist", "Firewall", "Gunner", "Sharpshooter", "Survivalist", "Technician"]);
    for (const s of specs) for (const n of s.nodes) for (const t of n.texts) expect(t, `${s.name} ${n.name}`).not.toBe("");
  });

  it("hub budget and tier costs are read; a plain stat sentence converts to a stat", () => {
    expect(sharp.hubs).toContainEqual({ name: "Weapon Damage Hub", budget: 45 });
    expect(node("E.M.I")).toMatchObject({ parent: "Weapon Damage Hub", costs: [5, 5, 5] });
    expect(node("E.M.I").effects[2]).toEqual([{ stat: "assaultRifleDamage", value: 15 }]);
    expect(node("Breath Control").effects[1]).toEqual([{ stat: "stability", value: 10 }]);
  });

  it("a conditional sentence, or one the model lacks, does not become a stat; it stays text only", () => {
    expect(node("One in the Head").effects.flat()).toEqual([]); // only with Rifle and MMR
    expect(node("Signature Weapon Damage").effects.flat()).toEqual([]);
    expect(node("Flashbang Grenade").texts[0]).toMatch(/blind/);
  });

  it("a plain '+N Stat' sentence converts too; one with a condition after the stat name does not", () => {
    const of = (tree: string, name: string) => specs.find((s) => s.id === tree)!.nodes.find((n) => n.name === name)!.effects.flat();
    expect(of("technician", "Amped")).toEqual([{ stat: "skillTier", value: 1 }]);
    expect(of("technician", "Overclocked CPU")).toEqual([{ stat: "skillDamage", value: 10 }]);
    expect(of("technician", "Enhanced Diagnostics")).toEqual([{ stat: "repairSkills", value: 10 }]);
    expect(of("firewall", "Bull Rush")).toEqual([]); // "+30% Bonus Armor during cover to cover moves"
  });

  // The sample build without its own specialization
  const noSpec = () => ({ ...Build.parse(buildJson), specialization: undefined });

  it("selected tiers add to stats; points and hub budget are counted", () => {
    const base = noSpec();
    const b = { ...base, specialization: { id: "sharpshooter", tiers: { "E.M.I": 3, "Breath Control": 2, "Flashbang Grenade": 9 } } };
    const before = aggregate(base, catalogGame).totals;
    const after = aggregate(b, catalogGame).totals;
    expect(after.assaultRifleDamage! - before.assaultRifleDamage!).toBeCloseTo(15, 5);
    expect(after.stability! - (before.stability ?? 0)).toBeCloseTo(10, 5);
    const s = specSummary(b, catalogGame)!;
    expect(s.points).toBe(15 + 3 + 3 + 3); // Flashbang has at most 1 tier
    expect(s.hubs.find((h) => h.name === "Weapon Damage Hub")!.used).toBe(15);
    expect(SPEC_POINTS).toBe(165);
  });

  // Every node outside the weapon hub at its top tier, plus three weapon nodes
  const fullTree = (id: string) => {
    const spec = specs.find((s) => s.id === id)!;
    const tiers = Object.fromEntries(spec.nodes.filter((n) => n.parent !== "Weapon Damage Hub").map((n) => [n.name, n.costs.length]));
    return { id, tiers: { ...tiers, "E.M.I": 3, Onslaught: 3, "Spray and Pray": 3 } as Record<string, number> };
  };

  it("a taken node needs its parent at tier 1 or more (game video: the children unlock at One in the Head tier 1)", () => {
    const problems = (id: string, tiers: Record<string, number>) => specSummary({ ...noSpec(), specialization: { id, tiers } }, catalogGame)!.problems;
    expect(problems("sharpshooter", { "Breath Control": 1 })).toEqual([{ node: "Breath Control", needs: "One in the Head" }]);
    expect(problems("sharpshooter", { "Breath Control": 3, "One in the Head": 1 })).toEqual([]);
    // a weapon node hangs off a hub with no parent: free to take
    expect(problems("sharpshooter", { "E.M.I": 3 })).toEqual([]);
    // Technician's Skill Hub hangs off Faraday Field
    expect(problems("technician", { "Overclocked CPU": 1 })).toEqual([{ node: "Overclocked CPU", needs: "Faraday Field" }]);
    expect(problems("technician", { "Overclocked CPU": 1, "Faraday Field": 1 })).toEqual([]);
    // an untaken node is never a problem
    expect(problems("sharpshooter", {})).toEqual([]);
    expect(specSummary(Build.parse(buildJson), catalogGame)!.problems).toEqual([]);
  });

  it("a full Sharpshooter tree is 165 points as in game; div2hub lists one point too many, outside the One in the Head branch", () => {
    const points = (tiers: Record<string, number>) => specSummary({ ...noSpec(), specialization: { id: "sharpshooter", tiers } }, catalogGame)!;
    const full = fullTree("sharpshooter").tiers;
    expect(points(full).points).toBe(165);
    expect(points(full).pointsNote).toMatch(/calibrated/);
    // the correction holds only when the unknown node is surely taken
    const partial = { ...full };
    delete partial["Breath Control"];
    expect(points(partial).points).toBe(157);
    expect(points(partial).pointsNote).toBeUndefined();
    // a fourth weapon node still goes over
    expect(points({ ...full, Gunslinger: 3 }).points).toBe(180);
    // game video: the One in the Head branch costs 27 (15 + 9 + 3)
    expect(points({ "One in the Head": 5, "Breath Control": 3, "Emergency Cleanse": 1 }).points).toBe(27);
    for (const id of ["demolitionist", "firewall", "gunner", "survivalist"]) expect(specSummary({ ...noSpec(), specialization: fullTree(id) }, catalogGame)!.points, id).toBe(165);
  });

  it("an unknown tree id adds nothing", () => {
    const base = noSpec();
    const b = { ...base, specialization: { id: "yok", tiers: { "E.M.I": 3 } } };
    expect(specSummary(b, catalogGame)).toBeUndefined();
    expect(aggregate(b, catalogGame).totals).toEqual(aggregate(base, catalogGame).totals);
  });
});

describe("reference build is consistent with the catalog", () => {
  // Gear Modding screen (screenshots, 4 December 2026): the prototype mask and chest each hold a "Defensive System: Mending" mod
  it("the prototype mask and chest carry Protection from Elites 12 as a gear mod, not as an attribute", () => {
    const build = Build.parse(buildJson);
    for (const slot of ["mask", "chest"]) {
      const g = build.gear.find((x) => x.slot === slot)!;
      expect(g.mod, slot).toEqual({ stat: "protectionFromElites", value: 12 });
      expect(g.attributes.some((a) => a.stat === "protectionFromElites"), slot).toBe(false);
    }
  });

  it("St. Elmo's base damage, RPM, reload and AR core come from the catalog; the unexplained difference is in the calibration bucket", () => {
    const build = Build.parse(buildJson);
    const c = catalogWeapons.find((x) => x.weapon.name === build.weapon.name)!;
    expect(build.weapon).toMatchObject({ baseDamage: c.weapon.baseDamage, rpm: c.weapon.rpm, reloadSec: c.weapon.reloadSec });
    // the saved build predates the fixed flag (share.test.ts keeps it that way)
    expect(build.weapon.coreAttrs).toEqual(c.weapon.coreAttrs.map(({ stat, value }) => ({ stat, value })));
  });

  it("active tree is Firewall (game video), all 165 points spent; 15 of the AR damage is from E.M.I 3, no AR left in calibration", () => {
    const build = Build.parse(buildJson);
    const s = specSummary(build, catalogGame)!;
    expect(s.spec.id).toBe("firewall");
    expect(s.points).toBe(165);
    for (const h of s.hubs) expect(h.used, h.name).toBeLessThanOrEqual(h.budget);
    expect(s.effects).toEqual(
      expect.arrayContaining([
        { stat: "assaultRifleDamage", value: 15 },
        { stat: "shotgunDamage", value: 15 },
        { stat: "pistolDamage", value: 15 },
      ]),
    );
    expect(build.weapon.attribute).toEqual({ stat: "accuracy", value: 12 });
    const cal = build.other.find((o) => o.calibrated)!;
    expect(cal.stats.find((s) => s.stat === "assaultRifleDamage")).toBeUndefined();
  });
});

describe("div2hub gear sets", () => {
  it("30 sets; Striker 2/3-piece bonus and 4-piece talent", () => {
    expect(catalogSets).toHaveLength(30);
    const s = catalogSets.find((x) => x.name === "Striker's Battlegear")!;
    expect(s.bonuses).toEqual([
      { pieces: 2, effects: [{ stat: "weaponHandling", value: 15 }] },
      { pieces: 3, effects: [{ stat: "rateOfFire", value: 15 }] },
      { pieces: 4, effects: [], talent: "Striker's Gamble" },
    ]);
    expect(catalogSets.find((x) => x.name === "True Patriot")!.bonuses[2].talent).toBe("Red, White and Blue");
  });

  it("a hand-written set (with stacking data) stays, the catalog set of the same name is not added", () => {
    const game = withCatalogSets(GameData.parse(gameJson), catalogSets);
    expect(game.gearSets).toHaveLength(30);
    const striker = game.gearSets.filter((s) => s.name === "Striker's Battlegear");
    expect(striker).toHaveLength(1);
    expect(striker[0].bonuses.some((b) => b.stacking)).toBe(true);
    const ids = [...game.gearSets, ...game.brands].map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("skills", () => {
  it("lists the 43 skill variants by name with their skill", () => {
    expect(catalogSkills).toHaveLength(43);
    expect(catalogSkills).toContainEqual({ name: "Bulwark Shield", skill: "Shield" });
  });
});
