import { augmentValue } from "../../engine/augments";
import { catalogAugments, catalogGear, catalogGearMods } from "../../engine/div2hub";
import { AugmentId } from "../../engine/schema";
import { LABEL, MOD_GROUPS, MOD_SLOTS, RARITY, effect, type Gear } from "../labels";
import { game, useApp } from "../state";
import { Num, RollRow, Talent, talentTag } from "../ui";

// Picking replaces the piece in the slot with the catalog one; expertise and augment are reset
function GearPicker({ slot, slotName, onPick }: { slot: Gear["slot"]; slotName: string; onPick: (g: Gear) => void }) {
  const { t } = useApp();
  const items = catalogGear.filter((g) => g.slot === slot);
  return (
    <select
      aria-label={t("gear.pickAria", { slot: slotName })}
      value=""
      onChange={(e) => {
        const g = items[Number(e.target.value)];
        if (g) onPick(structuredClone(g));
      }}
    >
      <option value="">{t("gear.pick")}</option>
      {(["exotic", "named", "gearSet", "highEnd"] as const).map((rarity) => (
        <optgroup key={rarity} label={RARITY[rarity]}>
          {items.map((g, i) => g.rarity === rarity && <option key={i} value={i}>{g.name}</option>)}
        </optgroup>
      ))}
    </select>
  );
}

export function GearEditor({ slot, slotName }: { slot: Gear["slot"]; slotName: string }) {
  const { build, edit, t, fmt } = useApp();
  const i = build.gear.findIndex((g) => g.slot === slot);
  const g = build.gear[i];
  const pick = (p: Gear) =>
    edit((b) => {
      const j = b.gear.findIndex((x) => x.slot === slot);
      if (j < 0) b.gear.push(p);
      else b.gear[j] = p;
    });
  if (!g)
    return (
      <section className="card">
        <span className="slot">{slotName}</span>
        <p className="hint">{t("gear.empty")}</p>
        <GearPicker slot={slot} slotName={slotName} onPick={pick} />
      </section>
    );
  return (
    <section className="card">
      <header>
        <span className="slot">
          {slotName}, {RARITY[g.rarity]}
        </span>
        <h2>{g.name}</h2>
      </header>
      {g.talent && <Talent name={g.talent} note={t(talentTag(g.talent))} />}
      <GearPicker slot={slot} slotName={slotName} onPick={pick} />
      <select
        aria-label={t("gear.setAria", { slot: slotName })}
        value={g.gearSet ? `gearSet:${g.gearSet}` : g.brand ? `brand:${g.brand}` : ""}
        onChange={(e) =>
          edit((b) => {
            const x = b.gear[i];
            delete x.gearSet;
            delete x.brand;
            const [kind, id] = e.target.value.split(":");
            if (id) x[kind as "gearSet" | "brand"] = id;
          })
        }
      >
        <option value="">{t("gear.noSet")}</option>
        {game.gearSets.map((s) => (
          <option key={s.id} value={`gearSet:${s.id}`}>
            {s.name}
          </option>
        ))}
        {game.brands.map((s) => (
          <option key={s.id} value={`brand:${s.id}`}>
            {s.name}
          </option>
        ))}
      </select>
      {g.core.map((c, j) => (
        <label key={c.type} className={`row core ${c.type}`}>
          <span>{LABEL[c.type]}</span>
          <Num label={`${slotName} ${LABEL[c.type]}`} value={c.value} onChange={(v) => edit((b) => void (b.gear[i].core[j].value = v))} />
        </label>
      ))}
      {g.attributes.map((r, j) => (
        <RollRow
          key={j}
          roll={r}
          onChange={(r) => edit((b) => void (b.gear[i].attributes[j] = r))}
          onRemove={() => edit((b) => void b.gear[i].attributes.splice(j, 1))}
          // One recal slot per piece: ticking one clears the others
          onRecal={(on) =>
            edit((b) =>
              b.gear[i].attributes.forEach((a, k) => {
                if (k === j && on) a.recalibrated = true;
                else delete a.recalibrated;
              }),
            )
          }
        />
      ))}
      <div className="actions">
        <button type="button" className="small" onClick={() => edit((b) => void b.gear[i].attributes.push({ stat: "criticalHitChance", value: 0 }))}>
          {t("gear.addAttr")}
        </button>
      </div>
      {(g.modSlot ?? MOD_SLOTS.has(slot)) && (
        <div className="row augment">
          <select
            aria-label={t("gear.modAria", { slot: slotName })}
            value={g.mod?.stat ?? ""}
            onChange={(e) =>
              edit((b) => {
                const m = catalogGearMods.find((m) => m.roll.stat === e.target.value);
                if (m) b.gear[i].mod = { ...m.roll };
                else delete b.gear[i].mod;
              })
            }
          >
            <option value="">{t("gear.noMod")}</option>
            {MOD_GROUPS.map(([cat, name]) => (
              <optgroup key={cat} label={name}>
                {catalogGearMods.map((m) => m.category === cat && <option key={m.roll.stat} value={m.roll.stat}>{effect(m.roll, fmt)}</option>)}
              </optgroup>
            ))}
          </select>
          {g.mod && <Num label={t("gear.modValue", { slot: slotName })} value={g.mod.value} onChange={(v) => edit((b) => void (b.gear[i].mod!.value = v))} />}
        </div>
      )}
      <div className="row augment">
        <select
          aria-label={t("gear.augAria", { slot: slotName })}
          value={g.augment?.id ?? ""}
          onChange={(e) =>
            edit((b) => {
              const x = b.gear[i];
              if (!e.target.value) delete x.augment;
              else {
                // a new type keeps the item's level (Y8S4) and takes that level's value
                const id = e.target.value as AugmentId;
                const level = x.augment?.level ?? 1;
                x.augment = { id, level, value: augmentValue({ id, level }, game) };
              }
            })
          }
        >
          <option value="">{t("gear.noAug")}</option>
          {AugmentId.options.map((id) => (
            <option key={id} value={id}>
              {id[0].toUpperCase() + id.slice(1)} augment
            </option>
          ))}
        </select>
        {g.augment && (
          <select
            aria-label={t("gear.augLevel", { slot: slotName })}
            value={g.augment.level}
            onChange={(e) =>
              edit((b) => {
                const a = b.gear[i].augment!;
                const level = Number(e.target.value);
                b.gear[i].augment = { id: a.id, level, value: augmentValue({ id: a.id, level }, game) };
              })
            }
          >
            {Array.from({ length: game.augments?.find((x) => x.id === g.augment!.id)?.maxLevel ?? 10 }, (_, n) => (
              <option key={n} value={n + 1}>
                {t("gear.level", { n: n + 1 })}
              </option>
            ))}
          </select>
        )}
        <Num label={t("gear.expertise", { slot: slotName })} value={g.expertise ?? 0} onChange={(v) => edit((b) => void (b.gear[i].expertise = Math.min(100, Math.max(0, Math.round(v)))))} />
        {g.augment && (
          <Num
            label={t("gear.augValue", { slot: slotName })}
            value={g.augment.value ?? 0}
            onChange={(v) => edit((b) => void (b.gear[i].augment!.value = Math.max(0, v)))}
          />
        )}
      </div>
      {g.augment && (
        <p className="hint" lang="en">
          {catalogAugments.find((a) => a.id === g.augment!.id)?.text.replace("{}", `${fmt(augmentValue(g.augment, game), 1)}%`)}
        </p>
      )}
    </section>
  );
}
