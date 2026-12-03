import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import { Build } from "./schema";
import { decodeBuild, encodeBuild, parseSavedBuilds } from "./share";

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

  it("JSON değilse ya da dizi değilse boş liste döner", () => {
    expect(parseSavedBuilds("{")).toEqual([]);
    expect(parseSavedBuilds('{"a":1}')).toEqual([]);
    expect(parseSavedBuilds(null)).toEqual([]);
  });
});
