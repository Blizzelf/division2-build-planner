import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import gameJson from "../data/y8/game.json";
import { parseCsv, toRoll, withCatalogSets } from "./catalog";
import { catalogSets, catalogWeapons } from "./div2hub";
import { Build, GameData } from "./schema";

describe("CSV okuma", () => {
  it("tırnak içindeki virgülü ve çift tırnağı bozmaz", () => {
    expect(parseCsv('a,b\r\n"x, y","say ""hi"""\n')).toEqual([{ a: "x, y", b: 'say "hi"' }]);
  });

  it("div2hub stat kimliğini modeldeki stat'a çevirir", () => {
    expect(toRoll("magazine-size", "40")).toEqual({ stat: "magazineSize", value: 40 });
    expect(toRoll("magazine-size", "30%")).toEqual({ stat: "magazineSizePercent", value: 30 });
    expect(toRoll("damage-to-armor", "12%")).toEqual({ stat: "armorDamage", value: 12 });
    expect(toRoll("critical-hit-chance", "-10%")).toEqual({ stat: "criticalHitChance", value: -10 });
    expect(toRoll("dtoc", "12%")).toBeNull();
  });
});

describe("div2hub silah kataloğu", () => {
  it("7 türde 291 silah, hepsi Build şemasından geçer; hasarsız Cooler (su tabancası) atlanır", () => {
    expect(catalogWeapons).toHaveLength(291);
    expect(catalogWeapons.some((c) => c.weapon.name === "Cooler")).toBe(false);
    for (const c of catalogWeapons) expect(Build.shape.weapon.safeParse(c.weapon).success, c.weapon.name).toBe(true);
    expect(catalogWeapons.filter((c) => c.rarity === "exotic")).toHaveLength(49);
  });

  it("St. Elmo's Engine: baz değerler, sabit core'lar ve mod'lar", () => {
    const c = catalogWeapons.find((x) => x.weapon.name === "St. Elmo's Engine")!;
    expect(c.rarity).toBe("exotic");
    expect(c.weapon).toMatchObject({ type: "AR", baseDamage: 46917.5, rpm: 850, magSize: 30, reloadSec: 2.24, talent: "Actum Est" });
    expect(c.weapon.coreAttrs).toEqual([
      { stat: "assaultRifleDamage", value: 15 },
      { stat: "healthDamage", value: 21 },
    ]);
    expect(c.weapon.mods).toEqual(
      expect.arrayContaining([
        { stat: "criticalHitDamage", value: 15 },
        { stat: "magazineSize", value: 40 },
        { stat: "criticalHitChance", value: 15 },
        { stat: "weaponHandling", value: 10 },
      ]),
    );
  });
});

describe("referans build katalogla tutarlı", () => {
  it("St. Elmo'nun baz hasarı, RPM'i, reload'u ve AR core'u katalogdan; açıklanamayan fark kalibrasyon kovasında", () => {
    const build = Build.parse(buildJson);
    const c = catalogWeapons.find((x) => x.weapon.name === build.weapon.name)!;
    expect(build.weapon).toMatchObject({ baseDamage: c.weapon.baseDamage, rpm: c.weapon.rpm, reloadSec: c.weapon.reloadSec });
    expect(build.weapon.coreAttrs).toEqual(c.weapon.coreAttrs);
    const cal = build.other.find((o) => o.calibrated)!;
    expect(cal.stats.find((s) => s.stat === "assaultRifleDamage")?.value).toBeCloseTo(15.4, 5);
  });
});

describe("div2hub gear setleri", () => {
  it("30 set; Striker 2/3 parça bonusu ve 4 parça yeteneği", () => {
    expect(catalogSets).toHaveLength(30);
    const s = catalogSets.find((x) => x.name === "Striker's Battlegear")!;
    expect(s.bonuses).toEqual([
      { pieces: 2, effects: [{ stat: "weaponHandling", value: 15 }] },
      { pieces: 3, effects: [{ stat: "rateOfFire", value: 15 }] },
      { pieces: 4, effects: [], talent: "Striker's Gamble" },
    ]);
    expect(catalogSets.find((x) => x.name === "True Patriot")!.bonuses[2].talent).toBe("Red, White and Blue");
  });

  it("elle yazılan set (stacking verisiyle) kalır, aynı isimli katalog seti eklenmez", () => {
    const game = withCatalogSets(GameData.parse(gameJson), catalogSets);
    expect(game.gearSets).toHaveLength(30);
    const striker = game.gearSets.filter((s) => s.name === "Striker's Battlegear");
    expect(striker).toHaveLength(1);
    expect(striker[0].bonuses.some((b) => b.stacking)).toBe(true);
    const ids = [...game.gearSets, ...game.brands].map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
