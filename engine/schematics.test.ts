import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import { catalogGame, catalogSchematics, catalogWeapons, protoRangeOf, weaponProtoRangeOf } from "./div2hub";
import { dpsTotal } from "./dps";
import { Build } from "./schema";
import { markPrototype, pickSchematic, pickWeaponSchematic, removeSchematic, removeWeaponSchematic, schematicFits, schematicOptions, schematicTips, weaponSchematicFits, weaponSchematicOptions } from "./schematics";
import { aggregate } from "./stats";
import { survival } from "./survival";

// The sample build wears Payout on its kneepads; these tests start from the pieces as they were before any Schematic
const worn = Build.parse(buildJson);
const sample = { ...worn, gear: worn.gear.map(removeSchematic) };
const named = (n: string) => catalogSchematics.find((s) => s.name === n)!;
const piece = (slot: string, b = sample) => b.gear.find((g) => g.slot === slot)!;

describe("Schematic data", () => {
  it("57 Schematics: 30 weapon (16 any weapon, 2 per class × 7), 16 gear set, 9 brand set, 2 any Prototype item", () => {
    const count = (f: string) => catalogSchematics.filter((s) => s.fits === f).length;
    expect([catalogSchematics.length, count("weapon"), count("gearSet"), count("brandSet"), count("prototype")]).toEqual([57, 30, 16, 9, 2]);
    const perClass = (t?: string) => catalogSchematics.filter((s) => s.fits === "weapon" && s.weaponType === t).length;
    expect(perClass()).toBe(16);
    expect(["AR", "SMG", "LMG", "MMR", "Rifle", "Shotgun", "Pistol"].map(perClass)).toEqual([2, 2, 2, 2, 2, 2, 2]);
    expect(catalogSchematics.every((s) => s.fits === "weapon" || !s.weaponType)).toBe(true);
  });

  it("weapon Schematic Expertise from the cards: Birder 0, Rifleman 10, Braincase 30; Braincase adds Headshot Damage 18 as one line", () => {
    expect([named("Birder"), named("Rifleman"), named("Braincase")].map((s) => s.expertise)).toEqual([0, 10, 30]);
    expect(named("Braincase").effects).toEqual([{ kind: "add", stat: "headshotDamage", label: "Headshot Damage", value: 18 }]);
  });

  it("weapon Prototype ranges (div2hub weapon-minor): CHC 9.5 to 14.5, CHD 10 to 15, Stability 12 to 18, Rate of Fire 5 to 7.5", () => {
    expect(["criticalHitChance", "criticalHitDamage", "stability", "rateOfFire"].map((s) => weaponProtoRangeOf(s as never))).toEqual([{ min: 9.5, max: 14.5 }, { min: 10, max: 15 }, { min: 12, max: 18 }, { min: 5, max: 7.5 }]);
    expect(weaponProtoRangeOf("weaponDamage")).toBeUndefined();
  });

  it("Health Damage on a Prototype weapon runs 9.5 to 14.5: Rocksteady's 70% on 12.0 gives 13.0, as the ProtoLab preview of a Px4 Storm Type T showed", () => {
    expect(weaponProtoRangeOf("healthDamage")).toEqual({ min: 9.5, max: 14.5 });
    const px4 = { ...catalogWeapons.find((c) => c.weapon.name === "Px4 Storm Type T")!.weapon, prototype: true, attribute: { stat: "healthDamage" as const, value: 12 } };
    expect(new Set(weaponSchematicOptions(px4, named("Rocksteady"), weaponProtoRangeOf).map((o) => o.attribute!.value))).toEqual(new Set([12, 13]));
  });

  it("a weapon Schematic's added lines count in the totals", () => {
    const b = structuredClone(sample);
    const before = aggregate(b, catalogGame).totals.rateOfFire ?? 0;
    b.weapon.schematic = { name: "Spitfire", added: [{ stat: "rateOfFire", value: 2.5 }] };
    expect((aggregate(b, catalogGame).totals.rateOfFire ?? 0) - before).toBeCloseTo(2.5, 9);
  });

  it("no weapon Schematic fits a gear piece, also not a Prototype brand piece", () => {
    const brand = { ...piece("gloves"), rarity: "prototype" as const };
    expect(brand.brand).toBeTruthy();
    for (const g of [brand, piece("kneepads")]) expect(catalogSchematics.filter((s) => schematicFits(g, s)).map((s) => s.fits)).not.toContain("weapon");
  });

  it("Expertise from the cards: Payout 0, Blackjack 10, Mechanism 30", () => {
    expect([named("Payout"), named("Blackjack"), named("Mechanism")].map((s) => s.expertise)).toEqual([0, 10, 30]);
  });

  it("slot-only Schematics: one gear set slot each", () => {
    const slots = Object.fromEntries(catalogSchematics.filter((s) => s.slot).map((s) => [s.name, s.slot]));
    expect(slots).toEqual({ "Last Bastion": "chest", "Deep Pockets": "backpack", "Blight Ward": "mask", "Steady Grip": "gloves", "Ready Response": "holster", Tuner: "kneepads" });
  });

  it("Prototype range of gear attributes (div2hub range_max to proto_max): CHC 6 to 9, CHD 12 to 18, HSD 10 to 15, Weapon Handling 8 to 12", () => {
    const range = (s: string) => protoRangeOf(s as never);
    expect(["criticalHitChance", "criticalHitDamage", "headshotDamage", "weaponHandling"].map(range)).toEqual([{ min: 6, max: 9 }, { min: 12, max: 18 }, { min: 10, max: 15 }, { min: 8, max: 12 }]);
    expect(range("weaponDamage")).toBeUndefined();
  });

  it("a Schematic's added stats count in the totals", () => {
    const b = structuredClone(sample);
    const before = aggregate(b, catalogGame).totals.criticalHitDamage!;
    b.gear.find((g) => g.slot === "kneepads")!.schematic = { name: "Blackjack", added: [{ stat: "criticalHitDamage", value: 2.6 }] };
    expect(aggregate(b, catalogGame).totals.criticalHitDamage! - before).toBeCloseTo(2.6, 9);
  });
});

