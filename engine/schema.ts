import { z } from "zod";

export const StatKey = z.enum([
  "weaponDamage",
  "armor",
  "skillTier",
  "criticalHitChance",
  "criticalHitDamage",
  "headshotDamage",
  "healthDamage",
  "armorDamage",
  "protectionFromElites",
  "weaponHandling",
  "rateOfFire",
  "magazineSize",
  "stability",
  "reloadSpeed",
  "assaultRifleDamage",
  "smgDamage",
  "lmgDamage",
  "marksmanRifleDamage",
  "rifleDamage",
  "shotgunDamage",
  "pistolDamage",
  // Damage to target out of cover (DTOC): counts for the share of the time the target is out of cover
  "outOfCoverDamage",
  // Everything below is only summed and shown; apart from magazine percent it does not enter the DPS model
  "magazineSizePercent",
  "accuracy",
  "optimalRange",
  "ammoCapacity",
  "totalArmor",
  "health",
  "totalHealth",
  "armorRegen",
  "armorOnKill",
  "hazardProtection",
  "explosiveResistance",
  "pulseResistance",
  "burnResistance",
  "bleedResistance",
  "shockResistance",
  "disruptResistance",
  "blindDeafResistance",
  "disorientResistance",
  "ensnareResistance",
  "incomingRepairs",
  "threat",
  "explosiveDamage",
  "statusEffects",
  "skillDamage",
  "skillHaste",
  "skillDuration",
  "skillHealth",
  "skillEfficiency",
  "repairSkills",
]);
export type StatKey = z.infer<typeof StatKey>;

const Roll = z.object({
  stat: StatKey,
  value: z.number(),
  recalibrated: z.boolean().optional(),
  // Fixed attribute of a named/exotic piece; cannot be recalibrated
  fixed: z.boolean().optional(),
});

const Slot = z.enum(["mask", "chest", "backpack", "gloves", "holster", "kneepads"]);

export const AugmentId = z.enum([
  "echo",
  "paradox",
  "quantum",
  "amalgam",
  "trapper",
  "entropy",
  "anomaly",
  "synesthesia",
  "atomize",
]);
export type AugmentId = z.infer<typeof AugmentId>;

const GearItem = z.object({
  id: z.string(),
  name: z.string(),
  slot: Slot,
  rarity: z.enum(["highEnd", "named", "gearSet", "exotic", "prototype"]),
  brand: z.string().optional(),
  gearSet: z.string().optional(),
  core: z.array(z.object({ type: z.enum(["weaponDamage", "armor", "skillTier"]), value: z.number() })),
  attributes: z.array(Roll),
  talent: z.string().optional(),
  mod: Roll.optional(),
  // Present on a catalog piece; if missing on a hand-written piece it is assumed from the slot (mask/chest/backpack)
  modSlot: z.boolean().optional(),
  augment: z
    .object({
      id: AugmentId,
      level: z.number().int().min(1),
      // The percent shown on the piece's augment line, as read in game; missing: taken from the level (GameData.augments)
      value: z.number().min(0).optional(),
    })
    .optional(),
  expertise: z.number().optional(),
  // Prototype Schematic on the piece. attributes already hold its replaced and set values (as the game card shows them);
  // added: its Schematic Attribute lines; before: the attributes before it, so removing it restores them (missing when typed in from the game)
  // talentBefore: a talent Schematic is on the piece; talent holds the new talent and this the one it replaced (no before: it changes no attribute)
  schematic: z.object({ name: z.string(), added: z.array(Roll), before: z.array(Roll).optional(), talentBefore: z.string().optional() }).optional(),
});

export const WeaponType = z.enum(["AR", "SMG", "LMG", "MMR", "Rifle", "Shotgun", "Pistol"]);
export type WeaponType = z.infer<typeof WeaponType>;

