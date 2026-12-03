import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import gameJson from "../data/y8/game.json";
import gameTalents from "../data/y8/talents.json";
import brandSetsCsv from "../data/div2hub/gear/brand_sets.csv?raw";
import gearTalentsCsv from "../data/div2hub/gear/gear_talents.csv?raw";
import weaponTalentsCsv from "../data/div2hub/weapons/weapon_talents.csv?raw";
import { brandId, parseCsv, toRoll, withCatalogSets } from "./catalog";
import { catalogGame, catalogGear, catalogGearAttributes, catalogGearMods, catalogSets, catalogTalents, catalogWeaponAttributes, catalogWeaponMods, catalogWeapons } from "./div2hub";
import { Build, GameData } from "./schema";
import { SPEC_POINTS, aggregate, specSummary } from "./stats";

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
    expect(c.weapon.modSlots).toEqual([]);
  });
});

describe("div2hub silah 3. attribute'u", () => {
  it("seçilebilir 11 attribute üst değerinde; DTOC ve swap speed modelde yok", () => {
    expect(catalogWeaponAttributes).toHaveLength(11);
    expect(catalogWeaponAttributes).toContainEqual({ stat: "criticalHitDamage", value: 10 });
    expect(catalogWeaponAttributes).toContainEqual({ stat: "rateOfFire", value: 5 });
  });

  it("named silahın sabit attribute'u gelir; seçilebilir olanda boş", () => {
    const w = (name: string) => catalogWeapons.find((x) => x.weapon.name === name)!.weapon;
    expect(w("Maxim 9").attribute).toEqual({ stat: "headshotDamage", value: 9 });
    expect(w("St. Elmo's Engine").attribute).toBeUndefined();
  });
});

