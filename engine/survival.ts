import type { Build, GameData } from "./schema";
import { aggregate, augmentValue, capOf } from "./stats";
import { hitStacks } from "./cycle";
import { activeTalents } from "./talents";

const clampTier = (n: number) => Math.max(0, Math.min(6, Math.floor(n)));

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
  const entropy = !augmentsOn ? 0 : build.gear.reduce((sum, g) => sum + (g.augment?.id === "entropy" ? augmentValue(g.augment, game) : 0), 0);
  const health = ((d?.baseHealth ?? 0) + t("health") + (entropy / 100) * armor) * (1 + t("totalHealth") / 100);
  const pfe = Math.min(t("protectionFromElites"), capOf(s, "protectionFromElites"));
  // Shield: tier = skill tier + armor cores (two wikis), at most 6; Skill Health % adds to the tier bonus (one hint: The Forge)
  // A tier is a whole step: a typed 1.5 counts as 1
  const tier = clampTier(t("skillTier") + build.gear.reduce((n, g) => n + g.core.filter((c) => c.type === "armor").length, 0));
  // A tree's own skill (the Striker Shield of Firewall) works only with that tree active and its node taken
  const lockedSkills = (build.skills ?? []).flatMap((sk) => {
    const r = game.specSkills?.find((x) => x.skill === sk.name);
    const open = r && build.specialization?.id === r.spec && (build.specialization.tiers[r.node] ?? 0) > 0;
    return r && !open ? [{ skill: sk.name, spec: game.specializations?.find((x) => x.id === r.spec)?.name ?? r.spec, node: r.node }] : [];
  });
  const shields = (build.skills ?? []).flatMap((sk) => {
    const def = game.shields?.find((x) => x.name === sk.name);
    if (!def || lockedSkills.some((l) => l.skill === sk.name)) return [];
    const bonus = tier > 0 ? def.tierBonus[tier - 1] : 0;
    const fromGame = (sk.shieldHealth ?? 0) > 0;
    return [{ name: def.name, tier, health: fromGame ? sk.shieldHealth! : def.baseHealth * (1 + (bonus + t("skillHealth")) / 100), fromGame }];
  });
  // Only one shield is out at a time
  const shield = shields.sort((a, b) => b.health - a.health)[0];

  // shortcut: bonus armor joins the pool like armor, at value × uptime; how the game layers it is not verified
  // bonusSources: talents that give bonus armor now (a repair is not one), for buffs that need it (Intimidate)
  let bonusArmor = 0;
  let damageTaken = 0;
  const bonusSources: string[] = [];
  for (const name of activeTalents(build, game))
    for (const e of game.talentEffects?.find((x) => x.talent === name)?.effects ?? []) {
      if (e.kind === "damageTaken") damageTaken += e.value;
      // stacks that are bonus armor too (Heartstopper): percent per stack × the average stacks of sustained fire × the share of hits that count
      const h = e.kind === "hitStacks" ? hitStacks(build, game, name) : undefined;
      // a source of bonus armor only while it gives some (no hit on a pulsed enemy: none, and Intimidate stays off)
      const fromStacks = h ? armor * (h.bonusArmor / 100) * h.average * h.uptime : 0;
      if (fromStacks > 0) {
        bonusArmor += fromStacks;
        bonusSources.push(name);
      }
      if (e.kind !== "bonusArmor" || (e.withShield && !shield)) continue;
      bonusArmor += armor * (e.value / 100) * ((build.assumptions.talentUptime?.[name] ?? e.uptime) / 100);
      if (!e.repair) bonusSources.push(name);
    }
  const eliteShare = build.assumptions.eliteShare ?? d?.eliteShare ?? 0;
  const factor = (eliteShare / 100) * (1 - pfe / 100) + (1 - eliteShare / 100);
  // Quantum (estimated model, PLAN.md 3.2): the pieces' chances add; while the bonus is off each hit rolls the chance, and once on it
  // lasts `seconds` and cannot refresh. Out of every 1/p + rate × seconds hits, rate × seconds are resisted.
  const chance = !augmentsOn ? 0 : Math.min(100, build.gear.reduce((sum, g) => sum + (g.augment?.id === "quantum" ? augmentValue(g.augment, game) : 0), 0));
  const during = (build.assumptions.hitsPerSecond ?? d?.hitsPerSecond ?? 0) * (d?.quantum?.seconds ?? 0) * (chance / 100);
  // a rate large enough to overflow means every hit is resisted, not NaN
  const quantum = { chance, uptime: (Number.isFinite(during) ? during / (1 + during) : 1) * 100 };
  // shortcut: damage taken (Glass Cannon) is one more divisor; how it stacks with PfE and Quantum is not verified
  const taken = 1 + damageTaken / 100;
  const score = (armor + bonusArmor + health) / (factor * taken * (1 - ((d?.quantum?.resistance ?? 0) / 100) * (quantum.uptime / 100)));

  // Hits the build takes with a shield up: the shield breaks first (score + shield) or the player falls first (score / (1 − cover))
  const cover = (build.assumptions.shieldCover ?? d?.shieldCover ?? 0) / 100;
  const scoreWithShield = shield ? Math.min(score + shield.health / taken, cover < 1 ? score / (1 - cover) : Infinity) : score;
  return { armor, bonusArmor, bonusSources, damageTaken, health, pfe, eliteShare, quantum, score, shield, lockedSkills, shieldCover: cover * 100, scoreWithShield, armorRegen: t("armorRegen"), armorOnKill: t("armorOnKill") };
}
