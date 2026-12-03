import { describe, expect, it } from "vitest";
import buildJson from "../builds/blizzelf-striker.json";
import { catalogGame as game } from "./div2hub";
import { Build } from "./schema";
import { activeSets, aggregate, delta } from "./stats";

// Örnek build'in specialization'ı katalogdaki ağaçtan okunur; golden test katalogla birlikte tutmalı
const build = Build.parse(buildJson);

describe("golden: PLAN.md 1.2 oyun içi stat ekranı", () => {
  const r = aggregate(build, game);

  it("yüzde stat'lar stat ekranıyla eşleşir", () => {
    expect(r.totals.criticalHitChance).toBeCloseTo(64.7, 5);
    expect(r.totals.criticalHitDamage).toBeCloseTo(143.7, 5);
    expect(r.totals.headshotDamage).toBeCloseTo(97.2, 5);
    expect(r.totals.healthDamage).toBeCloseTo(21.0, 5);
  });

  it("SHD Watch oyundan okunan 16 stat'ı ve can bonusunu taşır", () => {
    const watch = build.other.find((o) => o.source.startsWith("SHD Watch"))!;
    expect(watch.verified).toBe(true);
    expect(watch.stats).toHaveLength(17);
    expect(watch.stats.find((s) => s.stat === "reloadSpeed")?.value).toBe(10);
    expect(r.totals.ammoCapacity).toBe(20);
    expect(r.totals.health).toBe(34830);
  });

  it("silah hasarı 129.118 (baz hasar div2hub, fark kalibrasyon kovasında, ±%0,01)", () => {
    expect(Math.abs(r.weapon.damage - 129118)).toBeLessThan(13);
  });

  it("RPM 977 (850 baz + Striker 3 parça %15)", () => {
    expect(r.weapon.rpm).toBe(977);
  });

  it("reload 1,4 sn = 2,24 / (1 + %60); bonus Weapon Handling 25 + Reload Speed 35 (25'i Breakdown'da görünmüyor)", () => {
    expect((r.totals.weaponHandling ?? 0) + (r.totals.reloadSpeed ?? 0)).toBeCloseTo(60, 5);
    expect(r.weapon.reloadSec).toBeCloseTo(1.4, 5);
  });

  it("CHC sınırı aşılınca boşa giden miktarı uyarır", () => {
    expect(r.warnings).toHaveLength(1);
    expect(r.warnings[0]).toMatchObject({ stat: "criticalHitChance", cap: 60 });
    expect(r.warnings[0].wasted).toBeCloseTo(4.7, 5);
  });
});

describe("stat toplama (kalibrasyon kovası olmadan, elle hesap)", () => {
  const r = aggregate({ ...build, other: [] }, game);

  it("gear + silah mod'ları + set/brand bonusları", () => {
    expect(r.totals.criticalHitChance).toBeCloseTo(8.7 + 6.0 + 15, 5);
    expect(r.totals.criticalHitDamage).toBeCloseTo(25 + 16.9 + 16.8 + 15, 5);
    expect(r.totals.headshotDamage).toBeCloseTo(14.0 + 8.2, 5);
    // 6 core (113.2) + silah expertise 10
    expect(r.totals.weaponDamage).toBeCloseTo(123.2, 5);
    // Fenris 1 parça (wiki) + silahın AR core'u (div2hub) + Firewall E.M.I 3
    expect(r.totals.assaultRifleDamage).toBe(12 + 15 + 15);
    expect(r.totals.weaponHandling).toBe(25); // Striker 2 parça 15 + grip 10
    expect(r.totals.rateOfFire).toBe(15); // Striker 3 parça
    expect(r.totals.protectionFromElites).toBe(24);
    expect(r.totals.armor).toBe(170000);
  });

  it("sınırın altında uyarı vermez", () => {
    expect(r.warnings).toEqual([]);
  });

  it("set bonusu parça sayısı eşiğinin altında uygulanmaz", () => {
    const twoStriker = build.gear.filter((g) => !["holster", "kneepads"].includes(g.slot));
    const r2 = aggregate({ ...build, gear: twoStriker, other: [] }, game);
    expect(r2.totals.weaponHandling).toBe(25);
    expect(r2.totals.rateOfFire).toBeUndefined();
    expect(r2.weapon.rpm).toBe(850);
  });
});

