import type { Build, GameData } from "./schema";
import { aggregate } from "./stats";

// Total Armor and Health as the stat screen shows them (PLAN.md 3.2), and how many sudden hits they take.
// score = (armor + health) / average damage factor per hit; armor is a pool emptied before health, it does not reduce damage
export function survival(build: Build, game: GameData) {
  const d = game.survival;
  const s = aggregate(build, game);
  const t = (k: keyof typeof s.totals) => s.totals[k] ?? 0;
  // Each piece has a base armor by slot; expertise adds 1% of it per grade. Armor cores are in the armor total.
  const itemArmor = build.gear.reduce((sum, g) => sum + (d?.slotArmor[g.slot] ?? 0) * (1 + (g.expertise ?? 0) / 100), 0);
  // shortcut: brand Total Armor % and +% Health are added to the watch's 10%; how the game combines them is not verified
  const armor = (itemArmor + t("armor")) * (1 + t("totalArmor") / 100);
  // Entropy: health from a percent of Total Armor, added before the watch's +10% Health (matches the in-game screen)
  // Augments are off in Raid, Incursion, Dark Zone and Conflict (PLAN 1.3)
  const augmentsOn = game.modes.find((m) => m.id === build.assumptions.mode)?.augments ?? true;
  const entropy = !augmentsOn ? 0 : build.gear.reduce((sum, g) => sum + (g.augment?.id === "entropy" ? (g.augment.value ?? 0) : 0), 0);
  const health = ((d?.baseHealth ?? 0) + t("health") + (entropy / 100) * armor) * (1 + t("totalHealth") / 100);
  const pfe = Math.min(t("protectionFromElites"), game.caps.find((c) => c.stat === "protectionFromElites")?.value ?? 100);
  const eliteShare = build.assumptions.eliteShare ?? d?.eliteShare ?? 0;
  const factor = (eliteShare / 100) * (1 - pfe / 100) + (1 - eliteShare / 100);
  return { armor, health, pfe, eliteShare, score: (armor + health) / factor, armorRegen: t("armorRegen"), armorOnKill: t("armorOnKill") };
}