const Weapon = z.object({
  id: z.string(),
  name: z.string(),
  type: WeaponType,
  baseDamage: z.number().positive(),
  rpm: z.number().positive(),
  magSize: z.number().min(0),
  reloadSec: z.number().min(0),
  coreAttrs: z.array(Roll),
  attribute: Roll.optional(),
  talent: z.string().optional(),
  mods: z.array(Roll),
  // Selectable mod slots (catalog weapon); type filters the compatible mods, the fitted mod's stats are summed
  modSlots: z
    .array(
      z.object({
        slot: z.enum(["optics", "magazine", "muzzle", "underbarrel"]),
        type: z.string(),
        mod: z.object({ name: z.string(), stats: z.array(Roll) }).optional(),
      }),
    )
    .optional(),
  expertise: z.number().optional(),
  // A Prototype weapon can carry a Schematic; it changes only the third attribute (`attribute` already holds the result).
  // added: its new lines; before: the third attribute before it (none or one), so removing it restores it
  prototype: z.boolean().optional(),
  schematic: z.object({ name: z.string(), added: z.array(Roll), before: z.array(Roll).optional(), talentBefore: z.string().optional() }).optional(),
  note: z.string().optional(),
});

const Pct = z.number().min(0).max(100);

export const Build = z.object({
  name: z.string(),
  gear: z
    .array(GearItem)
    .refine((g) => new Set(g.map((i) => i.slot)).size === g.length, "More than one piece in the same slot"),
  weapon: Weapon,
  // DPS assumptions, all percent: accuracy, headshot rate, share of damage that goes to health
  // mode: an id from GameData.modes; if missing or unknown, augments count as on
  // shieldCover: percent of incoming hits a deployed shield takes; overrides GameData.survival's default
  // eliteShare: percent of incoming hits from elites (Protection from Elites applies); overrides GameData.survival's default
  // events: ids of the GameData.events that are running (a temporary season event); an unknown id is ignored
  // hitsPerSecond: hits the player takes each second while under fire (Quantum's chance rolls on them); overrides GameData.survival's default
  // outOfCoverShare: percent of the time the target is out of cover (Damage to target out of cover applies); overrides GameData's default
  // talentUptime: talent name → percent of the time a conditional talent is up; overrides GameData.talentEffects' default
  assumptions: z.object({ accuracy: Pct, headshotRate: Pct, healthShare: Pct, mode: z.string().optional(), talentUptime: z.record(z.string(), Pct).optional(), eliteShare: Pct.optional(), shieldCover: Pct.optional(), outOfCoverShare: Pct.optional(), hitsPerSecond: z.number().min(0).optional(), events: z.array(z.string()).optional() }),
  // Sources outside gear/weapon: SHD watch, specialization, calibration difference
  // calibrated: difference back-computed from the stat screen. verified: values were read in game.
  other: z.array(
    z.object({
      source: z.string(),
      stats: z.array(Roll),
      calibrated: z.boolean().optional(),
      verified: z.boolean().optional(),
    }),
  ),
  // Up to two skills by variant name (div2hub skills.csv). shieldHealth: the shield health read in game; it replaces the calculated one
  skills: z.array(z.object({ name: z.string(), shieldHealth: z.number().min(0).optional() })).max(2).optional(),
  // Specialization tree (a GameData.specializations id) and node name → tier taken
  specialization: z.object({ id: z.string(), tiers: z.record(z.string(), z.number().int().min(0)) }).optional(),
});
export type Build = z.infer<typeof Build>;

const SetTalent = z.object({
  name: z.string(),
  maxStacks: z.number().optional(),
  perStack: z.number().optional(),
  note: z.string().optional(),
});

const BonusSet = z.object({
  id: z.string(),
  name: z.string(),
  bonuses: z.array(
    z.object({
      pieces: z.number().int().min(1).max(4),
      effects: z.array(Roll),
      talent: z.string().optional(),
      // 1 stack per hit, perStack% total weapon damage per stack; decay tiers in stacks/s
      stacking: z
        .object({
          perStack: z.number(),
          maxStacks: z.number(),
          decay: z.array(z.object({ upTo: z.number(), perSec: z.number() })).min(1),
        })
        .optional(),
    }),
  ),
  // Overrides the stacking values while the set chest/backpack is worn
  chestTalent: SetTalent.optional(),
  backpackTalent: SetTalent.optional(),
});

