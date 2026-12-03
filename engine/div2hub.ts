// data/div2hub altındaki CSV'leri (npm run data:sync) Vite ?raw ile yükler
import attributes from "../data/div2hub/attributes.csv?raw";
import backpacks from "../data/div2hub/gear/backpacks.csv?raw";
import brand_sets from "../data/div2hub/gear/brand_sets.csv?raw";
import chests from "../data/div2hub/gear/chests.csv?raw";
import gear_sets from "../data/div2hub/gear/gear_sets.csv?raw";
import gear_talents from "../data/div2hub/gear/gear_talents.csv?raw";
import gloves from "../data/div2hub/gear/gloves.csv?raw";
import holsters from "../data/div2hub/gear/holsters.csv?raw";
import knees from "../data/div2hub/gear/knees.csv?raw";
import masks from "../data/div2hub/gear/masks.csv?raw";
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
import { readGear, readGearSets, readTalents, readWeapons, withCatalogSets } from "./catalog";
import { GameData } from "./schema";

export const catalogWeapons = readWeapons({ attributes, weapon_mods, assault_rifles, lmgs, mmrs, pistols, rifles, shotguns, smgs });
export const catalogSets = readGearSets(gear_sets);
// Gear ve silah yetenekleri tek sözlükte; adlar çakışmıyor
export const catalogTalents = { ...readTalents(gear_talents), ...readTalents(weapon_talents) };
// Oyun verisi + katalogdaki 29 set; arayüz bunu kullanır
export const catalogGame = withCatalogSets(GameData.parse(gameJson), catalogSets);
export const catalogGear = readGear(
  { attributes, brand_sets, gear_sets, masks, chests, backpacks, gloves, holsters, knees },
  catalogGame,
);
