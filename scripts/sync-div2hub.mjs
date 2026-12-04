// Copies the div2hub/game-data CSVs from a pinned commit into data/div2hub/ as they are.
// To update, change COMMIT, run `npm run data:sync`, run the tests.
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const COMMIT = "ad478ec7dadd8b62a495a08359fbcf3fee54b7fb";
const FILES = [
  "LICENSE",
  "attributes.csv",
  "augments.csv",
  "gear/backpacks.csv",
  "gear/brand_sets.csv",
  "gear/chests.csv",
  "gear/gear_sets.csv",
  "gear/gear_mods.csv",
  "gear/gear_talents.csv",
  "gear/gloves.csv",
  "gear/holsters.csv",
  "gear/knees.csv",
  "gear/masks.csv",
  "skills/skills.csv",
  "specializations/demolitionist.csv",
  "specializations/firewall.csv",
  "specializations/gunner.csv",
  "specializations/sharpshooter.csv",
  "specializations/specialization_talents.csv",
  "specializations/survivalist.csv",
  "specializations/technician.csv",
  "stats.csv",
  "weapons/assault_rifles.csv",
  "weapons/lmgs.csv",
  "weapons/mmrs.csv",
  "weapons/pistols.csv",
  "weapons/rifles.csv",
  "weapons/shotguns.csv",
  "weapons/smgs.csv",
  "weapons/weapon_mods.csv",
  "weapons/weapon_talents.csv",
];
const out = join(import.meta.dirname, "..", "data", "div2hub");

for (const f of FILES) {
  const res = await fetch(`https://raw.githubusercontent.com/div2hub/game-data/${COMMIT}/${f}`);
  if (!res.ok) throw new Error(`${f}: HTTP ${res.status}`);
  const target = join(out, f);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, await res.text());
  console.log("ok", f);
}
