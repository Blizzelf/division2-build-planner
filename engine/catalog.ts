// Converts the div2hub/game-data CSVs (CC BY 4.0) into the model's shape. Reads no files; takes the text.
import { AugmentId, StatKey, type Build, type GameData, type Schematic, type SchematicFile, type WeaponType } from "./schema";

type Roll = Build["weapon"]["mods"][number];
type BonusSet = GameData["gearSets"][number];
export type CatalogWeapon = { rarity: "highEnd" | "named" | "exotic"; weapon: Build["weapon"] };

// Each class's second core. The game does not offer that stat as the class's third attribute (Library, data/y8/library.md); a pistol has one core
export const CLASS_CORE: Partial<Record<WeaponType, StatKey>> = {
  AR: "healthDamage",
  Rifle: "criticalHitDamage",
  MMR: "headshotDamage",
  LMG: "outOfCoverDamage",
  SMG: "criticalHitChance",
  Shotgun: "armorDamage",
};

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
  dtoc: "outOfCoverDamage",
};

// "12%" or "40". A stat the model lacks (swap speed...) returns null.
export function toRoll(id: string, raw: string): Roll | null {
  const percent = raw.trim().endsWith("%");
  const value = parseFloat(raw);
  let key = RENAME[id] ?? id.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
  if (percent && key === "magazineSize") key = "magazineSizePercent";
  if (percent && key === "health") key = "totalHealth";
  const stat = StatKey.safeParse(key);
  return stat.success && Number.isFinite(value) ? { stat: stat.data, value } : null;
}

// Cells like "a:12%|b:5%"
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

// Selectable mods in weapon_mods.csv; those with N/A compatibility are fixed to named/exotic weapons only
export const readWeaponMods = (csv: string) =>
  parseCsv(csv)
    .filter((r) => r.compatibility !== "N/A")
    .map((r) => ({ name: r.name, category: r.category, compatibility: r.compatibility.split("|"), stats: rolls(r.stats) }));

// The weapon's selectable 3rd attribute (attributes.csv, weapon-minor), at max value
export const readWeaponAttributes = (csv: string) =>
  parseCsv(csv).flatMap((r) => {
    const roll = r.compatibility.split("|").includes("weapon-minor") && toRoll(r.stat_id, r.range_max);
    return roll ? [roll] : [];
  });

// The weapon's third attribute on a Prototype weapon rolls from the High-End maximum to the Prototype maximum
export const readWeaponProtoRanges = (csv: string) =>
  parseCsv(csv).flatMap((r): [StatKey, { min: number; max: number }][] => {
    const [min, max] = [r.range_max, r.proto_max].map((v) => r.compatibility.split("|").includes("weapon-minor") && toRoll(r.stat_id, v));
    return min && max ? [[min.stat, { min: min.value, max: max.value }]] : [];
  });

// csv: attributes, weapon_mods and the file names in TYPES → file text
export function readWeapons(csv: Record<string, string>): CatalogWeapon[] {
  const attrs = new Map(parseCsv(csv.attributes).map((r) => [r.id, r]));
  const mods = new Map(parseCsv(csv.weapon_mods).map((r) => [r.name, r]));
  return TYPES.flatMap(([type, file]) =>
    // Zero-damage weapons (Cooler, a water gun) stay out of DPS planning
    parseCsv(csv[file]).filter((r) => Number(r.base_damage) > 0).map((r): CatalogWeapon => {
      // Fixed cores at max value (no expertise); the selectable 3rd attribute and selectable mods come empty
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
      // The weapon's base headshot damage: in the stat screen's total, though its Breakdown does not list it (PLAN.md 3.3)
      const hsd = Number(r.hsd);
      if (hsd > 0) coreAttrs.push({ stat: "headshotDamage", value: hsd, fixed: true });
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
          // a named or exotic weapon's own third attribute is fixed: a Schematic does not change it (Ubisoft notes, not verified in game)
          ...(attribute && { attribute: { ...attribute, fixed: true } }),
          mods: fixedMods,
          modSlots,
          ...(talent && { talent }),
          note: "From the div2hub/game-data catalog (web, not verified in game). Cores are at max value; selectable mods and the 3rd attribute are picked from the list.",
        },
      };
    }),
  );
}

// The 4-piece talent comes by name only; computed effects such as stacking are hand-written (data/y8/game.json)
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

// Talent name → its in-game English text (gear_talents.csv)
// div2hub's name for each place a talent can roll (the compatibility column of the talent files)
export type TalentPlace = "chest" | "backpack" | WeaponType;
const PLACE_ID: Record<TalentPlace, string> = { chest: "chest", backpack: "backpack", AR: "assault-rifle", SMG: "smg", LMG: "lmg", MMR: "marksman-rifle", Rifle: "rifle", Shotgun: "shotgun", Pistol: "pistol" };
const PLACES = Object.keys(PLACE_ID) as TalentPlace[];

// The talents each place can roll. Perfect, exotic and set talents are N/A in the files and so in no list.
export function readTalentPlaces(...csvs: string[]): Record<TalentPlace, string[]> {
  const rows = csvs.flatMap(parseCsv);
  return Object.fromEntries(PLACES.map((p) => [p, rows.filter((r) => r.compatibility.split("|").includes(PLACE_ID[p])).map((r) => r.name)])) as Record<TalentPlace, string[]>;
}