describe("div2hub silah mod'ları", () => {
  it("91 seçilebilir mod; sabit (named/exotic) mod'lar listede yok", () => {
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

  it("silahın boş mod yuvaları ve uyumlu tipleri gelir", () => {
    expect(catalogWeapons.find((x) => x.weapon.name === "ACR")!.weapon.modSlots).toEqual([
      { slot: "optics", type: "optics-normal" },
      { slot: "magazine", type: "mag-5.56" },
      { slot: "muzzle", type: "muzzle-5.56" },
      { slot: "underbarrel", type: "underbarrel-long" },
    ]);
  });

  it("yuvaya takılan mod'un stat'ları toplama girer", () => {
    const base = Build.parse(buildJson);
    const b = structuredClone(base);
    b.weapon.modSlots = [
      { slot: "magazine", type: "mag-5.56", mod: { name: "Tactical 5.56 Mag", stats: [{ stat: "criticalHitDamage", value: 10 }] } },
    ];
    const diff = aggregate(b, catalogGame).totals.criticalHitDamage! - aggregate(base, catalogGame).totals.criticalHitDamage!;
    expect(diff).toBeCloseTo(10, 5);
  });
});

describe("div2hub gear parça kataloğu", () => {
  const piece = (name: string) => catalogGear.find((g) => g.name === name)!;

  it("6 yuvada 519 parça, hepsi Build şemasından geçer", () => {
    expect(catalogGear).toHaveLength(519);
    for (const g of catalogGear) expect(Build.shape.gear.element.safeParse(g).success, g.name).toBe(true);
  });

  it("katalogdaki her marka adı oyun verisindeki bir markaya bağlanır (bonussuz Improvised hariç)", () => {
    const names = parseCsv(brandSetsCsv).map((r) => r.name);
    expect(names).toHaveLength(38);
    const missing = names.filter((n) => n !== "Improvised" && !brandId(n, catalogGame));
    expect(missing).toEqual([]);
    expect(brandId("Ceska Vyroba s.r.o.", catalogGame)).toBe("ceska");
    expect(brandId("Golan Gear Ltd", catalogGame)).toBe("golan");
  });

  it("marka parçası: varsayılan core üst değerde, seçilebilir attribute'lar boş", () => {
    expect(piece("Fenris Group AB Gloves")).toMatchObject({
      slot: "gloves",
      rarity: "highEnd",
      brand: "fenris",
      core: [{ type: "weaponDamage", value: 15 }],
      attributes: [],
    });
  });

  it("set parçası set kimliğine bağlanır ve sabit yeteneği taşır", () => {
    expect(piece("Striker's Battlegear Chest")).toMatchObject({ slot: "chest", rarity: "gearSet", gearSet: "striker", talent: "Press the Advantage" });
  });

  it("exotic: sabit core'lar, sabit attribute'lar ve yetenek", () => {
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

  it("named: markası ve sabit attribute'u gelir", () => {
    const g = piece("Contractor's Gloves");
    expect(g).toMatchObject({ rarity: "named", brand: "petrov" });
    expect(g.attributes[0].stat).toBe("armorDamage");
  });

  it("mod yuvası: maske/göğüs/çantada var, eldivende yok; Improvised eldivende var", () => {
    expect(piece("Fenris Group AB Mask").modSlot).toBe(true);
    expect(piece("Fenris Group AB Gloves").modSlot).toBe(false);
    expect(piece("Improvised Gloves").modSlot).toBe(true);
  });
});

describe("div2hub gear attribute'ları", () => {
  it("katalogdan gelen sabit gear attribute'u fixed işaretli", () => {
    const all = catalogGear.flatMap((g) => g.attributes);
    expect(all.length).toBeGreaterThan(0);
    expect(all.every((r) => r.fixed === true)).toBe(true);
  });

  it("gear attribute üst değerleri: CHC 6, CHD 12, HSD 10, Weapon Handling 8", () => {
    const max = (stat: string) => catalogGearAttributes.find((a) => a.roll.stat === stat)?.roll.value;
    expect([max("criticalHitChance"), max("criticalHitDamage"), max("headshotDamage"), max("weaponHandling")]).toEqual([6, 12, 10, 8]);
    expect(catalogGearAttributes.find((a) => a.roll.stat === "criticalHitDamage")?.category).toBe("offensive");
  });
});

describe("div2hub gear mod'ları", () => {
  it("17 mod, hepsi modelde bir stat'a çevrilir, üst değerinde", () => {
    expect(catalogGearMods).toHaveLength(17);
    expect(catalogGearMods.find((m) => m.roll.stat === "criticalHitDamage")).toEqual({
      category: "offensive",
      roll: { stat: "criticalHitDamage", value: 12 },
    });
    expect(catalogGearMods.find((m) => m.roll.stat === "armorOnKill")?.roll.value).toBe(18935);
    expect(new Set(catalogGearMods.map((m) => m.category))).toEqual(new Set(["offensive", "defensive", "skill"]));
  });
});

describe("div2hub yetenek metinleri", () => {
  it("set, göğüs/çanta ve exotic yeteneklerinin metni ada göre bulunur", () => {
    expect(catalogTalents["Striker's Gamble"]).toMatch(/0\.65%.*100 times/);
    expect(catalogTalents["Press the Advantage"]).toMatch(/from 100 to 200/);
    expect(catalogTalents["Kill Confirmed"]).toBeTruthy();
    for (const s of catalogSets) for (const b of s.bonuses) if (b.talent) expect(catalogTalents[b.talent], b.talent).toBeTruthy();
    for (const g of catalogGear) if (g.talent) expect(catalogTalents[g.talent], g.talent).toBeTruthy();
  });

  it("silah yeteneklerinin metni de bulunur, gear yetenekleriyle ad çakışması yok", () => {
    const gearNames = parseCsv(gearTalentsCsv).map((r) => r.name);
    const weaponNames = new Set(parseCsv(weaponTalentsCsv).map((r) => r.name));
    expect(gearNames.filter((n) => weaponNames.has(n))).toEqual([]);
    expect(catalogTalents["Actum Est"]).toMatch(/shock ammo/);
    expect(catalogTalents["Perfect Ranger"]).toMatch(/every 3m/);
    for (const c of catalogWeapons) if (c.weapon.talent) expect(catalogTalents[c.weapon.talent], c.weapon.talent).toBeTruthy();
  });

  it("oyunda okunan yetenek metni div2hub metninin yerine geçer", () => {
    expect(catalogTalents["Soft Spot"]).toBe("Destroying a Weakpoint grants +27% Weapon Damage for 10s.");
    expect(catalogTalents["Tech Support"]).toMatch(/for 20s/);
    const csvNames = new Set([...parseCsv(gearTalentsCsv), ...parseCsv(weaponTalentsCsv)].map((r) => r.name));
    expect(Object.keys(gameTalents).filter((n) => !csvNames.has(n))).toEqual([]);
  });
});

describe("div2hub specialization ağaçları", () => {
  const specs = catalogGame.specializations!;
  const sharp = specs.find((s) => s.id === "sharpshooter")!;
  const node = (name: string) => sharp.nodes.find((n) => n.name === name)!;

  it("6 ağaç; her talent kademesinin metni var", () => {
    expect(specs.map((s) => s.name)).toEqual(["Demolitionist", "Firewall", "Gunner", "Sharpshooter", "Survivalist", "Technician"]);
    for (const s of specs) for (const n of s.nodes) for (const t of n.texts) expect(t, `${s.name} ${n.name}`).not.toBe("");
  });

  it("hub bütçesi, kademe maliyetleri ve sade stat cümlesi stat'a çevrilir", () => {
    expect(sharp.hubs).toContainEqual({ name: "Weapon Damage Hub", budget: 45 });
    expect(node("E.M.I")).toMatchObject({ parent: "Weapon Damage Hub", costs: [5, 5, 5] });
    expect(node("E.M.I").effects[2]).toEqual([{ stat: "assaultRifleDamage", value: 15 }]);
    expect(node("Breath Control").effects[1]).toEqual([{ stat: "stability", value: 10 }]);
  });

  it("koşullu ya da modelde karşılığı olmayan cümle stat'a çevrilmez, sadece metin kalır", () => {
    expect(node("One in the Head").effects.flat()).toEqual([]); // sadece Rifle ve MMR ile
    expect(node("Signature Weapon Damage").effects.flat()).toEqual([]);
    expect(node("Flashbang Grenade").texts[0]).toMatch(/blind/);
  });

  // Örnek build'in kendi specialization'ı olmadan
  const noSpec = () => ({ ...Build.parse(buildJson), specialization: undefined });

  it("seçilen kademeler stat'a eklenir; puan ve hub bütçesi sayılır", () => {
    const base = noSpec();
    const b = { ...base, specialization: { id: "sharpshooter", tiers: { "E.M.I": 3, "Breath Control": 2, "Flashbang Grenade": 9 } } };
    const before = aggregate(base, catalogGame).totals;
    const after = aggregate(b, catalogGame).totals;
    expect(after.assaultRifleDamage! - before.assaultRifleDamage!).toBeCloseTo(15, 5);
    expect(after.stability! - (before.stability ?? 0)).toBeCloseTo(10, 5);
    const s = specSummary(b, catalogGame)!;
    expect(s.points).toBe(15 + 3 + 3 + 3); // Flashbang en fazla 1 kademe
    expect(s.hubs.find((h) => h.name === "Weapon Damage Hub")!.used).toBe(15);
    expect(SPEC_POINTS).toBe(165);
  });

  it("bilinmeyen ağaç kimliği hiçbir şey eklemez", () => {
    const base = noSpec();
    const b = { ...base, specialization: { id: "yok", tiers: { "E.M.I": 3 } } };
    expect(specSummary(b, catalogGame)).toBeUndefined();
    expect(aggregate(b, catalogGame).totals).toEqual(aggregate(base, catalogGame).totals);
  });
});

describe("referans build katalogla tutarlı", () => {
  it("St. Elmo'nun baz hasarı, RPM'i, reload'u ve AR core'u katalogdan; açıklanamayan fark kalibrasyon kovasında", () => {
    const build = Build.parse(buildJson);
    const c = catalogWeapons.find((x) => x.weapon.name === build.weapon.name)!;
    expect(build.weapon).toMatchObject({ baseDamage: c.weapon.baseDamage, rpm: c.weapon.rpm, reloadSec: c.weapon.reloadSec });
    expect(build.weapon.coreAttrs).toEqual(c.weapon.coreAttrs);
  });

  it("aktif ağaç Firewall (oyun videosu), 165 puanın hepsi harcanmış; AR'nin 15'i E.M.I 3'ten, kalibrasyonda AR kalmaz", () => {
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
