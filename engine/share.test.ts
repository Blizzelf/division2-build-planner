import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import { Build } from "./schema";
import { decodeBuild, encodeBuild, mergeBuilds, parseSavedBuilds } from "./share";

const build = Build.parse(buildJson);

describe("link code", () => {
  it("encode, decode: the same build comes back (including Turkish letters and –)", () => {
    const b = { ...build, name: "Şükrü'nün çanta – denemesi" };
    expect(decodeBuild(encodeBuild(b))).toEqual(b);
  });

  it("an old build without the fixed field decodes and re-encodes unchanged", () => {
    expect(JSON.stringify(buildJson)).not.toContain('"fixed"');
    expect(decodeBuild(encodeBuild(build))).toEqual(build);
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
