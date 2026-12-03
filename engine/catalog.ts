// div2hub/game-data CSV'lerini (CC BY 4.0) modelin şekline çevirir. Dosyaları okumaz; metni alır.
import { StatKey, type Build, type GameData, type WeaponType } from "./schema";

type Roll = Build["weapon"]["mods"][number];
type BonusSet = GameData["gearSets"][number];
export type CatalogWeapon = { rarity: "highEnd" | "named" | "exotic"; weapon: Build["weapon"] };

export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') cell += text[i++];
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) rows.push([...row, cell]);
  const [head, ...body] = rows.filter((r) => r.some((c) => c !== ""));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}

const RENAME: Record<string, StatKey> = {
  "damage-to-armor": "armorDamage",
  "increased-threat": "threat",
  "armor-regeneration": "armorRegen",
};

// "12%" ya da "40". Modelde karşılığı olmayan stat (DTOC, swap speed...) null döner.
export function toRoll(id: string, raw: string): Roll | null {
  const percent = raw.trim().endsWith("%");
  const value = parseFloat(raw);
  let key = RENAME[id] ?? id.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
  if (percent && key === "magazineSize") key = "magazineSizePercent";
  if (percent && key === "health") key = "totalHealth";
  const stat = StatKey.safeParse(key);
  return stat.success && Number.isFinite(value) ? { stat: stat.data, value } : null;
}

// "a:12%|b:5%" gibi hücreler
const rolls = (cell: string) =>
  cell.split("|").flatMap((part) => {
    const i = part.lastIndexOf(":");
    const r = toRoll(part.slice(0, i).trim(), part.slice(i + 1));
    return r ? [r] : [];
  });

const fixed = (cell: string) => (cell.startsWith("fixed:") ? cell.slice(6).trim() : "");
const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const TYPES: [WeaponType, string][] = [
  ["AR", "assault_rifles"],
  ["SMG", "smgs"],
  ["LMG", "lmgs"],
  ["MMR", "mmrs"],
  ["Rifle", "rifles"],
  ["Shotgun", "shotguns"],
  ["Pistol", "pistols"],
];

const MOD_SLOTS = ["optics", "magazine", "muzzle", "underbarrel"] as const;

// weapon_mods.csv'deki seçilebilir mod'lar; uyumluluğu N/A olanlar sadece named/exotic'e sabit takılı
export const readWeaponMods = (csv: string) =>
  parseCsv(csv)
    .filter((r) => r.compatibility !== "N/A")
    .map((r) => ({ name: r.name, category: r.category, compatibility: r.compatibility.split("|"), stats: rolls(r.stats) }));

// Silahın seçilebilir 3. attribute'u (attributes.csv, weapon-minor), üst değerinde
export const readWeaponAttributes = (csv: string) =>
  parseCsv(csv).flatMap((r) => {
    const roll = r.compatibility.split("|").includes("weapon-minor") && toRoll(r.stat_id, r.range_max);
    return roll ? [roll] : [];
  });

// csv: attributes, weapon_mods ve TYPES'taki dosya adları → dosya metni
export function readWeapons(csv: Record<string, string>): CatalogWeapon[] {
  const attrs = new Map(parseCsv(csv.attributes).map((r) => [r.id, r]));
  const mods = new Map(parseCsv(csv.weapon_mods).map((r) => [r.name, r]));
  return TYPES.flatMap(([type, file]) =>
    // Hasarı 0 olan (Cooler, su tabancası) DPS planlamasına girmez
    parseCsv(csv[file]).filter((r) => Number(r.base_damage) > 0).map((r): CatalogWeapon => {
      // Sabit core'lar üst değerinde (expertise'siz); seçilebilir 3. attribute ve seçilebilir mod'lar boş gelir
      const coreAttrs = ["core_1", "core_2", "core_3"].flatMap((c) => {
        const a = attrs.get(fixed(r[c]));
        const roll = a && toRoll(a.stat_id, a.range_max);
        return roll ? [roll] : [];
      });
      const fixedMods = MOD_SLOTS.flatMap((c) => {
        const m = mods.get(fixed(r[c]));
        return m ? rolls(m.stats) : [];
      });
      const modSlots = MOD_SLOTS.flatMap((slot) => (r[slot].startsWith("type:") ? [{ slot, type: r[slot].slice(5) }] : []));
      const talent = fixed(r.talent_slot);
      const a = attrs.get(fixed(r.minor_1));
      const attribute = a && toRoll(a.stat_id, a.range_max);
      return {
        rarity: r.is_exotic === "TRUE" ? "exotic" : r.is_named === "TRUE" ? "named" : "highEnd",
        weapon: {
          id: slug(r.name),
          name: r.name,
          type,
          baseDamage: Number(r.base_damage),
          rpm: Number(r.base_rpm),
          magSize: Number(r.base_mag_size),
          reloadSec: Number(r.base_reload_time),
          coreAttrs,
          ...(attribute && { attribute }),
          mods: fixedMods,
          modSlots,
          ...(talent && { talent }),
          note: "div2hub/game-data kataloğundan (web, oyundan doğrulanmadı). Core'lar üst değerinde; seçilebilir mod'lar ve 3. attribute listeden seçilir.",
        },
      };
    }),
  );
}