describe("aktif set ve markalar", () => {
  it("referans build: 4 Striker, 1 Fenris; parçası olmayan set listelenmez", () => {
    expect(activeSets(build, game).map((s) => [s.def.id, s.pieces])).toEqual([
      ["striker", 4],
      ["fenris", 1],
    ]);
  });
});

describe("marka verisi", () => {
  it("set ve marka kimlikleri tekil (çift kimlik bonusu iki kez sayardı)", () => {
    const ids = [...game.gearSets, ...game.brands].map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("wiki tablosundaki 37 marka yüklü", () => {
    expect(game.brands).toHaveLength(37);
  });

  it("2 Fenris: 1 ve 2 parça bonusu gelir, 3 parça gelmez", () => {
    const b = structuredClone(build);
    b.gear.find((g) => g.slot === "backpack")!.brand = "fenris";
    const r = aggregate({ ...b, other: [] }, game);
    expect(r.totals.assaultRifleDamage).toBe(12 + 15 + 15); // + silahın AR core'u + E.M.I
    expect(r.totals.magazineSizePercent).toBe(32);
    expect(r.totals.stability).toBeUndefined();
  });

  it("Providence 3 parça: HSD 13, CHC 8, CHD 13", () => {
    const b = structuredClone(build);
    for (const slot of ["gloves", "backpack", "kneepads"]) {
      const g = b.gear.find((x) => x.slot === slot)!;
      delete g.gearSet;
      g.brand = "providence";
    }
    const before = aggregate({ ...build, other: [] }, game).totals;
    const after = aggregate({ ...b, other: [] }, game).totals;
    expect(after.headshotDamage! - before.headshotDamage!).toBeCloseTo(13, 5);
    expect(after.criticalHitChance! - before.criticalHitChance!).toBeCloseTo(8, 5);
    expect(after.criticalHitDamage! - before.criticalHitDamage!).toBeCloseTo(13, 5);
  });
});

describe("what-if: göğüs CHC 8.7 → CHD (PLAN.md 1.3 madde 5)", () => {
  const changed = structuredClone(build);
  changed.gear[1].attributes[0].stat = "criticalHitDamage";
  const before = aggregate(build, game);
  const after = aggregate(changed, game);
  const d = delta(before, after);
  const row = (stat: string) => d.stats.find((s) => s.stat === stat)!;

  it("CHC 56.0'a iner, CHD 152.4'e çıkar", () => {
    expect(row("criticalHitChance").after).toBeCloseTo(56.0, 5);
    expect(row("criticalHitChance").delta).toBeCloseTo(-8.7, 5);
    expect(row("criticalHitDamage").after).toBeCloseTo(152.4, 5);
    expect(row("criticalHitDamage").delta).toBeCloseTo(8.7, 5);
  });

  it("değişmeyen stat'ın farkı sıfır", () => {
    expect(row("headshotDamage").delta).toBe(0);
    expect(d.weapon.damage).toBe(0);
  });
});

describe("şema", () => {
  it("bilinmeyen stat anahtarını reddeder", () => {
    const bad = structuredClone(buildJson);
    bad.gear[0].attributes[0].stat = "critChance";
    expect(Build.safeParse(bad).success).toBe(false);
  });

  it("aynı yuvaya iki parçayı reddeder", () => {
    const bad = structuredClone(buildJson);
    bad.gear[1].slot = "mask";
    expect(Build.safeParse(bad).success).toBe(false);
  });
});
