import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import { catalogGame, catalogSchematics, protoMaxOf } from "./div2hub";
import { Build } from "./schema";
import { pickSchematic, removeSchematic, schematicFits, schematicOptions, schematicTips } from "./schematics";
import { aggregate } from "./stats";
import { survival } from "./survival";

const sample = Build.parse(buildJson);
const named = (n: string) => catalogSchematics.find((s) => s.name === n)!;
const piece = (slot: string, b = sample) => b.gear.find((g) => g.slot === slot)!;

describe("Schematic data", () => {
  it("27 Schematics that fit gear: 16 gear set, 9 brand set, 2 any Prototype item", () => {
    const count = (f: string) => catalogSchematics.filter((s) => s.fits === f).length;
    expect([catalogSchematics.length, count("gearSet"), count("brandSet"), count("prototype")]).toEqual([27, 16, 9, 2]);
  });

  it("Expertise from the cards: Payout 0, Blackjack 10, Mechanism 30", () => {
    expect([named("Payout"), named("Blackjack"), named("Mechanism")].map((s) => s.expertise)).toEqual([0, 10, 30]);
  });

  it("slot-only Schematics: one gear set slot each", () => {
    const slots = Object.fromEntries(catalogSchematics.filter((s) => s.slot).map((s) => [s.name, s.slot]));
    expect(slots).toEqual({ "Last Bastion": "chest", "Deep Pockets": "backpack", "Blight Ward": "mask", "Steady Grip": "gloves", "Ready Response": "holster", Tuner: "kneepads" });
  });

  it("Prototype maximum of gear attributes (div2hub proto_max): CHC 9, CHD 18, HSD 15, Weapon Handling 12", () => {
    expect(["criticalHitChance", "criticalHitDamage", "headshotDamage", "weaponHandling"].map((s) => protoMaxOf(s as never))).toEqual([9, 18, 15, 12]);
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
    const opts = schematicOptions(piece("kneepads"), named("Mechanism"), protoMaxOf);
    expect(opts.map((o) => o.attributes)).toContainEqual([{ stat: "headshotDamage", value: 15 }]);
    expect(opts.every((o) => o.schematic?.name === "Mechanism" && o.schematic.before?.[0].value === 14)).toBe(true);
  });

  it("Blackjack adds Critical Hit Damage 2.6 next to the existing attribute", () => {
    const [o] = schematicOptions(piece("kneepads"), named("Blackjack"), protoMaxOf);
    expect(o.attributes).toEqual(piece("kneepads").attributes);
    expect(o.schematic?.added).toEqual([{ stat: "criticalHitDamage", value: 2.6 }]);
  });

  it("Nimble on a one-attribute piece: one replace at most, the other is skipped", () => {
    const opts = schematicOptions(piece("kneepads"), named("Nimble"), protoMaxOf);
    expect(opts.map((o) => o.attributes)).toEqual(expect.arrayContaining([[{ stat: "weaponHandling", value: 12 }], [{ stat: "headshotDamage", value: 15 }]]));
    expect(opts.every((o) => o.attributes.length === 1)).toBe(true);
  });

  it("no replace creates a duplicate stat", () => {
    const two = { ...piece("kneepads"), attributes: [{ stat: "criticalHitChance" as const, value: 8 }, { stat: "criticalHitDamage" as const, value: 16 }] };
    for (const o of schematicOptions(two, named("Payout"), protoMaxOf)) expect(new Set(o.attributes.map((a) => a.stat)).size).toBe(o.attributes.length);
  });

  it("Ready Response: Swap Speed has no stat key; replacing into it drops the old line, the armor still adds, no crash", () => {
    const opts = schematicOptions(piece("holster"), named("Ready Response"), protoMaxOf);
    expect(opts.map((o) => o.attributes)).toContainEqual([]);
    expect(opts.map((o) => o.attributes)).toContainEqual(piece("holster").attributes);
    expect(opts.every((o) => o.schematic?.added.some((a) => a.stat === "armor" && a.value === 38250))).toBe(true);
  });

  it("Last Bastion's Armor 38,250 raises the armor total by 38,250 × Total Armor %", () => {
    const b = structuredClone(sample);
    const chest = b.gear.findIndex((g) => g.slot === "chest");
    const [skipReplace] = schematicOptions(b.gear[chest], named("Last Bastion"), protoMaxOf).filter((o) => o.attributes.length === b.gear[chest].attributes.length);
    const totalArmor = aggregate(b, catalogGame).totals.totalArmor ?? 0;
    const before = survival(b, catalogGame).armor;
    b.gear[chest] = skipReplace;
    expect(survival(b, catalogGame).armor - before).toBeCloseTo(38250 * (1 + totalArmor / 100), 6);
  });

  it("removeSchematic restores the attributes before it; without before it only drops the added lines", () => {
    const [o] = schematicOptions(piece("kneepads"), named("Nimble"), protoMaxOf).filter((x) => x.attributes[0].stat === "weaponHandling");
    expect(removeSchematic(o)).toEqual(piece("kneepads"));
    const typed = { ...piece("kneepads"), schematic: { name: "Blackjack", added: [{ stat: "criticalHitDamage" as const, value: 2.6 }] } };
    expect(removeSchematic(typed)).toEqual(piece("kneepads"));
  });
});

