// data/div2hub altındaki CSV'leri (npm run data:sync) Vite ?raw ile yükler
import attributes from "../data/div2hub/attributes.csv?raw";
import gearSets from "../data/div2hub/gear/gear_sets.csv?raw";
import assault_rifles from "../data/div2hub/weapons/assault_rifles.csv?raw";
import lmgs from "../data/div2hub/weapons/lmgs.csv?raw";
import mmrs from "../data/div2hub/weapons/mmrs.csv?raw";
import pistols from "../data/div2hub/weapons/pistols.csv?raw";
import rifles from "../data/div2hub/weapons/rifles.csv?raw";
import shotguns from "../data/div2hub/weapons/shotguns.csv?raw";
import smgs from "../data/div2hub/weapons/smgs.csv?raw";
import weapon_mods from "../data/div2hub/weapons/weapon_mods.csv?raw";
import { readGearSets, readWeapons } from "./catalog";

export const catalogWeapons = readWeapons({ attributes, weapon_mods, assault_rifles, lmgs, mmrs, pistols, rifles, shotguns, smgs });
export const catalogSets = readGearSets(gearSets);
