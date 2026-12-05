import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import { Build } from "./schema";
import { aggregate } from "./stats";
import { catalogGame, catalogWeapons } from "./div2hub";
import { decodeBuild, encodeBuild, mergeBuilds, parseSavedBuilds } from "./share";

const build = Build.parse(buildJson);

// Before the weapon carried its base headshot damage, the sample kept it as a row under Sources; links and saved builds made then still do
describe("an old build with the base headshot row", () => {
  const row = { source: "St. Elmo's base Headshot Damage (div2hub hsd column; matches the stat screen Breakdown total)", verified: true, stats: [{ stat: "headshotDamage" as const, value: 55 }] };
  const old: Build = { ...build, weapon: { ...build.weapon, coreAttrs: build.weapon.coreAttrs.filter((a) => a.stat !== "headshotDamage") }, other: [...build.other, row] };
  const hsd = (b: Build) => aggregate(b, catalogGame).totals.headshotDamage;

  it("the row moves onto the weapon when a link or the saved list is read; the total stays", () => {
    const fromLink = decodeBuild(encodeBuild(old))!;
    const [fromList] = parseSavedBuilds(JSON.stringify([old]));
    for (const b of [fromLink, fromList]) {
      expect(b.other.map((o) => o.source)).toEqual(build.other.map((o) => o.source));
      expect(b.weapon.coreAttrs).toContainEqual({ stat: "headshotDamage", value: 55 });
      expect(hsd(b)).toBeCloseTo(83.2, 5);
    }
  });

  it("the row is dropped when the weapon already has its own base value, so it is not counted twice", () => {
    const rifle = catalogWeapons.find((c) => c.weapon.type === "Rifle" && c.rarity === "highEnd")!.weapon;
    const swapped = decodeBuild(encodeBuild({ ...old, weapon: rifle }))!;
    expect(swapped.other.some((o) => o.source.includes("base Headshot Damage"))).toBe(false);
    expect(hsd(swapped)).toBeCloseTo(83.2 - 55 + 80, 5);
  });

  it("a build without the row comes back as it is", () => {
    expect(decodeBuild(encodeBuild(build))).toEqual(build);
  });
});

// The season event's bonuses used to sit in a "Calibration" row; links and saved builds made then still carry it
describe("an old build with the Calibration row", () => {
  const row = { source: "Calibration (the part the stat screen Breakdown does not list)", calibrated: true, stats: [{ stat: "criticalHitChance" as const, value: 25 }, { stat: "criticalHitDamage" as const, value: 50 }, { stat: "reloadSpeed" as const, value: 25 }, { stat: "magazineSizePercent" as const, value: 25 }] };
  const { events, ...before } = build.assumptions;
  const old: Build = { ...build, assumptions: before, other: [...build.other, row] };
  const totals = (b: Build) => aggregate(b, catalogGame).totals;

  it("comes back with the event on, the row gone and the same totals, from a link and from the saved list", () => {
    expect(totals(old)).toEqual(totals(build));
    const fromLink = decodeBuild(encodeBuild(old), catalogGame.events)!;
    const [fromList] = parseSavedBuilds(JSON.stringify([old]), catalogGame.events);
    for (const b of [fromLink, fromList]) {
      expect(b.assumptions.events).toEqual(["redline-overdrive"]);
      expect(b.other.map((o) => o.source)).toEqual(build.other.map((o) => o.source));
      expect(totals(b)).toEqual(totals(build));
    }
    // read again, it stays as it is
    expect(decodeBuild(encodeBuild(fromLink), catalogGame.events)).toEqual(fromLink);
  });

  it("a row with other numbers, or without the calibrated mark, is left alone; the row next to the event already on is counted once", () => {
    const other: Build = { ...old, other: [...build.other, { ...row, stats: [...row.stats.slice(0, 3), { stat: "magazineSizePercent" as const, value: 20 }] }] };
    expect(decodeBuild(encodeBuild(other), catalogGame.events)).toEqual(other);
    const unmarked: Build = { ...old, other: [...build.other, { source: "mine", stats: row.stats }] };
    expect(decodeBuild(encodeBuild(unmarked), catalogGame.events)).toEqual(unmarked);
    const both: Build = { ...build, other: [...build.other, row] };
    const read = decodeBuild(encodeBuild(both), catalogGame.events)!;
    expect(read.assumptions.events).toEqual(["redline-overdrive"]);
    expect(totals(read)).toEqual(totals(build));
    // without the event list (an older caller) nothing is converted and nothing fails
    expect(decodeBuild(encodeBuild(old))).toEqual(old);
  });
});

describe("an old build with an augment value of 0", () => {
  it("drops the 0 so the level table gives the value: the old editor saved 0 when a type was picked, and no augment is 0 at any level", () => {
    const b = Build.parse(buildJson);
    b.gear[0].augment = { id: "paradox", level: 1, value: 0 };
    const back = decodeBuild(encodeBuild(b))!;
    expect(back.gear[0].augment).toEqual({ id: "paradox", level: 1 });
    // a value read in game stays
    expect(decodeBuild(encodeBuild(Build.parse(buildJson)))!.gear[0].augment).toEqual({ id: "paradox", level: 1, value: 1.5 });
  });
});

