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
  // Buradan aşağısı sadece toplanır ve gösterilir; şarjör yüzdesi dışında DPS modeline girmez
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
  // Named/exotic parçanın sabit attribute'u; recal edilemez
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
  // Katalog parçasında var; elle yazılmış parçada yoksa yuvaya göre (maske/göğüs/çanta) varsayılır
  modSlot: z.boolean().optional(),
  augment: z
    .object({
      id: AugmentId,
      level: z.number().int().min(1),
      // Parçanın augment satırında yazan yüzde; seviye tablosu bilinmediği için elle girilir
      value: z.number().min(0).optional(),
    })
    .optional(),
  expertise: z.number().optional(),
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
  // Seçilebilir mod yuvaları (katalog silahı); type uyumlu mod'ları süzer, takılı mod'un stat'ları toplanır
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
  note: z.string().optional(),
});

const Pct = z.number().min(0).max(100);

export const Build = z.object({
  name: z.string(),
  gear: z
    .array(GearItem)
    .refine((g) => new Set(g.map((i) => i.slot)).size === g.length, "Aynı yuvada birden fazla parça"),
  weapon: Weapon,
  // DPS varsayımları, hepsi yüzde: isabet, kafa vuruşu oranı, hasarın cana giden payı
  // mode: GameData.modes içinden bir kimlik; yoksa ya da bilinmiyorsa augment'ler açık sayılır
  assumptions: z.object({ accuracy: Pct, headshotRate: Pct, healthShare: Pct, mode: z.string().optional() }),
  // Gear/silah dışı kaynaklar: SHD watch, specialization, kalibrasyon farkı
  // calibrated: stat ekranından geriye hesaplanan fark. verified: değerler oyun içinden okundu.
  other: z.array(
    z.object({
      source: z.string(),
      stats: z.array(Roll),
      calibrated: z.boolean().optional(),
      verified: z.boolean().optional(),
    }),
  ),
  // Specialization ağacı (GameData.specializations kimliği) ve düğüm adı → alınan kademe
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
      // İsabet başına 1 stack, stack başına %perStack toplam silah hasarı; decay kademeleri stack/sn
      stacking: z
        .object({
          perStack: z.number(),
          maxStacks: z.number(),
          decay: z.array(z.object({ upTo: z.number(), perSec: z.number() })).min(1),
        })
        .optional(),
    }),
  ),
  // Set göğsü/çantası takılıyken stacking değerlerini ezer
  chestTalent: SetTalent.optional(),
  backpackTalent: SetTalent.optional(),
});

// costs[i]: (i+1). kademenin puanı; texts ve effects kademe başına. parent: hub ya da başka düğüm adı
const Specialization = z.object({
  id: z.string(),
  name: z.string(),
  hubs: z.array(z.object({ name: z.string(), budget: z.number() })),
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
  base: z.array(Roll),
  gearSets: z.array(BonusSet),
  brands: z.array(BonusSet),
  specializations: z.array(Specialization).optional(),
});
export type GameData = z.infer<typeof GameData>;