describe("Schematic tips", () => {
  const tips = schematicTips(sample, catalogGame, catalogSchematics, protoMaxOf);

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

  it("Apogee is never suggested for the chest (Critical Hit Chance 8.7 is above 80% of 9)", () => {
    const all = schematicTips(sample, catalogGame, catalogSchematics, protoMaxOf, 99);
    expect([...all.dps, ...all.toughness].some((t) => t.slot === "chest" && t.name === "Apogee")).toBe(false);
  });

  it("after Apply (the tip's piece in the build) that piece carries the Schematic and gets no more tips", () => {
    const t = tips.dps[0];
    const b = structuredClone(sample);
    b.gear[b.gear.findIndex((g) => g.slot === t.slot)] = t.piece;
    expect(schematicTips(b, catalogGame, catalogSchematics, protoMaxOf, 99).dps.some((x) => x.slot === t.slot)).toBe(false);
  });

  it("a piece that already carries a Schematic gets no tips; no Prototype piece, no tips", () => {
    const b = structuredClone(sample);
    for (const g of b.gear) if (g.rarity === "prototype") g.schematic = { name: "Blackjack", added: [] };
    expect(schematicTips(b, catalogGame, catalogSchematics, protoMaxOf)).toEqual({ dps: [], toughness: [] });
    const none = { ...sample, gear: sample.gear.filter((g) => g.rarity !== "prototype") };
    expect(schematicTips(none, catalogGame, catalogSchematics, protoMaxOf)).toEqual({ dps: [], toughness: [] });
  });
});

describe("picking a Schematic in the editor", () => {
  const kneepads = sample.gear.findIndex((g) => g.slot === "kneepads");

  it("applies as many effects as the piece allows: Blue Collar turns the one attribute into Protection from Elites 3", () => {
    expect(pickSchematic(sample, catalogGame, kneepads, named("Blue Collar"), protoMaxOf).attributes).toEqual([{ stat: "protectionFromElites", value: 3 }]);
  });

  it("among equally full applications the better one wins: Nimble gives Headshot Damage 15, not Weapon Handling 12, on the kneepads", () => {
    expect(pickSchematic(sample, catalogGame, kneepads, named("Nimble"), protoMaxOf).attributes).toEqual([{ stat: "headshotDamage", value: 15 }]);
  });

  it("a second pick starts from the piece before the first one", () => {
    const b = structuredClone(sample);
    b.gear[kneepads] = pickSchematic(b, catalogGame, kneepads, named("Blue Collar"), protoMaxOf);
    const again = pickSchematic(b, catalogGame, kneepads, named("Mechanism"), protoMaxOf);
    expect(again.attributes).toEqual([{ stat: "headshotDamage", value: 15 }]);
    expect(again.schematic).toMatchObject({ name: "Mechanism", before: sample.gear[kneepads].attributes });
  });
});

describe("review fixes", () => {
  const at = (slot: string) => sample.gear.findIndex((g) => g.slot === slot);

  it("no application lowers a stat it keeps: a set below the current value and a replace into the same stat with less are not offered", () => {
    for (const g of sample.gear.filter((x) => x.rarity === "prototype"))
      for (const s of catalogSchematics.filter((x) => schematicFits(g, x)))
        for (const o of schematicOptions(g, s, protoMaxOf))
          for (const a of g.attributes) {
            const same = o.attributes.find((x) => x.stat === a.stat);
            if (same) expect(same.value, `${g.slot} ${s.name}`).toBeGreaterThanOrEqual(a.value);
          }
  });

  it("the pick never lowers a value: Apogee leaves the chest's Critical Hit Chance 8.7, Payout the mask's Critical Hit Damage 16.9", () => {
    expect(pickSchematic(sample, catalogGame, at("chest"), named("Apogee"), protoMaxOf).attributes).toEqual(piece("chest").attributes);
    expect(pickSchematic(sample, catalogGame, at("mask"), named("Payout"), protoMaxOf).attributes).toEqual(piece("mask").attributes);
  });

  it("a replace into a stat without a key drops the line worth least, not the first one", () => {
    const b = structuredClone(sample);
    b.gear[at("kneepads")].attributes = [{ stat: "criticalHitDamage", value: 16 }, { stat: "hazardProtection", value: 10 }];
    expect(pickSchematic(b, catalogGame, at("kneepads"), named("Tuner"), protoMaxOf).attributes).toEqual([{ stat: "criticalHitDamage", value: 16 }]);
  });

  it("before is a copy: editing an attribute after applying does not change what removing restores", () => {
    const [o] = schematicOptions(piece("kneepads"), named("Blackjack"), protoMaxOf);
    o.attributes[0].recalibrated = true;
    expect(o.schematic!.before).toEqual(piece("kneepads").attributes);
    expect(piece("kneepads").attributes[0].recalibrated).toBeUndefined();
  });
});