describe("applying a Schematic", () => {
  it("only gear set and any-Prototype Schematics fit the Striker pieces; none fits Tassar or Memento", () => {
    const fit = (slot: string) => catalogSchematics.filter((s) => schematicFits(piece(slot), s)).map((s) => s.fits);
    expect(new Set(fit("kneepads"))).toEqual(new Set(["gearSet", "prototype"]));
    expect(fit("gloves")).toEqual([]);
    expect(fit("backpack")).toEqual([]);
    // slot-only: Tuner on the kneepads, Last Bastion not
    expect(schematicFits(piece("kneepads"), named("Tuner"))).toBe(true);
    expect(schematicFits(piece("kneepads"), named("Last Bastion"))).toBe(false);
  });

  it("Mechanism on the kneepads sets Headshot Damage 14.0 to the Prototype maximum 15.0", () => {
    const opts = schematicOptions(piece("kneepads"), named("Mechanism"), protoRangeOf);
    expect(opts.map((o) => o.attributes)).toContainEqual([{ stat: "headshotDamage", value: 15 }]);
    expect(opts.every((o) => o.schematic?.name === "Mechanism" && o.schematic.before?.[0].value === 14)).toBe(true);
  });

  it("set is a place in the Prototype range: Apogee 80% on Critical Hit Chance gives 8.4 (6 to 9), not 7.2", () => {
    const low = { ...piece("kneepads"), attributes: [{ stat: "criticalHitChance" as const, value: 6 }] };
    expect(schematicOptions(low, named("Apogee"), protoRangeOf).map((o) => o.attributes)).toContainEqual([{ stat: "criticalHitChance", value: 8.4 }]);
  });

  it("Blue Collar's 80% on a Headshot Damage 12 roll gives 14 (10 to 15)", () => {
    const two = { ...piece("kneepads"), attributes: [{ stat: "criticalHitChance" as const, value: 6 }, { stat: "headshotDamage" as const, value: 12 }] };
    expect(schematicOptions(two, named("Blue Collar"), protoRangeOf).map((o) => o.attributes)).toContainEqual([{ stat: "protectionFromElites", value: 3 }, { stat: "headshotDamage", value: 14 }]);
  });

  it("Blackjack adds Critical Hit Damage 2.6 next to the existing attribute", () => {
    const [o] = schematicOptions(piece("kneepads"), named("Blackjack"), protoRangeOf);
    expect(o.attributes).toEqual(piece("kneepads").attributes);
    expect(o.schematic?.added).toEqual([{ stat: "criticalHitDamage", value: 2.6 }]);
  });

  it("Nimble on a one-attribute piece: one replace at most, the other is skipped", () => {
    const opts = schematicOptions(piece("kneepads"), named("Nimble"), protoRangeOf);
    expect(opts.map((o) => o.attributes)).toEqual(expect.arrayContaining([[{ stat: "weaponHandling", value: 12 }], [{ stat: "headshotDamage", value: 15 }]]));
    expect(opts.every((o) => o.attributes.length === 1)).toBe(true);
  });

  it("no replace creates a duplicate stat", () => {
    const two = { ...piece("kneepads"), attributes: [{ stat: "criticalHitChance" as const, value: 8 }, { stat: "criticalHitDamage" as const, value: 16 }] };
    for (const o of schematicOptions(two, named("Payout"), protoRangeOf)) expect(new Set(o.attributes.map((a) => a.stat)).size).toBe(o.attributes.length);
  });

  it("Ready Response: Swap Speed has no stat key; replacing into it drops the old line, the armor still adds, no crash", () => {
    const opts = schematicOptions(piece("holster"), named("Ready Response"), protoRangeOf);
    expect(opts.map((o) => o.attributes)).toContainEqual([]);
    expect(opts.map((o) => o.attributes)).toContainEqual(piece("holster").attributes);
    expect(opts.every((o) => o.schematic?.added.some((a) => a.stat === "armor" && a.value === 38250))).toBe(true);
  });

  it("Last Bastion's Armor 38,250 raises the armor total by 38,250 × Total Armor %", () => {
    const b = structuredClone(sample);
    const chest = b.gear.findIndex((g) => g.slot === "chest");
    const [skipReplace] = schematicOptions(b.gear[chest], named("Last Bastion"), protoRangeOf).filter((o) => o.attributes.length === b.gear[chest].attributes.length);
    const totalArmor = aggregate(b, catalogGame).totals.totalArmor ?? 0;
    const before = survival(b, catalogGame).armor;
    b.gear[chest] = skipReplace;
    expect(survival(b, catalogGame).armor - before).toBeCloseTo(38250 * (1 + totalArmor / 100), 6);
  });

  it("removeSchematic restores the attributes before it; without before it only drops the added lines", () => {
    const [o] = schematicOptions(piece("kneepads"), named("Nimble"), protoRangeOf).filter((x) => x.attributes[0].stat === "weaponHandling");
    expect(removeSchematic(o)).toEqual(piece("kneepads"));
    const typed = { ...piece("kneepads"), schematic: { name: "Blackjack", added: [{ stat: "criticalHitDamage" as const, value: 2.6 }] } };
    expect(removeSchematic(typed)).toEqual(piece("kneepads"));
  });
});