// 4 parça yeteneği sadece adıyla gelir; stacking gibi hesaplanan etkiler elle yazılır (data/y8/game.json)
export function readGearSets(csv: string): BonusSet[] {
  return parseCsv(csv).map((r) => ({
    id: slug(r.name),
    name: r.name,
    bonuses: ([1, 2, 3, 4] as const).flatMap((pieces) => {
      const cell = r[`${pieces}pc_bonus`];
      if (!cell || cell === "N/A") return [];
      const parts = cell.split("|");
      const talent = parts.find((p) => p.startsWith("talent:"))?.slice(7);
      const effects = rolls(parts.filter((p) => p.startsWith("stat:")).map((p) => p.slice(5)).join("|"));
      return [{ pieces, effects, ...(talent && { talent }) }];
    }),
  }));
}

// Yetenek adı → oyundaki İngilizce metni (gear_talents.csv)
export const readTalents = (csv: string): Record<string, string> =>
  Object.fromEntries(parseCsv(csv).map((r) => [r.name, r.description]));

type Spec = NonNullable<GameData["specializations"]>[number];

// trees: ağaç kimliği (dosya adı) → CSV. Sadece "Increases <Stat> by N%" cümleleri stat'a çevrilir;
// koşullu cümleler ("... with Rifles") ve modelde olmayan stat'lar sadece metin kalır.
export function readSpecializations(trees: Record<string, string>, talentsCsv: string, statsCsv: string): Spec[] {
  const text = readTalents(talentsCsv);
  const statId = new Map(parseCsv(statsCsv).map((r) => [r.name.toLowerCase(), r.id]));
  const effectOf = (t: string) => {
    const m = /^Increases (.+) by (\d+(?:\.\d+)?)%$/.exec(t.trim());
    const id = m && statId.get(m[1].toLowerCase());
    const roll = id && toRoll(id, `${m[2]}%`);
    return roll ? [roll] : [];
  };
  return Object.entries(trees).map(([id, csv]) => {
    const name = id[0].toUpperCase() + id.slice(1);
    const rows = parseCsv(csv);
    return {
      id,
      name,
      hubs: rows.filter((r) => r.type === "hub").map((r) => ({ name: r.name, budget: Number(r.budget) })),
      nodes: rows
        .filter((r) => r.type === "node")
        .map((r) => {
          const costs = Array.from({ length: Number(r.max_tier) }, (_, i) => Number(r[`tier${i + 1}_cost`]));
          const texts = r.category === "item" ? [r.description] : costs.map((_, i) => text[`${name} ${r.name} Tier ${i + 1}`] ?? "");
          return { name: r.name, ...(r.parent !== "N/A" && { parent: r.parent }), costs, texts, effects: texts.map(effectOf) };
        }),
    };
  });
}

// Katalog ile wiki marka adları biraz farklı yazılıyor ("Golan Gear Ltd" / "Golan Gear", "Ceska" / "Česká").
// Aksan ve noktalama atılır, biri ötekinin başıysa aynı marka sayılır.
const norm = (s: string) => s.normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, "");
export function brandId(name: string, game: GameData): string | undefined {
  const n = norm(name);
  return game.brands.find((b) => {
    const m = norm(b.name);
    return n.startsWith(m) || m.startsWith(n);
  })?.id;
}