// How a talent changes weapon damage. Buckets follow the community model (PLAN 2.4.3, not verified in game):
// weaponDamage joins the additive WD pool, totalWeaponDamage the Striker stack multiplier, amplified is its own multiplier.
// uptime: default percent of the time the condition holds (an assumption, not a game value)
export const TalentEffect = z.discriminatedUnion("kind", [
  // withBonusArmor: only while another talent gives bonus armor (Intimidate). uptime: missing means always on (Glass Cannon)
  z.object({ kind: z.literal("buff"), bucket: z.enum(["weaponDamage", "totalWeaponDamage", "amplified"]), value: z.number(), uptime: Pct.optional(), withBonusArmor: z.boolean().optional() }),
  // the damage you take is amplified by this percent (Glass Cannon): it divides the toughness score
  z.object({ kind: z.literal("damageTaken"), value: z.number() }),
  // stacks gained per critical hit, each lasting `seconds`; total weapon damage
  z.object({ kind: z.literal("critStacks"), perStack: z.number(), maxStacks: z.number(), seconds: z.number() }),
  // stacks gained per hit while the condition holds, losing decayPerSec; amplified. bonusArmor: each stack is also this percent of Total Armor as bonus armor
  z.object({ kind: z.literal("hitStacks"), perStack: z.number(), maxStacks: z.number(), decayPerSec: z.number(), uptime: Pct, bonusArmor: z.number().optional() }),
  // changes another worn talent's hitStacks: its stack limit and/or its bonus armor per stack (Heartbreaker's chest and backpack talents)
  z.object({ kind: z.literal("stackMod"), talent: z.string(), maxStacks: z.number().optional(), bonusArmor: z.number().optional() }),
  // the top and bottom half of the magazine fire differently (Measured)
  z.object({
    kind: z.literal("halves"),
    top: z.object({ rateOfFire: z.number(), weaponDamage: z.number() }),
    bottom: z.object({ rateOfFire: z.number(), totalWeaponDamage: z.number() }),
  }),
  // a stat added while the condition holds; values[i] is tier i+1 of a specialization node, the last one where there is no tier
  // weaponTypes: only with these weapon types. uptime: missing means always on
  z.object({ kind: z.literal("stat"), stat: StatKey, values: z.array(z.number()).min(1), uptime: Pct.optional(), weaponTypes: z.array(WeaponType).optional() }),
  // bonus armor as a percent of Total Armor, added to the pool the sudden hits empty. withShield: only while a shield is out.
  // repair: armor refilled, not bonus armor (Unbreakable): it adds to the pool the same way but turns on no withBonusArmor buff
  z.object({ kind: z.literal("bonusArmor"), value: z.number(), uptime: Pct, withShield: z.boolean().optional(), repair: z.boolean().optional() }),
]);
export type TalentEffect = z.infer<typeof TalentEffect>;

// costs[i]: points for tier i+1; texts and effects are per tier. parent: a hub or another node's name; a hub's parent is a node
const Specialization = z.object({
  id: z.string(),
  name: z.string(),
  hubs: z.array(z.object({ name: z.string(), budget: z.number(), parent: z.string().optional() })),
  nodes: z.array(
    z.object({
      name: z.string(),
      parent: z.string().optional(),
      costs: z.array(z.number()).min(1),
      texts: z.array(z.string()),
      effects: z.array(z.array(Roll)),
    }),
  ),
});