describe("Schematic tips", () => {
  it("the sample build's kneepads carry Payout (Critical Hit Damage 9.0 for Headshot Damage 14.0) and get no second Schematic", () => {
    const kneepads = worn.gear.find((g) => g.slot === "kneepads")!;
    expect(kneepads).toEqual(schematicOptions(piece("kneepads"), named("Payout"), protoRangeOf).find((o) => o.attributes[0].stat === "criticalHitDamage"));
    const all = schematicTips(worn, catalogGame, catalogSchematics, protoRangeOf, 99);
    expect([...all.dps, ...all.toughness].some((t) => t.slot === "kneepads")).toBe(false);
  });

  const tips = schematicTips(sample, catalogGame, catalogSchematics, protoRangeOf);

  it("tips are gains on the four Striker pieces, best first, at most 3 per list", () => {
    for (const [list, key] of [[tips.dps, "dps"], [tips.toughness, "toughness"]] as const) {
      expect(list.length).toBeGreaterThan(0);
      expect(list.length).toBeLessThanOrEqual(3);
      expect(list.every((t) => ["mask", "chest", "holster", "kneepads"].includes(t.slot))).toBe(true);
      const gains = list.map((t) => t[key]);
      expect(gains).toEqual([...gains].sort((a, b) => b - a));
      expect(gains.every((g) => g > 0.05)).toBe(true);
    }
  });

  it("Apogee is never suggested for the chest (Critical Hit Chance 8.7 is above 8.4, 80% of the way from 6 to 9)", () => {
    const all = schematicTips(sample, catalogGame, catalogSchematics, protoRangeOf, 99);
    expect([...all.dps, ...all.toughness].some((t) => t.slot === "chest" && t.name === "Apogee")).toBe(false);
  });

  it("after Apply (the tip's piece in the build) that piece carries the Schematic and gets no more tips", () => {
    const t = tips.dps[0];
    const b = structuredClone(sample);
    if (t.slot !== "weapon") b.gear[b.gear.findIndex((g) => g.slot === t.slot)] = t.piece;
    expect(schematicTips(b, catalogGame, catalogSchematics, protoRangeOf, 99).dps.some((x) => x.slot === t.slot)).toBe(false);
  });

  it("a piece that already carries a Schematic gets no tips; no Prototype piece, no tips", () => {
    const b = structuredClone(sample);
    for (const g of b.gear) if (g.rarity === "prototype") g.schematic = { name: "Blackjack", added: [] };
    expect(schematicTips(b, catalogGame, catalogSchematics, protoRangeOf)).toEqual({ dps: [], toughness: [] });
    const none = { ...sample, gear: sample.gear.filter((g) => g.rarity !== "prototype") };
    expect(schematicTips(none, catalogGame, catalogSchematics, protoRangeOf)).toEqual({ dps: [], toughness: [] });
  });
});

