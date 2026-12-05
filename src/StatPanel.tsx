import { capOf } from "../engine/stats";
import { useMemo } from "react";
import { catalogGear, catalogGearAttributes, catalogAllSchematics, protoRangeOf, weaponProtoRangeOf } from "../engine/div2hub";
import { augmentTips } from "../engine/augments";
import { recalEligible, recalSuggestions } from "../engine/recal";
import { schematicTips, wornKey } from "../engine/schematics";
import { survival } from "../engine/survival";
import { LABEL, SLOT_KEYS, brief, schematicChange, weaponSchematicChange } from "./labels";
import { game, useApp } from "./state";
import { Delta } from "./ui";

// Candidates to try in recal: the catalog's offensive attributes, at their top value
const OFFENSIVE = catalogGearAttributes.filter((a) => a.category === "offensive").map((a) => a.roll);

const other = (key: "dps" | "toughness") => (key === "dps" ? "toughness" : "dps");

function Line({ label, value, diff, digits, lowerIsBetter }: { label: string; value: number; diff: number; digits: number; lowerIsBetter?: boolean }) {
  const { fmt } = useApp();
  return (
    <div className="line">
      <dt>{label}</dt>
      <dd>
        {fmt(value, digits)} <Delta diff={diff} digits={digits} lowerIsBetter={lowerIsBetter} />
      </dd>
    </div>
  );
}