export const GameData = z.object({
  season: z.string(),
  notes: z.array(z.string()).optional(),
  modes: z.array(z.object({ id: z.string(), name: z.string(), augments: z.boolean() })),
  caps: z.array(Roll),
  // Temporary game-wide events (Season menu, Events Timeline): the stats one adds and the caps it raises while it runs. A build switches them on by id
  events: z.array(z.object({ id: z.string(), name: z.string(), note: z.string().optional(), stats: z.array(Roll), caps: z.array(Roll) })).optional(),
  base: z.array(Roll),
  gearSets: z.array(BonusSet),
  brands: z.array(BonusSet),
  specializations: z.array(Specialization).optional(),
  // Points added to a tree's total once every node outside its hubs is fully upgraded (the game's total differs from the catalog's)
  specPointFixes: z.array(z.object({ spec: z.string(), points: z.number(), note: z.string() })).optional(),
  // Skill variants that belong to one tree: usable only with that tree active and the node taken
  specSkills: z.array(z.object({ skill: z.string(), spec: z.string(), node: z.string() })).optional(),
  // Default percent of the time a target is out of cover (an estimate about play, not a game value); missing: DTOC counts 0
  outOfCoverShare: Pct.optional(),
  // Level 40 base armor per slot (before expertise), base health, default share of hits from elites
  // hitsPerSecond: default hits taken each second (an estimate about play). quantum: the augment's damage resistance and how long it lasts (read in game)
  survival: z
    .object({
      slotArmor: z.record(Slot, z.number()),
      baseHealth: z.number(),
      eliteShare: Pct,
      shieldCover: Pct,
      hitsPerSecond: z.number().min(0).optional(),
      quantum: z.object({ resistance: Pct, seconds: z.number().min(0) }).optional(),
    })
    .optional(),
  // Shield health at skill tier 0 and the percent bonus for tiers 1–6 (web, two wikis; not verified in game)
  shields: z.array(z.object({ name: z.string(), baseHealth: z.number(), tierBonus: z.array(z.number()).length(6) })).optional(),
  // Augment value by level: base at level 1, plus step per level, up to maxLevel (div2hub augments.csv)
  augments: z.array(z.object({ id: AugmentId, base: z.number(), step: z.number(), maxLevel: z.number().int() })).optional(),
  // talent: a gear, weapon or set talent's name, or "<Tree> <Node>" for a specialization node. source "game": read on the game's own card
  // effects empty: counted, the catalog's numbers already hold what the talent does (Bullet Hell)
  talentEffects: z.array(z.object({ talent: z.string(), source: z.enum(["library", "div2hub", "game"]), note: z.string().optional(), effects: z.array(TalentEffect) })).optional(),
});
export type GameData = z.infer<typeof GameData>;

// A Prototype Schematic (data/y8/schematics.json, read in game). stat null: the engine has no key for it.
// add: a new line (may stack with the same stat); replace: one attribute becomes this one; set: one attribute goes pct% of the way along its Prototype range
// fits weapon: weaponType missing means any weapon; fits prototype: any Prototype item, gear or weapon
const SchematicEffect = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("add"), stat: StatKey.nullable(), label: z.string(), value: z.number() }),
  z.object({ kind: z.literal("replace"), stat: StatKey.nullable(), label: z.string(), value: z.number() }),
  z.object({ kind: z.literal("set"), pct: Pct }),
  // a talent Schematic: the item's talent becomes `talent`; from: the talents it may replace (the slot's rollable ones, filled when the lists are read)
  z.object({ kind: z.literal("talent"), talent: z.string(), from: z.array(z.string()) }),
]);
export const Schematic = z.object({
  name: z.string(),
  fits: z.enum(["gearSet", "brandSet", "weapon", "prototype"]),
  slot: Slot.optional(),
  weaponType: WeaponType.optional(),
  expertise: z.number().int(),
  effects: z.array(SchematicEffect).min(1),
});
export type Schematic = z.infer<typeof Schematic>;
const Names = z.array(z.string());
// talentSchematics: talent Schematic names by where they fit; weapon = any weapon
export const SchematicFile = z.object({
  notes: z.array(z.string()),
  schematics: z.array(Schematic),
  talentSchematics: z.object({ weapon: Names, AR: Names, LMG: Names, Rifle: Names, MMR: Names, SMG: Names, Shotgun: Names, Pistol: Names, chest: Names, backpack: Names }),
});
export type SchematicFile = z.infer<typeof SchematicFile>;
