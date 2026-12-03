import { describe, expect, it } from "vitest";
import { dict, fmtNumber, makeT, pickLang } from "./i18n";

describe("dil", () => {
  it("kayıtlı dil önceliklidir; yoksa tarayıcı dili; tanınmayan değer yok sayılır", () => {
    expect(pickLang("en", "tr-TR")).toBe("en");
    expect(pickLang(null, "tr-TR")).toBe("tr");
    expect(pickLang(null, "de-DE")).toBe("en");
    expect(pickLang("xx", "tr")).toBe("tr");
  });

  it("yer tutucu doldurulur", () => {
    expect(makeT("tr")("saved.done", { name: "A" })).toBe('"A" kaydedildi.');
    expect(makeT("en")("saved.done", { name: "A" })).toBe('"A" saved.');
  });

  it("sayı biçimi dile göre", () => {
    expect(fmtNumber("tr", 7136226, 0)).toBe("7.136.226");
    expect(fmtNumber("en", 7136226, 0)).toBe("7,136,226");
    expect(fmtNumber("tr", 64.7, 1)).toBe("64,7");
  });

  it("iki sözlükte aynı anahtarlar ve boş metin yok", () => {
    expect(Object.keys(dict.en).sort()).toEqual(Object.keys(dict.tr).sort());
    expect(Object.values(dict.en).every((v) => v.trim() !== "")).toBe(true);
    expect(Object.values(dict.tr).every((v) => v.trim() !== "")).toBe(true);
  });

  it("iki sözlükte aynı yer tutucular", () => {
    const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const k of Object.keys(dict.tr) as (keyof typeof dict.tr)[]) expect([k, holes(dict.en[k])]).toEqual([k, holes(dict.tr[k])]);
  });
});
