import { augmentValue } from "../../engine/augments";
import { catalogAllSchematics, catalogAugments, catalogFreeTalents, catalogGear, catalogGearMods, protoRangeOf } from "../../engine/div2hub";
import { AugmentId } from "../../engine/schema";
import { isTalentSchematic, pickSchematic, removeSchematic, schematicFits, schematicKey, wornKey } from "../../engine/schematics";
import { LABEL, MOD_GROUPS, MOD_SLOTS, RARITY, effect, schematicChange, type Gear } from "../labels";
import { game, useApp } from "../state";
import { Num, RollRow, Talent, isCounted, talentTag } from "../ui";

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
  // A chest or backpack of a brand rolls its talent; a named, exotic or set talent is fixed (it is in no rollable list)
  const swapped = g.schematic?.talentBefore !== undefined;
  const list = g.brand && (g.slot === "chest" || g.slot === "backpack") ? catalogFreeTalents(g.slot) : undefined;
  const rolls = list && (!g.talent || swapped || list.includes(g.talent)) ? list : undefined;
  // what fits is judged on the piece without its Schematic: a talent Schematic no longer fits the talent it put there
  const fitting = catalogAllSchematics.filter((s) => schematicFits(removeSchematic(g), s));
  return (
    <section className="card">
      <header>
        <span className="slot">
          {slotName}, {RARITY[g.rarity]}
        </span>
        <h2>{g.name}</h2>
      </header>
      {g.talent && <Talent name={g.talent} note={t(talentTag(g.talent))} />}
      {rolls && (
        <select
          aria-label={t("gear.talentAria", { slot: slotName })}
          value={g.talent ?? ""}
          disabled={swapped}
          onChange={(e) =>
            edit((b) => {
              if (e.target.value) b.gear[i].talent = e.target.value;
              else delete b.gear[i].talent;
            })
          }
        >
          <option value="">{t("talent.none")}</option>
          {/* a talent a Schematic put there may not be one the slot rolls */}
          {g.talent && !rolls.includes(g.talent) && <option value={g.talent}>{g.talent}</option>}
          {rolls.map((n) => (
            <option key={n} value={n}>
              {isCounted(n) ? t("talent.option", { name: n, tag: t(talentTag(n)) }) : n}
            </option>
          ))}
        </select>
      )}
      {swapped && <p className="hint">{t("talent.bySchematic")}</p>}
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
            // a gear set Schematic does not stay on a brand piece (or the other way round); one the lists do not know stays
            const known = catalogAllSchematics.filter((c) => schematicKey(c) === wornKey(x.schematic));
            if (known.length > 0 && !known.some((c) => schematicFits(removeSchematic(x), c))) b.gear[i] = removeSchematic(x);
            // nor does a rolled talent stay on a piece without a brand (a gear set, or none): it would have no select to change it
            const y = b.gear[i];
            if (!y.brand && y.talent && (y.slot === "chest" || y.slot === "backpack") && catalogFreeTalents(y.slot).includes(y.talent)) delete y.talent;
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
                // a new type keeps the item's level (Y8S4); its value comes from the level table until one read in game is typed
                x.augment = { id: e.target.value as AugmentId, level: x.augment?.level ?? 1 };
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
            value={Math.min(g.augment.level, game.augments?.find((x) => x.id === g.augment!.id)?.maxLevel ?? 10)}
            onChange={(e) =>
              edit((b) => {
                b.gear[i].augment = { id: b.gear[i].augment!.id, level: Number(e.target.value) };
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
            value={augmentValue(g.augment, game)}
            onChange={(v) => edit((b) => void (b.gear[i].augment!.value = v > 0 ? v : undefined))}
          />
        )}
      </div>
      {g.augment && (
        <p className="hint" lang="en">
          {catalogAugments.find((a) => a.id === g.augment!.id)?.text.replace("{}", `${augmentValue(g.augment, game)}%`)}
        </p>
      )}
      <div className="row augment">
        <label className="check">
          <input
            type="checkbox"
            checked={g.rarity === "prototype"}
            onChange={(e) =>
              edit((b) => {
                // unticking takes the Schematic off and gives the piece the rarity the catalog knows it by
                if (e.target.checked) b.gear[i].rarity = "prototype";
                else {
                  const x = removeSchematic(b.gear[i]);
                  b.gear[i] = { ...x, rarity: catalogGear.find((c) => c.slot === x.slot && c.name === x.name)?.rarity ?? (x.gearSet ? "gearSet" : "highEnd") };
                }
              })
            }
          />
          {t("gear.proto")}
        </label>
        {g.rarity === "prototype" && (
          <select
            aria-label={t("gear.schAria", { slot: slotName })}
            value={wornKey(g.schematic)}
            onChange={(e) =>
              edit((b) => {
                const s = fitting.find((x) => schematicKey(x) === e.target.value);
                b.gear[i] = s ? pickSchematic(b, game, i, s, protoRangeOf) : removeSchematic(b.gear[i]);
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
      {g.rarity === "prototype" && <p className="hint">{t("gear.protoHint")}</p>}
      {g.schematic && (
        <p className="hint" lang="en">
          {g.schematic.name}: {schematicChange(g, fmt)}
        </p>
      )}
    </section>
  );
}
