import { CLASS_CORE } from "../../engine/catalog";
import { catalogAllSchematics, catalogFreeTalents, catalogWeaponAttributes, catalogWeaponMods, catalogWeapons, weaponProtoRangeOf } from "../../engine/div2hub";
import { WeaponType } from "../../engine/schema";
import { isTalentSchematic, markPrototype, pickWeaponSchematic, removeWeaponSchematic, schematicKey, weaponSchematicFits, wornKey } from "../../engine/schematics";
import { LABEL, RARITY, WEAPON_SLOT, effect, weaponSchematicChange } from "../labels";
import { game, useApp } from "../state";
import { Field, Num, RollRow, Talent, isCounted, talentTag } from "../ui";

export function WeaponEditor() {
  const { build, edit, t, fmt } = useApp();
  const w = build.weapon;
  // An ordinary weapon rolls its talent; a named or exotic talent is fixed (it is in no rollable list)
  const swapped = w.schematic?.talentBefore !== undefined;
  const list = catalogFreeTalents(w.type);
  const rolls = !w.talent || swapped || list.includes(w.talent);
  // what fits is judged on the weapon without its Schematic: a talent Schematic no longer fits the talent it put there
  const fitting = catalogAllSchematics.filter((s) => weaponSchematicFits(removeWeaponSchematic(w), s));
  return (
    <section className="card weapon">
      <header>
        <span className="slot">{t("weapon.title", { type: w.type })}</span>
        <h2>{w.name}</h2>
      </header>
      {w.talent && <Talent name={w.talent} note={t(talentTag(w.talent))} />}
      {rolls && (
        <select
          aria-label={t("weapon.talentAria")}
          value={w.talent ?? ""}
          disabled={swapped}
          onChange={(e) =>
            edit((b) => {
              if (e.target.value) b.weapon.talent = e.target.value;
              else delete b.weapon.talent;
            })
          }
        >
          <option value="">{t("talent.none")}</option>
          {/* a talent a Schematic put there may not be one the class rolls */}
          {w.talent && !list.includes(w.talent) && <option value={w.talent}>{w.talent}</option>}
          {list.map((n) => (
            <option key={n} value={n}>
              {isCounted(n) ? t("talent.option", { name: n, tag: t(talentTag(n)) }) : n}
            </option>
          ))}
        </select>
      )}
      {swapped && <p className="hint">{t("talent.bySchematic")}</p>}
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
              {catalogWeaponAttributes.filter((a) => a.stat !== CLASS_CORE[w.type] || a.stat === w.attribute?.stat).map((a) => (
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
      <div className="row augment">
        <label className="check">
          <input
            type="checkbox"
            checked={!!w.prototype}
            onChange={(e) =>
              edit((b) => {
                // unticking takes the Schematic off: only a Prototype weapon carries one
                if (e.target.checked) b.weapon = markPrototype(b.weapon, catalogWeapons.map((c) => c.weapon));
                else {
                  b.weapon = removeWeaponSchematic(b.weapon);
                  delete b.weapon.prototype;
                }
              })
            }
          />
          {t("weapon.proto")}
        </label>
        {w.prototype && (
          <select
            aria-label={t("weapon.schAria")}
            value={wornKey(w.schematic)}
            onChange={(e) =>
              edit((b) => {
                const s = fitting.find((x) => schematicKey(x) === e.target.value);
                b.weapon = s ? pickWeaponSchematic(b, game, s, weaponProtoRangeOf) : removeWeaponSchematic(b.weapon);
              })
            }
          >
            <option value="">{t("gear.noSch")}</option>
            {[false, true].map(
              (talent) =>
                fitting.some((s) => isTalentSchematic(s) === talent) && (
                  <optgroup key={String(talent)} label={t(talent ? "sch.groupTalent" : "sch.groupAttr")}>
                    {fitting.map((s) => isTalentSchematic(s) === talent && <option key={schematicKey(s)} value={schematicKey(s)}>{t("gear.schOption", { name: s.name, n: s.expertise })}</option>)}
                  </optgroup>
                ),
            )}
          </select>
        )}
      </div>
      {w.prototype && <p className="hint">{t("weapon.protoHint")}</p>}
      {w.schematic && (
        <p className="hint" lang="en">
          {w.schematic.name}: {weaponSchematicChange(w, fmt)}
        </p>
      )}
    </section>
  );
}
