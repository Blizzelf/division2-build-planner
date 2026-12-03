import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import { Build } from "./schema";
import { decodeBuild, encodeBuild, mergeBuilds, parseSavedBuilds } from "./share";

const build = Build.parse(buildJson);

describe("bağlantı kodu", () => {
  it("kodla, çöz: aynı build geri gelir (Türkçe ve – karakterleri dahil)", () => {
    const b = { ...build, name: "Şükrü'nün çanta – denemesi" };
    expect(decodeBuild(encodeBuild(b))).toEqual(b);
  });

  it("fixed alanı olmayan eski build çözülür ve aynen geri kodlanır", () => {
    expect(JSON.stringify(buildJson)).not.toContain('"fixed"');
    expect(decodeBuild(encodeBuild(build))).toEqual(build);
  });

  it("kod URL'de kaçış gerektirmeyen karakterlerden oluşur", () => {
    expect(encodeBuild(build)).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("bozuk kodda null döner, hata fırlatmaz", () => {
    expect(decodeBuild("!!bozuk!!")).toBeNull();
    expect(decodeBuild("")).toBeNull();
  });

  it("geçerli JSON ama şemaya uymayan build'de null döner", () => {
    const bad = encodeBuild({ ...build, assumptions: { accuracy: 500, headshotRate: 0, healthShare: 0 } });
    expect(decodeBuild(bad)).toBeNull();
  });
});

describe("tarayıcıda kayıtlı build listesi", () => {
  it("geçerli build'leri alır, bozuk kaydı atlar", () => {
    const raw = JSON.stringify([build, { name: "yarım" }, { ...build, name: "İkinci" }]);
    expect(parseSavedBuilds(raw).map((b) => b.name)).toEqual([build.name, "İkinci"]);
  });

  it("içe aktarma dosyası: JSON olmayan metin, nesne ve yarısı bozuk dizi çökertmez", () => {
    expect(parseSavedBuilds("merhaba")).toEqual([]);
    expect(parseSavedBuilds('{"name":"x"}')).toEqual([]);
    expect(parseSavedBuilds(JSON.stringify([build, { name: 1 }]))).toHaveLength(1);
  });

  it("mergeBuilds: yeni ad eklenir; aynı ad overwrite false ise atlanır, true ise değişir", () => {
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

  it("mergeBuilds: dosyanın içinde aynı ad iki kez geçerse sonuncusu kalır, liste çoğalmaz", () => {
    const a = { ...build, name: "A" };
    const r = mergeBuilds([], [a, { ...a, assumptions: { ...a.assumptions, accuracy: 10 } }], false);
    expect(r.list).toHaveLength(1);
    expect(r.list[0].assumptions.accuracy).toBe(10);
    expect(r).toMatchObject({ added: 1, replaced: 0, skipped: 0 });
  });

  it("JSON değilse ya da dizi değilse boş liste döner", () => {
    expect(parseSavedBuilds("{")).toEqual([]);
    expect(parseSavedBuilds('{"a":1}')).toEqual([]);
    expect(parseSavedBuilds(null)).toEqual([]);
  });
});
