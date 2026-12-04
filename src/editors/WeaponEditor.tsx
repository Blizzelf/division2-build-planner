import { catalogWeaponAttributes, catalogWeaponMods, catalogWeapons } from "../../engine/div2hub";
import { WeaponType } from "../../engine/schema";
import { LABEL, RARITY, WEAPON_SLOT, effect } from "../labels";
import { useApp } from "../state";
import { Field, Num, RollRow, Talent, isCounted } from "../ui";

export function WeaponEditor() {
  const { build, edit, t, fmt } = useApp();
  const w = build.weapon;
  return (
    <section className="card weapon">
      <header>
        <span className="slot">{t("weapon.title", { type: w.type })}</span>
        <h2>{w.name}</h2>
      </header>
      {w.talent && <Talent name={w.talent} note={t(isCounted(w.talent) ? "talent.inDps" : "talent.notCounted")} />}
      <label className="stack">
        <span>{t("weapon.pick")}</span>
        <select
          value=""
          onChange={(e) => {
            const c = catalogWeapons[Number(e.target.value)];
            if (c) edit((b) => void (b.weapon = { ...structuredClone(c.weapon), expertise: b.weapon.expertise }));
          }}
        >
          <option value="">{t("weapon.pickHint")}</option>
          {WeaponType.options.map((type) => (
            <optgroup key={type} label={type}>
              {catalogWeapons.map(
                (c, i) =>
                  c.weapon.type === type && (
                    <option key={i} value={i}>
                      {c.weapon.name}
                      {c.rarity !== "highEnd" && ` (${RARITY[c.rarity]})`}
                    </option>
                  ),
              )}
            </optgroup>
          ))}
        </select>
      </label>
      {w.note && (
        <details className="hint">
          <summary>{t("weapon.note")}</summary>
          {w.note}
        </details>
      )}
      <div className="cols">
        <div>
          <Field label={t("weapon.baseDamage")} value={w.baseDamage} onChange={(v) => edit((b) => void (b.weapon.baseDamage = v))} />
          <Field label={t("weapon.baseRpm")} value={w.rpm} onChange={(v) => edit((b) => void (b.weapon.rpm = v))} />
          <Field label={t("weapon.baseMag")} value={w.magSize} onChange={(v) => edit((b) => void (b.weapon.magSize = Math.max(0, v)))} />
          <Field label={t("weapon.baseReload")} value={w.reloadSec} onChange={(v) => edit((b) => void (b.weapon.reloadSec = Math.max(0, v)))} />
          <Field label={t("common.expertise")} value={w.expertise ?? 0} onChange={(v) => edit((b) => void (b.weapon.expertise = v))} />
        </div>
        <div>
          {w.coreAttrs.map((r, j) => (
            <RollRow key={`c${j}`} roll={r} onChange={(r) => edit((b) => void (b.weapon.coreAttrs[j] = r))} />
          ))}
          <div className="row">
            <select
              aria-label={t("weapon.attrAria")}
              value={w.attribute?.stat ?? ""}
              onChange={(e) =>
                edit((b) => {
                  const a = catalogWeaponAttributes.find((a) => a.stat === e.target.value);
                  if (a) b.weapon.attribute = { ...a };
                  else delete b.weapon.attribute;
                })
              }
            >
              <option value="">{t("weapon.noAttr")}</option>
              {/* a named weapon's fixed attribute may not be in the list */}
              {w.attribute && !catalogWeaponAttributes.some((a) => a.stat === w.attribute!.stat) && (
                <option value={w.attribute.stat}>{LABEL[w.attribute.stat]}</option>
              )}
              {catalogWeaponAttributes.map((a) => (
                <option key={a.stat} value={a.stat}>
                  {effect(a, fmt)}
                </option>
              ))}
            </select>
            {w.attribute && <Num label={t("weapon.attrValue")} value={w.attribute.value} onChange={(v) => edit((b) => void (b.weapon.attribute!.value = v))} />}
          </div>
          {w.modSlots?.map((s, j) => (
            <label key={s.slot} className="row">
              <span>{WEAPON_SLOT[s.slot]}</span>
              <select
                aria-label={t("weapon.modAria", { slot: WEAPON_SLOT[s.slot] })}
                value={s.mod?.name ?? ""}
                onChange={(e) =>
                  edit((b) => {
                    const m = catalogWeaponMods.find((m) => m.name === e.target.value);
                    const slot = b.weapon.modSlots![j];
                    if (m) slot.mod = { name: m.name, stats: structuredClone(m.stats) };
                    else delete slot.mod;
                  })
                }
              >
                <option value="">{t("weapon.noMod")}</option>
                {catalogWeaponMods.map(
                  (m) =>
                    m.category === s.slot &&
                    m.compatibility.includes(s.type) && (
                      <option key={m.name} value={m.name}>
                        {m.name}: {m.stats.map((r) => effect(r, fmt)).join(", ") || t("weapon.modNoModel")}
                      </option>
                    ),
                )}
              </select>
            </label>
          ))}
          {w.mods.map((r, j) => (
            <RollRow
              key={`m${j}`}
              roll={r}
              onChange={(r) => edit((b) => void (b.weapon.mods[j] = r))}
              onRemove={() => edit((b) => void b.weapon.mods.splice(j, 1))}
            />
          ))}
          <div className="actions">
            <button type="button" className="small" onClick={() => edit((b) => void b.weapon.mods.push({ stat: "criticalHitChance", value: 0 }))}>
              {t("weapon.addMod")}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