// The talent Schematics as Schematic entries: one per name and place, as the game's Library lists them (an any-weapon one has no class).
// from: what it may replace, the place's rollable talents and its Schematic talents; a named, exotic or set talent is in neither.
export function talentSchematics(lists: SchematicFile["talentSchematics"], rollable: Record<TalentPlace, string[]>): Schematic[] {
  const { weapon: any, chest, backpack, ...classes } = lists;
  const types = Object.keys(classes) as WeaponType[];
  const from = (p: TalentPlace, own: string[]) => [...new Set([...rollable[p], ...own])];
  const entry = (name: string, where: Pick<Schematic, "fits" | "slot" | "weaponType">, replaces: string[]): Schematic => ({ name, ...where, expertise: 0, effects: [{ kind: "talent", talent: name, from: replaces }] });
  const anyFrom = [...new Set(types.flatMap((t) => from(t, [...any, ...classes[t]])))];
  return [
    ...any.map((n) => entry(n, { fits: "weapon" }, anyFrom)),
    ...types.flatMap((t) => classes[t].map((n) => entry(n, { fits: "weapon", weaponType: t }, from(t, [...any, ...classes[t]])))),
    ...chest.map((n) => entry(n, { fits: "brandSet", slot: "chest" }, from("chest", chest))),
    ...backpack.map((n) => entry(n, { fits: "brandSet", slot: "backpack" }, from("backpack", backpack))),
  ];
}

export const readTalents = (csv: string): Record<string, string> =>
  Object.fromEntries(parseCsv(csv).map((r) => [r.name, r.description]));

type Spec = NonNullable<GameData["specializations"]>[number];

// trees: tree id (file name) → CSV. Only "Increases <Stat> by N%" and "+N[%] <Stat>" sentences become stats;
// conditional sentences ("... with Rifles") and stats the model lacks stay text only.
export function readSpecializations(trees: Record<string, string>, talentsCsv: string, statsCsv: string): Spec[] {
  const text = readTalents(talentsCsv);
  const statId = new Map(parseCsv(statsCsv).map((r) => [r.name.toLowerCase(), r.id]));
  const effectOf = (t: string) => {
    const inc = /^Increases (.+) by (\d+(?:\.\d+)?%)$/.exec(t.trim());
    const plus = /^\+ ?(\d+(?:\.\d+)?%?) (.+)$/.exec(t.trim());
    const [name, raw] = inc ? [inc[1], inc[2]] : plus ? [plus[2], plus[1]] : [];
    const id = name && statId.get(name.toLowerCase());
    const roll = id && raw && toRoll(id, raw);
    return roll ? [roll] : [];
  };
  return Object.entries(trees).map(([id, csv]) => {
    const name = id[0].toUpperCase() + id.slice(1);
    const rows = parseCsv(csv);
    return {
      id,
      name,
      hubs: rows.filter((r) => r.type === "hub").map((r) => ({ name: r.name, budget: Number(r.budget), ...(r.parent !== "N/A" && { parent: r.parent }) })),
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

// The catalog and the wiki spell brand names slightly differently ("Golan Gear Ltd" / "Golan Gear", "Ceska" / "Česká").
// Accents and punctuation are dropped; if one is a prefix of the other they count as the same brand.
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

// csv: attributes, brand_sets, gear_sets and the file names in SLOTS. game: for brand and set ids (after withCatalogSets)
export function readGear(csv: Record<string, string>, game: GameData): GearItem[] {
  const attrs = new Map(parseCsv(csv.attributes).map((r) => [r.id, r]));
  const defaultCore = new Map([...parseCsv(csv.brand_sets), ...parseCsv(csv.gear_sets)].map((r) => [r.name, r.default_core_stat_id]));
  // "fixed:<attribute-id>" or "fixed:<attribute-id>:<value>"; no value means the max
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
      // A selectable core becomes the brand's/set's default core, at max value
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

// Gear's selectable attributes (attributes.csv, gear-minor), at max value; category offensive/defensive/skill; protoMax: top value on a Prototype piece (its range starts at the High-End max)
export const readGearAttributes = (csv: string) =>
  parseCsv(csv).flatMap((r) => {
    const roll = r.compatibility.split("|").includes("gear-minor") && toRoll(r.stat_id, r.range_max);
    return roll ? [{ category: r.category, roll, protoMax: toRoll(r.stat_id, r.proto_max)?.value }] : [];
  });

// gear_mods.csv: every mod at max value; category offensive/defensive/skill
export const readGearMods = (csv: string) =>
  parseCsv(csv).flatMap((r) => {
    const roll = toRoll(r.stat_id, r.range_max);
    return roll ? [{ category: r.category, roll }] : [];
  });

// A hand-written set stays; the catalog set of the same name is not added
// Augments: "1.6%" style values; the level count follows from min, max and the step per level
export const readAugments = (csv: string) =>
  parseCsv(csv).flatMap((r) => {
    const id = AugmentId.safeParse(r.name.toLowerCase());
    if (!id.success) return [];
    const [base, max, step] = [r.min_value, r.max_value, r.fidelity].map((v) => parseFloat(v));
    return [{ id: id.data, name: r.name, text: r.description, base, step, maxLevel: Math.round((max - base) / step) + 1 }];
  });

export function withCatalogSets(game: GameData, sets: BonusSet[]): GameData {
  const have = new Set(game.gearSets.map((s) => s.name));
  return { ...game, gearSets: [...game.gearSets, ...sets.filter((s) => !have.has(s.name))] };
}
