import { describe, expect, it } from "vitest";
import { dict, fmtNumber, makeT, pickLang } from "./i18n";

describe("language", () => {
  it("starts in English; Turkish only when the user chose it; unknown stored value is ignored", () => {
    expect(pickLang(null)).toBe("en");
    expect(pickLang("tr")).toBe("tr");
    expect(pickLang("en")).toBe("en");
    expect(pickLang("xx")).toBe("en");
  });

  it("fills the placeholder", () => {
    expect(makeT("tr")("saved.done", { name: "A" })).toBe('"A" kaydedildi.');
    expect(makeT("en")("saved.done", { name: "A" })).toBe('"A" saved.');
  });

  it("English plural: one form for n = 1, another otherwise; Turkish has one form", () => {
    expect(makeT("en")("sets.pieces", { n: 1 })).toBe("1 piece");
    expect(makeT("en")("sets.pieces", { n: 4 })).toBe("4 pieces");
    expect(makeT("en")("tile.sourcesCount", { n: 1 })).toBe("1 source");
    expect(makeT("en")("library.count", { n: 1 })).toBe("1 result");
    expect(makeT("en")("library.count", { n: 23 })).toBe("23 results");
    expect(makeT("tr")("sets.pieces", { n: 1 })).toBe("1 parça");
    expect(makeT("tr")("sets.pieces", { n: 4 })).toBe("4 parça");
  });

  it("number format follows the language", () => {
    expect(fmtNumber("tr", 7136226, 0)).toBe("7.136.226");
    expect(fmtNumber("en", 7136226, 0)).toBe("7,136,226");
    expect(fmtNumber("tr", 64.7, 1)).toBe("64,7");
  });

  it("has the survival texts", () => {
    for (const k of ["row.toughness", "assume.eliteShare", "assume.eliteHint", "gear.expertise"] as const) {
      expect(dict.en[k]).toBeTruthy();
      expect(dict.tr[k]).toBeTruthy();
    }
  });

  it("has the specialization order and skill texts, with their placeholders", () => {
    for (const lang of ["en", "tr"] as const) {
      expect(makeT(lang)("spec.needs", { parent: "One in the Head" })).toContain("One in the Head");
      const s = makeT(lang)("skills.needsSpec", { spec: "Firewall", node: "Striker" });
      expect(s).toContain("Firewall");
      expect(s).toContain("Striker");
    }
  });

  it("has the shield texts", () => {
    for (const k of ["tile.skills", "skills.none", "skills.pick", "skills.slot", "skills.tier", "skills.calculated", "skills.fromGame", "skills.notCounted", "skills.hint", "row.shield", "assume.shieldCover", "assume.shieldHint"] as const) {
      expect(dict.en[k]).toBeTruthy();
      expect(dict.tr[k]).toBeTruthy();
    }
  });

  it("has the talent uptime texts", () => {
    expect(dict.en["assume.uptime"]).toContain("{name}");
    expect(dict.tr["assume.uptime"]).toContain("{name}");
    expect(dict.en["assume.uptimeHint"]).toMatch(/estimate/i);
  });

  it("both dictionaries have the same keys and no empty text", () => {
    expect(Object.keys(dict.en).sort()).toEqual(Object.keys(dict.tr).sort());
    expect(Object.values(dict.en).every((v) => v.trim() !== "")).toBe(true);
    expect(Object.values(dict.tr).every((v) => v.trim() !== "")).toBe(true);
  });

  it("both dictionaries have the same placeholders", () => {
    const holes = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join();
    for (const k of Object.keys(dict.tr) as (keyof typeof dict.tr)[]) expect([k, holes(dict.en[k])]).toEqual([k, holes(dict.tr[k])]);
  });
});
