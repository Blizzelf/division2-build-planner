// Loads the CSVs under data/div2hub (npm run data:sync) with Vite ?raw
import attributes from "../data/div2hub/attributes.csv?raw";
import augments from "../data/div2hub/augments.csv?raw";
import backpacks from "../data/div2hub/gear/backpacks.csv?raw";
import brand_sets from "../data/div2hub/gear/brand_sets.csv?raw";
import chests from "../data/div2hub/gear/chests.csv?raw";
import gear_mods from "../data/div2hub/gear/gear_mods.csv?raw";
import gear_sets from "../data/div2hub/gear/gear_sets.csv?raw";
import gear_talents from "../data/div2hub/gear/gear_talents.csv?raw";
import gloves from "../data/div2hub/gear/gloves.csv?raw";
import holsters from "../data/div2hub/gear/holsters.csv?raw";
import knees from "../data/div2hub/gear/knees.csv?raw";
import masks from "../data/div2hub/gear/masks.csv?raw";
import skills from "../data/div2hub/skills/skills.csv?raw";
import demolitionist from "../data/div2hub/specializations/demolitionist.csv?raw";
import firewall from "../data/div2hub/specializations/firewall.csv?raw";
import gunner from "../data/div2hub/specializations/gunner.csv?raw";
import sharpshooter from "../data/div2hub/specializations/sharpshooter.csv?raw";
import specialization_talents from "../data/div2hub/specializations/specialization_talents.csv?raw";
import survivalist from "../data/div2hub/specializations/survivalist.csv?raw";
import technician from "../data/div2hub/specializations/technician.csv?raw";
import stats from "../data/div2hub/stats.csv?raw";
import assault_rifles from "../data/div2hub/weapons/assault_rifles.csv?raw";
import lmgs from "../data/div2hub/weapons/lmgs.csv?raw";
import mmrs from "../data/div2hub/weapons/mmrs.csv?raw";
import pistols from "../data/div2hub/weapons/pistols.csv?raw";
import rifles from "../data/div2hub/weapons/rifles.csv?raw";
import shotguns from "../data/div2hub/weapons/shotguns.csv?raw";
import smgs from "../data/div2hub/weapons/smgs.csv?raw";
import weapon_mods from "../data/div2hub/weapons/weapon_mods.csv?raw";
import weapon_talents from "../data/div2hub/weapons/weapon_talents.csv?raw";
import gameJson from "../data/y8/game.json";
import schematicsJson from "../data/y8/schematics.json";
import gameTalents from "../data/y8/talents.json";
import { parseCsv, readAugments, readGear, readGearAttributes, readGearMods, readGearSets, readSpecializations, readTalentPlaces, readTalents, readWeaponAttributes, readWeaponMods, readWeaponProtoRanges, readWeapons, talentSchematics, withCatalogSets, type TalentPlace } from "./catalog";
import { GameData, SchematicFile, type StatKey } from "./schema";

// The nine augments with their game text and value table
export const catalogAugments = readAugments(augments);
export const catalogWeapons = readWeapons({ attributes, weapon_mods, assault_rifles, lmgs, mmrs, pistols, rifles, shotguns, smgs });
export const catalogWeaponMods = readWeaponMods(weapon_mods);
// Read in game, differs from div2hub: the weapon's third attribute Health Damage tops at 9.5 on High-End, not 10
// (Library screen; a ProtoLab preview confirms the Prototype range 9.5 to 14.5: PLAN.md 3.3)
const GAME_WEAPON_MINOR: Partial<Record<StatKey, number>> = { healthDamage: 9.5 };
export const catalogWeaponAttributes = readWeaponAttributes(attributes).map((a) => ({ ...a, value: GAME_WEAPON_MINOR[a.stat] ?? a.value }));
export const catalogSets = readGearSets(gear_sets);
export const catalogGearMods = readGearMods(gear_mods);
export const catalogGearAttributes = readGearAttributes(attributes);
// A Prototype attribute rolls between the High-End maximum and the Prototype maximum; undefined for a stat that is no gear attribute
export const protoRangeOf = (stat: StatKey) => {
  const a = catalogGearAttributes.find((x) => x.roll.stat === stat);
  return a?.protoMax === undefined ? undefined : { min: a.roll.value, max: a.protoMax };
};
const weaponProtoRanges = new Map(readWeaponProtoRanges(attributes).map(([stat, r]) => [stat, { ...r, min: GAME_WEAPON_MINOR[stat] ?? r.min }]));
// The same for a Prototype weapon's third attribute
export const weaponProtoRangeOf = (stat: StatKey) => weaponProtoRanges.get(stat);
// Attribute Schematics read in game (data/y8/schematics.json)
const schematicFile = SchematicFile.parse(schematicsJson);
export const catalogSchematics = schematicFile.schematics;
// The talents a chest, a backpack or a weapon class can roll (div2hub, web); a fixed talent is in no list
const talentPlaces = readTalentPlaces(gear_talents, weapon_talents);
export const catalogFreeTalents = (where: TalentPlace) => talentPlaces[where];
// Talent Schematics (names read in game), kept apart from the attribute ones
export const catalogTalentSchematics = talentSchematics(schematicFile.talentSchematics, talentPlaces);
export const catalogAllSchematics = [...catalogSchematics, ...catalogTalentSchematics];
// Skill variant names only; div2hub has no skill numbers
export const catalogSkills = parseCsv(skills).map((r) => ({ name: r.name, skill: r.skill }));
// Gear and weapon talents in one dictionary; the names do not clash
// Game text read from the Library (data/y8/library.md) overrides the div2hub text
export const catalogTalents: Record<string, string> = { ...readTalents(gear_talents), ...readTalents(weapon_talents), ...gameTalents };
// Game data + the catalog's 29 sets and 6 specialization trees; the UI uses this
export const catalogGame = {
  ...withCatalogSets(GameData.parse(gameJson), catalogSets),
  specializations: readSpecializations(
    { demolitionist, firewall, gunner, sharpshooter, survivalist, technician },
    specialization_talents,
    stats,
  ),
  augments: catalogAugments.map(({ id, base, step, maxLevel }) => ({ id, base, step, maxLevel })),
};
export const catalogGear = readGear(
  { attributes, brand_sets, gear_sets, masks, chests, backpacks, gloves, holsters, knees },
  catalogGame,
);