describe("picking a Schematic in the editor", () => {
  const kneepads = sample.gear.findIndex((g) => g.slot === "kneepads");

  it("applies as many effects as the piece allows: Blue Collar turns the one attribute into Protection from Elites 3", () => {
    expect(pickSchematic(sample, catalogGame, kneepads, named("Blue Collar"), protoRangeOf).attributes).toEqual([{ stat: "protectionFromElites", value: 3 }]);
  });

  it("among equally full applications the better one wins: Nimble gives Headshot Damage 15, not Weapon Handling 12, on the kneepads", () => {
    expect(pickSchematic(sample, catalogGame, kneepads, named("Nimble"), protoRangeOf).attributes).toEqual([{ stat: "headshotDamage", value: 15 }]);
  });

  it("a second pick starts from the piece before the first one", () => {
    const b = structuredClone(sample);
    b.gear[kneepads] = pickSchematic(b, catalogGame, kneepads, named("Blue Collar"), protoRangeOf);
    const again = pickSchematic(b, catalogGame, kneepads, named("Mechanism"), protoRangeOf);
    expect(again.attributes).toEqual([{ stat: "headshotDamage", value: 15 }]);
    expect(again.schematic).toMatchObject({ name: "Mechanism", before: sample.gear[kneepads].attributes });
  });
});

describe("review fixes", () => {
  const at = (slot: string) => sample.gear.findIndex((g) => g.slot === slot);

  it("no application lowers a stat it keeps: a set below the current value and a replace into the same stat with less are not offered", () => {
    for (const g of sample.gear.filter((x) => x.rarity === "prototype"))
      for (const s of catalogSchematics.filter((x) => schematicFits(g, x)))
        for (const o of schematicOptions(g, s, protoRangeOf))
          for (const a of g.attributes) {
            const same = o.attributes.find((x) => x.stat === a.stat);
            if (same) expect(same.value, `${g.slot} ${s.name}`).toBeGreaterThanOrEqual(a.value);
          }
  });

  it("the pick never lowers a value: Apogee leaves the chest's Critical Hit Chance 8.7, Payout the mask's Critical Hit Damage 16.9", () => {
    expect(pickSchematic(sample, catalogGame, at("chest"), named("Apogee"), protoRangeOf).attributes).toEqual(piece("chest").attributes);
    expect(pickSchematic(sample, catalogGame, at("mask"), named("Payout"), protoRangeOf).attributes).toEqual(piece("mask").attributes);
  });

  it("a replace into a stat without a key drops the line worth least, not the first one", () => {
    const b = structuredClone(sample);
    b.gear[at("kneepads")].attributes = [{ stat: "criticalHitDamage", value: 16 }, { stat: "hazardProtection", value: 10 }];
    expect(pickSchematic(b, catalogGame, at("kneepads"), named("Tuner"), protoRangeOf).attributes).toEqual([{ stat: "criticalHitDamage", value: 16 }]);
  });

  it("before is a copy: editing an attribute after applying does not change what removing restores", () => {
    const [o] = schematicOptions(piece("kneepads"), named("Blackjack"), protoRangeOf);
    o.attributes[0].recalibrated = true;
    expect(o.schematic!.before).toEqual(piece("kneepads").attributes);
    expect(piece("kneepads").attributes[0].recalibrated).toBeUndefined();
  });
});