export function StatPanel() {
  const { build, reference, edit, now, nowDps, ref, t, fmt, percent, setScreen } = useApp();
  const sv = useMemo(() => survival(build, game), [build]);
  const rsv = useMemo(() => survival(reference, game), [reference]);
  const total = (stat: "criticalHitChance" | "criticalHitDamage" | "headshotDamage", s = now) => s.totals[stat] ?? 0;
  const chc = total("criticalHitChance");
  // the cap in force: a running season event may raise it
  const cap = capOf(now, "criticalHitChance");
  const tips = useMemo(() => recalSuggestions(build, game, OFFENSIVE, 3, catalogGear), [build]);
  const levelUps = useMemo(() => augmentTips(build, game), [build]);
  const schematics = useMemo(() => schematicTips(build, game, catalogAllSchematics, protoRangeOf, 3, weaponProtoRangeOf), [build]);
  const dpsDiff = (nowDps.dps / ref.d.dps - 1) * 100;
  const slotName = (slot: string) => t(SLOT_KEYS.find(([s]) => s === slot)![1]);

  return (
    <aside className="panel" aria-label={t("panel.title")} aria-live="polite">
      <div className="dps">
        <span className="dps-label">{t("panel.dps")}</span>
        <strong className="dps-value">{fmt(nowDps.dps, 0)}</strong>
        <span className="dps-diff">
          {Math.abs(dpsDiff) < 0.05 ? (
            t("panel.same")
          ) : (
            <>
              <Delta diff={dpsDiff} digits={1} suffix="%" /> {t("panel.vsRef")}
            </>
          )}
        </span>
      </div>

      <div className="chc">
        <div className="chc-label">
          <span>{LABEL.criticalHitChance}</span>
          <span>
            {fmt(chc, 1)} / {t("chc.cap", { cap })}
          </span>
        </div>
        <div className="chc-bar">
          <div className="chc-fill" style={{ width: `${Math.max(0, Math.min(chc, cap))}%` }} />
          <div className="chc-over" style={{ left: `${cap}%`, width: `${Math.max(0, Math.min(chc, 100) - cap)}%` }} />
          <div className="chc-cap" style={{ left: `${cap}%` }} />
        </div>
        {now.warnings.map((x) => (
          <p key={x.stat} className="warn">
            {x.stat === "criticalHitChance"
              ? t("panel.wasted", { wasted: fmt(x.wasted, 1) })
              : t("warn.cap", { stat: LABEL[x.stat], cap: x.cap, wasted: fmt(x.wasted, 1) })}
          </p>
        ))}
      </div>

      <dl className="lines">
        <Line label={LABEL.weaponDamage} value={now.weapon.damage} diff={now.weapon.damage - ref.s.weapon.damage} digits={0} />
        <Line label={LABEL.criticalHitDamage} value={total("criticalHitDamage")} diff={total("criticalHitDamage") - total("criticalHitDamage", ref.s)} digits={1} />
        <Line label={LABEL.headshotDamage} value={total("headshotDamage")} diff={total("headshotDamage") - total("headshotDamage", ref.s)} digits={1} />
        <Line label={t("row.rpm")} value={now.weapon.rpm} diff={now.weapon.rpm - ref.s.weapon.rpm} digits={0} />
        <Line label={t("row.magazine")} value={nowDps.magazine} diff={nowDps.magazine - ref.d.magazine} digits={1} />
        <Line label={t("row.reload")} value={now.weapon.reloadSec} diff={now.weapon.reloadSec - ref.s.weapon.reloadSec} digits={2} lowerIsBetter />
        <Line label={t("row.armor")} value={sv.armor} diff={sv.armor - rsv.armor} digits={0} />
        {(sv.bonusArmor > 0 || rsv.bonusArmor > 0) && <Line label={t("row.bonusArmor")} value={sv.bonusArmor} diff={sv.bonusArmor - rsv.bonusArmor} digits={0} />}
        {(sv.damageTaken > 0 || rsv.damageTaken > 0) && <Line label={t("row.damageTaken")} value={sv.damageTaken} diff={sv.damageTaken - rsv.damageTaken} digits={0} lowerIsBetter />}
        <Line label={t("row.health")} value={sv.health} diff={sv.health - rsv.health} digits={0} />
        {sv.shield && <Line label={t("row.shield")} value={sv.shield.health} diff={sv.shield.health - (rsv.shield?.health ?? 0)} digits={0} />}
        <Line label={t("row.toughness")} value={sv.scoreWithShield} diff={sv.scoreWithShield - rsv.scoreWithShield} digits={0} />
      </dl>
      <button type="button" className="link" onClick={() => setScreen("compare")}>
        {t("panel.allStats")}
      </button>

      <section className="tips">
        <h2>{t("recal.title")}</h2>
        {tips.length === 0 ? (
          <p className="hint">{t(build.gear.some(recalEligible) ? "recal.none.best" : "recal.none.ineligible")}</p>
        ) : (
          <ul>
            {tips.map((s) => (
              <li key={`${s.slot}${s.index}${s.to.stat}`}>
                <span>
                  {slotName(s.slot)}: {brief(s.from, fmt)} → {brief(s.to, fmt)}
                </span>
                <span className="delta up">+{percent(s.gain, 1)}</span>
                <button type="button" className="small" onClick={() => edit((b) => void (b.gear.find((g) => g.slot === s.slot)!.attributes[s.index] = { ...s.to }))}>
                  {t("recal.apply")}
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="hint">{t("recal.note")}</p>
      </section>

      <section className="tips">
        <h2>{t("aug.title")}</h2>
        {levelUps.length === 0 ? (
          <p className="hint">{t("aug.none")}</p>
        ) : (
          <ul>
            {levelUps.map((x) => {
              // each counted augment changes either DPS or toughness
              const key = x.next.dps > 0 ? "dps" : "toughness";
              return (
                <li key={x.slot}>
                  <span>{t("aug.tip", { slot: slotName(x.slot), name: x.id[0].toUpperCase() + x.id.slice(1), from: x.level, to: x.level + 1, kind: t(`aug.${key}`), max: x.maxLevel, top: percent(x.top[key], 1) })}</span>
                  <span className="delta up">+{percent(x.next[key], 1)}</span>
                </li>
              );
            })}
          </ul>
        )}
        <p className="hint">{t("aug.note")}</p>
      </section>

      <section className="tips">
        <h2>{t("sch.title")}</h2>
        {schematics.dps.length + schematics.toughness.length === 0 ? (
          <p className="hint">{t("sch.none")}</p>
        ) : (
          <ul>
            {(["dps", "toughness"] as const).flatMap((key) =>
              schematics[key].map((x) => (
                <li key={`${key}${x.slot}${wornKey(x.slot === "weapon" ? x.weapon.schematic : x.piece.schematic)}`}>
                  <span>
                    {x.slot === "weapon"
                      ? t("sch.tip", { slot: t("sch.weapon"), name: x.name, n: x.expertise, what: weaponSchematicChange(x.weapon, fmt), kind: t(`aug.${key}`) })
                      : t("sch.tip", { slot: slotName(x.slot), name: x.name, n: x.expertise, what: schematicChange(x.piece, fmt), kind: t(`aug.${key}`) })}
                  </span>
                  <span className="delta up">+{percent(x[key], 1)}</span>
                  {/* what the tip costs on the other score (Glass Cannon: about a third of toughness) */}
                  {x[other(key)] <= -0.05 && <span className="delta down">{t("sch.cost", { kind: t(`aug.${other(key)}`), n: percent(x[other(key)], 1) })}</span>}
                  <button
                    type="button"
                    className="small"
                    onClick={() =>
                      edit((b) => {
                        if (x.slot === "weapon") b.weapon = structuredClone(x.weapon);
                        else b.gear[b.gear.findIndex((g) => g.slot === x.slot)] = structuredClone(x.piece);
                      })
                    }
                  >
                    {t("recal.apply")}
                  </button>
                </li>
              )),
            )}
          </ul>
        )}
        <p className="hint">{t("sch.note")}</p>
      </section>
    </aside>
  );
}