describe("link code", () => {
  it("encode, decode: the same build comes back (including Turkish letters and –)", () => {
    const b = { ...build, name: "Şükrü'nün çanta – denemesi" };
    expect(decodeBuild(encodeBuild(b))).toEqual(b);
  });

  it("an old build without the fixed field decodes and re-encodes unchanged", () => {
    expect(JSON.stringify(buildJson)).not.toContain('"fixed"');
    expect(decodeBuild(encodeBuild(build))).toEqual(build);
  });

  it("a build with a Schematic on a piece round-trips; one without the field still decodes", () => {
    const none = { ...build, gear: build.gear.map(({ schematic, ...g }) => g) };
    expect(decodeBuild(encodeBuild(none))).toEqual(none);
    const b = structuredClone(build);
    b.gear[0].schematic = { name: "Blackjack", added: [{ stat: "criticalHitDamage", value: 2.6 }], before: [...b.gear[0].attributes] };
    expect(decodeBuild(encodeBuild(b))).toEqual(b);
  });

  it("a Prototype weapon with a Schematic round-trips; the sample build has neither field", () => {
    expect(JSON.stringify(buildJson.weapon)).not.toMatch(/"prototype"|"schematic"/);
    const b = structuredClone(build);
    b.weapon.prototype = true;
    b.weapon.attribute = { stat: "criticalHitChance", value: 7 };
    b.weapon.schematic = { name: "Birder", added: [], before: [{ stat: "stability", value: 13 }] };
    expect(decodeBuild(encodeBuild(b))).toEqual(b);
  });

  it("a piece and a weapon with a talent Schematic round-trip; the sample build has no talentBefore", () => {
    expect(JSON.stringify(buildJson)).not.toContain('"talentBefore"');
    const b = structuredClone(build);
    b.gear[1] = { ...b.gear[1], talent: "Obliterate", schematic: { name: "Obliterate", added: [], talentBefore: "Glass Cannon" } };
    b.weapon = { ...b.weapon, prototype: true, talent: "Measured", schematic: { name: "Measured", added: [], talentBefore: "Fast Hands" } };
    expect(decodeBuild(encodeBuild(b))).toEqual(b);
  });

  it("hits taken per second round-trips; the sample build has no such field", () => {
    expect("hitsPerSecond" in build.assumptions).toBe(false);
    const b = { ...build, assumptions: { ...build.assumptions, hitsPerSecond: 2.5 } };
    expect(decodeBuild(encodeBuild(b))).toEqual(b);
  });

  it("the out-of-cover share round-trips; the sample build has no such field", () => {
    expect("outOfCoverShare" in build.assumptions).toBe(false);
    const b = { ...build, assumptions: { ...build.assumptions, outOfCoverShare: 80 } };
    expect(decodeBuild(encodeBuild(b))).toEqual(b);
  });

  it("the code uses only characters that need no escaping in a URL", () => {
    expect(encodeBuild(build)).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("returns null on a corrupt code, does not throw", () => {
    expect(decodeBuild("!!bozuk!!")).toBeNull();
    expect(decodeBuild("")).toBeNull();
  });

  it("returns null for a build that is valid JSON but fails the schema", () => {
    const bad = encodeBuild({ ...build, assumptions: { accuracy: 500, headshotRate: 0, healthShare: 0 } });
    expect(decodeBuild(bad)).toBeNull();
  });
});

describe("build list saved in the browser", () => {
  it("keeps valid builds, skips a corrupt record", () => {
    const raw = JSON.stringify([build, { name: "yarım" }, { ...build, name: "İkinci" }]);
    expect(parseSavedBuilds(raw).map((b) => b.name)).toEqual([build.name, "İkinci"]);
  });

  it("import file: non-JSON text, an object, and a half-corrupt array do not crash it", () => {
    expect(parseSavedBuilds("merhaba")).toEqual([]);
    expect(parseSavedBuilds('{"name":"x"}')).toEqual([]);
    expect(parseSavedBuilds(JSON.stringify([build, { name: 1 }]))).toHaveLength(1);
  });

  it("mergeBuilds: a new name is added; the same name is skipped when overwrite is false, replaced when true", () => {
    const a = { ...build, name: "A" };
    const a2 = { ...build, name: "A", assumptions: { ...build.assumptions, accuracy: 50 } };
    const b = { ...build, name: "B" };
    const kept = mergeBuilds([a], [a2, b], false);
    expect(kept).toMatchObject({ added: 1, replaced: 0, skipped: 1 });
    expect(kept.list.map((x) => x.name)).toEqual(["A", "B"]);
    expect(kept.list[0].assumptions.accuracy).toBe(build.assumptions.accuracy);
    const r = mergeBuilds([a], [a2, b], true);
    expect(r).toMatchObject({ added: 1, replaced: 1, skipped: 0 });
    expect(r.list.find((x) => x.name === "A")!.assumptions.accuracy).toBe(50);
    expect(r.list).toHaveLength(2);
  });

  it("mergeBuilds: if a name appears twice in the file the last one stays, the list does not grow", () => {
    const a = { ...build, name: "A" };
    const r = mergeBuilds([], [a, { ...a, assumptions: { ...a.assumptions, accuracy: 10 } }], false);
    expect(r.list).toHaveLength(1);
    expect(r.list[0].assumptions.accuracy).toBe(10);
    expect(r).toMatchObject({ added: 1, replaced: 0, skipped: 0 });
  });

  it("returns an empty list when it is not JSON or not an array", () => {
    expect(parseSavedBuilds("{")).toEqual([]);
    expect(parseSavedBuilds('{"a":1}')).toEqual([]);
    expect(parseSavedBuilds(null)).toEqual([]);
  });
});