describe("Schematics on a Prototype weapon", () => {
  type W = Build["weapon"];
  const ar = catalogWeapons.find((c) => c.weapon.name === "Police M4")!.weapon;
  // the sample build with a Prototype assault rifle whose third attribute is Stability 13
  const armed = (over: Partial<W> = {}): Build => ({ ...structuredClone(sample), weapon: { ...structuredClone(ar), prototype: true, attribute: { stat: "stability", value: 13 }, ...over } });
  const proto = armed();
  const options = (w: W, name: string) => weaponSchematicOptions(w, named(name), weaponProtoRangeOf);
  const bare = (() => {
    const { attribute, ...rest } = proto.weapon;
    return rest;
  })();

  it("fits: any-weapon and AR Schematics and Apogee/Mechanism; not LMG ones, not gear ones; nothing without the Prototype flag", () => {
    const fit = catalogSchematics.filter((s) => weaponSchematicFits(proto.weapon, s));
    expect(fit.length).toBe(16 + 2 + 2);
    expect(new Set(fit.map((s) => s.fits))).toEqual(new Set(["weapon", "prototype"]));
    expect(fit.map((s) => s.name)).toEqual(expect.arrayContaining(["Bountiful Assault", "Swift Assault", "Apogee", "Mechanism"]));
    expect(fit.some((s) => s.weaponType && s.weaponType !== "AR")).toBe(false);
    expect(catalogSchematics.some((s) => weaponSchematicFits({ ...proto.weapon, prototype: false }, s))).toBe(false);
    expect(catalogSchematics.some((s) => weaponSchematicFits(sample.weapon, s))).toBe(false);
  });

  it("Braincase adds Headshot Damage 18 and leaves the attribute; DPS rises", () => {
    const [o, ...more] = options(proto.weapon, "Braincase");
    expect(more).toEqual([]);
    expect(o.attribute).toEqual(proto.weapon.attribute);
    expect(o.schematic).toEqual({ name: "Braincase", added: [{ stat: "headshotDamage", value: 18 }], before: [{ stat: "stability", value: 13 }] });
    expect(dpsTotal({ ...proto, weapon: o }, catalogGame)).toBeGreaterThan(dpsTotal(proto, catalogGame));
  });

  it("Birder turns the third attribute into Critical Hit Chance 7.0; Rocksteady's 70% puts Stability 13 at 16.2 (12 to 18), once: the second effect has no line left", () => {
    expect(options(proto.weapon, "Birder").map((o) => o.attribute)).toContainEqual({ stat: "criticalHitChance", value: 7 });
    expect(new Set(options(proto.weapon, "Rocksteady").map((o) => o.attribute!.value))).toEqual(new Set([13, 16.2]));
    // the cores are never touched
    for (const s of catalogSchematics.filter((x) => weaponSchematicFits(proto.weapon, x)))
      for (const o of weaponSchematicOptions(proto.weapon, s, weaponProtoRangeOf)) expect(o.coreAttrs, s.name).toEqual(proto.weapon.coreAttrs);
  });

  it("a fixed third attribute (named weapon) is not replaced or set; adds still apply", () => {
    const w = armed({ attribute: { stat: "headshotDamage", value: 10, fixed: true } }).weapon;
    for (const name of ["Birder", "Mechanism", "Castigation"]) expect(options(w, name).every((o) => o.attribute === w.attribute || JSON.stringify(o.attribute) === JSON.stringify(w.attribute)), name).toBe(true);
    expect(options(w, "Castigation").every((o) => o.schematic!.added.some((a) => a.stat === "armorDamage" && a.value === 5))).toBe(true);
  });

  it("DTOC on a Prototype weapon runs 10 to 15: Rocksteady's 70% on 14 gives 13.5, never taken (the Pyromaniac preview)", () => {
    expect(weaponProtoRangeOf("outOfCoverDamage")).toEqual({ min: 10, max: 15 });
    const w = armed({ attribute: { stat: "outOfCoverDamage", value: 14 } }).weapon;
    expect(options(w, "Rocksteady").map((o) => o.attribute)).toEqual([w.attribute]);
    expect(new Set(options({ ...w, attribute: { stat: "outOfCoverDamage", value: 11 } }, "Rocksteady").map((o) => o.attribute!.value))).toEqual(new Set([11, 13.5]));
  });

  it("Exposure adds DTOC 7; Castigation's replace keeps a line, DTOC 12", () => {
    expect(options(proto.weapon, "Exposure")[0].schematic!.added).toEqual([{ stat: "outOfCoverDamage", value: 7 }]);
    expect(options(proto.weapon, "Castigation").map((o) => o.attribute)).toContainEqual({ stat: "outOfCoverDamage", value: 12 });
    expect(options(proto.weapon, "Castigation").every((o) => !!o.attribute)).toBe(true);
  });

  it("a weapon with DTOC 14: Snipe Hunt is a tip only while its Critical Hit Damage 8 beats the DTOC it removes", () => {
    const tipsAt = (share: number) => {
      const b = armed({ attribute: { stat: "outOfCoverDamage", value: 14 } });
      b.assumptions.outOfCoverShare = share;
      return schematicTips(b, catalogGame, catalogSchematics, protoRangeOf, 99, weaponProtoRangeOf).dps.filter((t) => t.slot === "weapon").map((t) => t.name);
    };
    // the tip's gain is the model with the line swapped
    const b = armed({ attribute: { stat: "outOfCoverDamage", value: 14 } });
    b.assumptions.outOfCoverShare = 0;
    const tip = schematicTips(b, catalogGame, catalogSchematics, protoRangeOf, 99, weaponProtoRangeOf).dps.find((t) => t.name === "Snipe Hunt")!;
    const swapped = dpsTotal({ ...b, weapon: { ...b.weapon, attribute: { stat: "criticalHitDamage", value: 8 } } }, catalogGame);
    expect(tip.dps).toBeCloseTo((swapped / dpsTotal(b, catalogGame) - 1) * 100, 6);
    expect(tipsAt(0)).toContain("Snipe Hunt");
    expect(tipsAt(100)).not.toContain("Snipe Hunt");
    // an add never costs the line: Exposure is a tip once DTOC counts
    expect(tipsAt(100)).toContain("Exposure");
    expect(tipsAt(0)).not.toContain("Exposure");
  });

  it("a replace never turns the third attribute into the class's own core stat: Castigation on an LMG, Snipe Hunt on a Rifle, Birder on an SMG", () => {
    const of = (type: W["type"]) => ({ ...structuredClone(catalogWeapons.find((c) => c.weapon.type === type && c.rarity === "highEnd")!.weapon), prototype: true, attribute: { stat: "stability" as const, value: 13 } });
    for (const [type, name, stat] of [["LMG", "Castigation", "outOfCoverDamage"], ["Rifle", "Snipe Hunt", "criticalHitDamage"], ["SMG", "Birder", "criticalHitChance"]] as const) {
      const opts = options(of(type), name);
      expect(opts.length, name).toBeGreaterThan(0);
      expect(opts.some((o) => o.attribute?.stat === stat), name).toBe(false);
    }
    // the add half of Castigation still applies on the LMG, and an assault rifle may take the replace
    expect(options(of("LMG"), "Castigation").every((o) => o.schematic!.added.some((a) => a.stat === "armorDamage"))).toBe(true);
    expect(options(of("AR"), "Castigation").some((o) => o.attribute?.stat === "outOfCoverDamage")).toBe(true);
    // a line that already is the core stat (an older save) is left as it is, and may still be raised
    const old = { ...of("LMG"), attribute: { stat: "outOfCoverDamage" as const, value: 10 } };
    expect(new Set(options(old, "Mechanism").map((o) => o.attribute!.value))).toEqual(new Set([10, 15]));
  });

  it("no third attribute: Tilt applies nothing, Spitfire still adds", () => {
    const tilt = options(bare, "Tilt");
    expect(tilt.length).toBe(1);
    expect(tilt[0].attribute).toBeUndefined();
    expect(tilt[0].schematic).toEqual({ name: "Tilt", added: [], before: [] });
    expect(options(bare, "Spitfire")[0].schematic!.added).toEqual([{ stat: "rateOfFire", value: 2.5 }]);
  });

  it("tips include the weapon, best first, and skip a weapon that already has a Schematic", () => {
    const tips = schematicTips(proto, catalogGame, catalogSchematics, protoRangeOf, 99, weaponProtoRangeOf);
    const onWeapon = tips.dps.filter((t) => t.slot === "weapon");
    expect(onWeapon.length).toBeGreaterThan(0);
    expect(tips.dps.map((t) => t.dps)).toEqual([...tips.dps.map((t) => t.dps)].sort((a, b) => b - a));
    for (const t of onWeapon) expect(t.slot === "weapon" && t.weapon.schematic?.name).toBe(t.name);
    const top = onWeapon[0];
    const after = schematicTips({ ...proto, weapon: top.slot === "weapon" ? top.weapon : proto.weapon }, catalogGame, catalogSchematics, protoRangeOf, 99, weaponProtoRangeOf);
    expect([...after.dps, ...after.toughness].some((t) => t.slot === "weapon")).toBe(false);
    // the sample build's weapon is not Prototype: no weapon tips
    const plain = schematicTips(sample, catalogGame, catalogSchematics, protoRangeOf, 99, weaponProtoRangeOf);
    expect([...plain.dps, ...plain.toughness].some((t) => t.slot === "weapon")).toBe(false);
  });

  it("removeWeaponSchematic restores the attribute, also a dropped one; without before it only drops the added lines", () => {
    const birder = options(proto.weapon, "Birder").find((o) => o.attribute?.stat === "criticalHitChance")!;
    expect(removeWeaponSchematic(birder)).toEqual(proto.weapon);
    // a replace into a stat without a key (Swap Speed): the line goes
    const keyless = { name: "Made up", fits: "weapon" as const, expertise: 0, effects: [{ kind: "replace" as const, stat: null, label: "Swap Speed", value: 5 }] };
    const dropped = weaponSchematicOptions(proto.weapon, keyless, weaponProtoRangeOf).find((o) => !o.attribute)!;
    expect("attribute" in dropped).toBe(false);
    expect(removeWeaponSchematic(dropped)).toEqual(proto.weapon);
    expect(removeWeaponSchematic({ ...bare, schematic: { name: "Tilt", added: [], before: [] } })).toEqual(bare);
    expect(removeWeaponSchematic({ ...proto.weapon, schematic: { name: "Spitfire", added: [{ stat: "rateOfFire", value: 2.5 }] } })).toEqual(proto.weapon);
  });

  it("the pick takes as many effects as it can and never lowers a value", () => {
    const pick = (b: Build, name: string) => pickWeaponSchematic(b, catalogGame, named(name), weaponProtoRangeOf);
    expect(pick(proto, "Birder").attribute).toEqual({ stat: "criticalHitChance", value: 7 });
    expect(pick(armed({ attribute: { stat: "criticalHitChance", value: 9.5 } }), "Birder").attribute).toEqual({ stat: "criticalHitChance", value: 9.5 });
    expect(pick(armed({ attribute: { stat: "stability", value: 17 } }), "Rocksteady").attribute).toEqual({ stat: "stability", value: 17 });
    // a second pick starts from the weapon before the first one
    const again = pick({ ...proto, weapon: pick(proto, "Birder") }, "Mechanism");
    expect(again.attribute).toEqual({ stat: "stability", value: 18 });
    expect(again.schematic).toMatchObject({ name: "Mechanism", before: [{ stat: "stability", value: 13 }] });
  });

  it("ticking Prototype on a named weapon saved before the catalog marked its own third attribute: the line is fixed again", () => {
    const catalog = catalogWeapons.map((c) => c.weapon);
    const { attribute, ...maxim } = catalog.find((w) => w.name === "Maxim 9")!;
    const old = { ...maxim, attribute: { stat: attribute!.stat, value: attribute!.value } };
    const marked = markPrototype(old, catalog);
    expect(marked.prototype).toBe(true);
    expect(marked.attribute).toEqual({ stat: "headshotDamage", value: 9, fixed: true });
    expect(options(marked, "Birder").map((o) => o.attribute)).toEqual([marked.attribute]);
    // a line the player picked, and a weapon the catalog does not know, stay free
    expect(markPrototype({ ...old, attribute: { stat: "stability", value: 12 } }, catalog).attribute).toEqual({ stat: "stability", value: 12 });
    expect(markPrototype(proto.weapon, catalog).attribute).toEqual({ stat: "stability", value: 13 });
    expect(markPrototype({ ...old, name: "My pistol" }, catalog).attribute).toEqual(old.attribute);
    expect(markPrototype(bare, catalog)).toEqual({ ...bare, prototype: true });
  });
});
