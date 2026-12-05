import type { Build, StatKey } from "../engine/schema";
import type { Key } from "./i18n";

export type Gear = Build["gear"][number];
export type Roll = Gear["attributes"][number];

// The game's English names, so they compare one to one with the stat screen. Same in both languages.
export const LABEL: Record<StatKey, string> = {
  weaponDamage: "Weapon Damage",
  armor: "Armor",
  skillTier: "Skill Tier",
  criticalHitChance: "Critical Hit Chance",
  criticalHitDamage: "Critical Hit Damage",
  headshotDamage: "Headshot Damage",
  healthDamage: "Health Damage",
  armorDamage: "Armor Damage",
  outOfCoverDamage: "Damage to Target out of Cover",
  protectionFromElites: "Protection from Elites",
  weaponHandling: "Weapon Handling",
  rateOfFire: "Rate of Fire",
  magazineSize: "Magazine Size",
  stability: "Stability",
  reloadSpeed: "Reload Speed",
  assaultRifleDamage: "Assault Rifle Damage",
  smgDamage: "SMG Damage",
  lmgDamage: "LMG Damage",
  marksmanRifleDamage: "Marksman Rifle Damage",
  rifleDamage: "Rifle Damage",
  shotgunDamage: "Shotgun Damage",
  pistolDamage: "Pistol Damage",
  magazineSizePercent: "Magazine Size %",
  accuracy: "Accuracy",
  optimalRange: "Optimal Range",
  ammoCapacity: "Ammo Capacity",
  totalArmor: "Total Armor %",
  health: "Health",
  totalHealth: "Total Health %",
  armorRegen: "Armor Regeneration",
  armorOnKill: "Armor on Kill",
  hazardProtection: "Hazard Protection",
  explosiveResistance: "Explosive Resistance",
  pulseResistance: "Pulse Resistance",
  burnResistance: "Burn Resistance",
  bleedResistance: "Bleed Resistance",
  shockResistance: "Shock Resistance",
  disruptResistance: "Disrupt Resistance",
  blindDeafResistance: "Blind/Deaf Resistance",
  disorientResistance: "Disorient Resistance",
  ensnareResistance: "Ensnare Resistance",
  incomingRepairs: "Incoming Repairs",
  threat: "Threat",
  explosiveDamage: "Explosive Damage",
  statusEffects: "Status Effects",
  skillDamage: "Skill Damage",
  skillHaste: "Skill Haste",
  skillDuration: "Skill Duration",
  skillHealth: "Skill Health",
  skillEfficiency: "Skill Efficiency",
  repairSkills: "Repair Skills",
};
// Short names: for tiles and suggestion rows
export const SHORT: Partial<Record<StatKey, string>> = {
  weaponDamage: "WD",
  criticalHitChance: "CHC",
  criticalHitDamage: "CHD",
  headshotDamage: "HSD",
  outOfCoverDamage: "DTOC",
  protectionFromElites: "PfE",
  weaponHandling: "WH",
};
export const FLAT = new Set<StatKey>(["armor", "health", "skillTier", "magazineSize", "armorRegen"]);

export const SLOT_KEYS: [Gear["slot"], Key][] = [
  ["mask", "slot.mask"],
  ["chest", "slot.chest"],
  ["backpack", "slot.backpack"],
  ["gloves", "slot.gloves"],
  ["holster", "slot.holster"],
  ["kneepads", "slot.kneepads"],
];
export const RARITY: Record<Gear["rarity"], string> = {
  highEnd: "High-End",
  named: "Named",
  gearSet: "Gear Set",
  exotic: "Exotic",
  prototype: "Prototype",
};
export const MOD_GROUPS: [string, string][] = [
  ["offensive", "Offensive"],
  ["defensive", "Defensive"],
  ["skill", "Skill"],
];
export const MOD_SLOTS = new Set<Gear["slot"]>(["mask", "chest", "backpack"]);
export const WEAPON_SLOT = { optics: "Optics", magazine: "Magazine", muzzle: "Muzzle", underbarrel: "Underbarrel" };

type Fmt = (n: number, digits: number) => string;
const amount = (r: Roll, fmt: Fmt) => `${fmt(Math.abs(r.value), FLAT.has(r.stat) ? 0 : 1)}${FLAT.has(r.stat) ? "" : "%"}`;
// "Critical Hit Damage +12.0%"
export const effect = (r: Roll, fmt: Fmt) => `${LABEL[r.stat]} ${r.value < 0 ? "−" : "+"}${amount(r, fmt)}`;
// "CHD 12" (full name if there is no short one)
export const brief = (r: Roll, fmt: Fmt) => `${SHORT[r.stat] ?? LABEL[r.stat]} ${fmt(r.value, FLAT.has(r.stat) || Number.isInteger(r.value) ? 0 : 1)}`;
// What the Schematic did to the item's lines: "HSD 14 → HSD 15, + CHD 2.6". A line replaced by a stat with no key is gone: "HSD 14 → –"
// A talent Schematic changed the talent only: "Glass Cannon → Obliterate"
export const schematicChange = (g: Pick<Gear, "attributes" | "schematic" | "talent">, fmt: Fmt) => {
  if (g.schematic?.talentBefore !== undefined) return `${g.schematic.talentBefore} → ${g.talent}`;
  const before = g.schematic?.before ?? [];
  const same = (a: Roll, b?: Roll) => a.stat === b?.stat && a.value === b.value;
  const swaps =
    before.length === g.attributes.length
      ? before.flatMap((a, i) => (same(a, g.attributes[i]) ? [] : [`${brief(a, fmt)} → ${brief(g.attributes[i], fmt)}`]))
      : before.flatMap((a) => (g.attributes.some((b) => same(a, b)) ? [] : [`${brief(a, fmt)} → –`]));
  return [...swaps, ...(g.schematic?.added ?? []).map((a) => `+ ${brief(a, fmt)}`)].join(", ");
};
// The weapon's one changeable line is its third attribute
export const weaponSchematicChange = (w: Build["weapon"], fmt: Fmt) => schematicChange({ attributes: w.attribute ? [w.attribute] : [], schematic: w.schematic, talent: w.talent }, fmt);