type GearItem = Build["gear"][number];
const SLOTS: [GearItem["slot"], string][] = [
  ["mask", "masks"],
  ["chest", "chests"],
  ["backpack", "backpacks"],
  ["gloves", "gloves"],
  ["holster", "holsters"],
  ["kneepads", "knees"],
];
const CORE_TYPES = new Set<string>(["weaponDamage", "armor", "skillTier"]);

// csv: attributes, brand_sets, gear_sets ve SLOTS'taki dosya adları. game: marka ve set kimlikleri için (withCatalogSets sonrası)
export function readGear(csv: Record<string, string>, game: GameData): GearItem[] {
  const attrs = new Map(parseCsv(csv.attributes).map((r) => [r.id, r]));
  const defaultCore = new Map([...parseCsv(csv.brand_sets), ...parseCsv(csv.gear_sets)].map((r) => [r.name, r.default_core_stat_id]));
  // "fixed:<attribute-id>" ya da "fixed:<attribute-id>:<değer>"; değer yoksa üst sınır
  const fixedRoll = (cell: string) => {
    const [id, value] = fixed(cell).split(":");
    const a = attrs.get(id);
    return a ? toRoll(a.stat_id, value ?? a.range_max) : null;
  };
  const coreOf = (r: Roll | null) =>
    r && CORE_TYPES.has(r.stat) ? [{ type: r.stat as GearItem["core"][number]["type"], value: r.value }] : [];

  return SLOTS.flatMap(([slot, file]) =>
    parseCsv(csv[file]).map((r): GearItem => {
      const brandName = r.brand_set === "N/A" ? "" : r.brand_set;
      const setName = r.gear_set === "N/A" ? "" : r.gear_set;
      const brand = brandName && brandId(brandName, game);
      const gearSet = setName && game.gearSets.find((s) => s.name === setName)?.id;
      // Seçilebilir core, markanın/setin varsayılan core'u olur, üst değerinde
      const core = ["core_1", "core_2", "core_3"].flatMap((c) => {
        if (r[c].startsWith("fixed:")) return coreOf(fixedRoll(r[c]));
        if (!r[c].startsWith("type:")) return [];
        const stat = defaultCore.get(brandName || setName) ?? "weapon-damage";
        return coreOf(fixedRoll(`fixed:${stat}-gear-core`));
      });
      const attributes = ["minor_1", "minor_2", "minor_3"].flatMap((c) => {
        const roll = fixedRoll(r[c]);
        return roll ? [{ ...roll, fixed: true }] : [];
      });
      const talent = fixed(r.talent_slot);
      return {
        id: slug(r.name),
        name: r.name,
        slot,
        rarity: r.is_exotic === "TRUE" ? "exotic" : r.is_named === "TRUE" ? "named" : gearSet ? "gearSet" : "highEnd",
        ...(brand && { brand }),
        ...(gearSet && { gearSet }),
        core,
        attributes,
        ...(talent && { talent }),
        modSlot: ["mod_1", "mod_2", "mod_3"].some((c) => r[c] === "type:gear-mod"),
      };
    }),
  );
}

// Gear'ın seçilebilir attribute'ları (attributes.csv, gear-minor), üst değerinde; category offensive/defensive/skill
export const readGearAttributes = (csv: string) =>
  parseCsv(csv).flatMap((r) => {
    const roll = r.compatibility.split("|").includes("gear-minor") && toRoll(r.stat_id, r.range_max);
    return roll ? [{ category: r.category, roll }] : [];
  });

// gear_mods.csv: her mod üst değerinde; category offensive/defensive/skill
export const readGearMods = (csv: string) =>
  parseCsv(csv).flatMap((r) => {
    const roll = toRoll(r.stat_id, r.range_max);
    return roll ? [{ category: r.category, roll }] : [];
  });

// Elle yazılmış set kalır; aynı isimli katalog seti eklenmez
export function withCatalogSets(game: GameData, sets: BonusSet[]): GameData {
  const have = new Set(game.gearSets.map((s) => s.name));
  return { ...game, gearSets: [...game.gearSets, ...sets.filter((s) => !have.has(s.name))] };
}
