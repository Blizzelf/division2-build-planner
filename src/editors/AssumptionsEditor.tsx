import { aggregate } from "../../engine/stats";
import { survival } from "../../engine/survival";
import { talentUptimes } from "../../engine/talents";
import { game, useApp } from "../state";
import { effect, LABEL } from "../labels";
import { Field, pct } from "../ui";

export function AssumptionsEditor() {
  const { build, edit, t, fmt, modeName } = useApp();
  const a = build.assumptions;
  const mode = game.modes.find((m) => m.id === a.mode) ?? game.modes[0];
  const uptimes = talentUptimes(build, game);
  const sv = survival(build, game);
  return (
    <section className="card">
      <header>
        <span className="slot">{t("assume.title")}</span>
      </header>
      <p className="hint">{t("assume.hint")}</p>
      <div className="cols">
        <Field label={t("assume.accuracy")} value={a.accuracy} onChange={(v) => edit((b) => void (b.assumptions.accuracy = pct(v)))} />
        <Field label={t("assume.headshot")} value={a.headshotRate} onChange={(v) => edit((b) => void (b.assumptions.headshotRate = pct(v)))} />
        <Field label={t("assume.health")} value={a.healthShare} onChange={(v) => edit((b) => void (b.assumptions.healthShare = pct(v)))} />
        <Field label={t("assume.eliteShare")} value={a.eliteShare ?? game.survival?.eliteShare ?? 0} onChange={(v) => edit((b) => void (b.assumptions.eliteShare = pct(v)))} />
        <label className="stack">
          <span>{t("assume.mode")}</span>
          <select value={mode.id} onChange={(e) => edit((b) => void (b.assumptions.mode = e.target.value))}>
            {game.modes.map((m) => (
              <option key={m.id} value={m.id}>
                {modeName(m)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!mode.augments && <p className="hint">{t("assume.augmentsOff", { mode: modeName(mode) })}</p>}
      {(game.events ?? []).map((e) => {
        const on = a.events?.includes(e.id) ?? false;
        // what the event gives, from the data: stats, then the caps it raises
        const gives = [...e.stats.map((r) => effect(r, fmt)), ...e.caps.map((r) => t("assume.eventCap", { stat: LABEL[r.stat], n: fmt(r.value, 0) }))].join(", ");
        return (
          <div key={e.id}>
            <label className="check">
              <input
                type="checkbox"
                checked={on}
                onChange={(x) => edit((b) => void (b.assumptions.events = x.target.checked ? [...(b.assumptions.events ?? []), e.id] : (b.assumptions.events ?? []).filter((id) => id !== e.id)))}
              />
              {t("assume.event", { name: e.name })}
            </label>
            <p className="hint">{t("assume.eventHint", { gives })}</p>
          </div>
        );
      })}
      <p className="hint">{t("assume.eliteHint")}</p>
      {(aggregate(build, game).totals.outOfCoverDamage ?? 0) > 0 && (
        <>
          <div className="cols">
            <Field label={t("assume.outOfCover")} value={a.outOfCoverShare ?? game.outOfCoverShare ?? 0} onChange={(v) => edit((b) => void (b.assumptions.outOfCoverShare = pct(v)))} />
          </div>
          <p className="hint">{t("assume.outOfCoverHint")}</p>
        </>
      )}
      {sv.quantum.chance > 0 && (
        <>
          <div className="cols">
            <Field label={t("assume.hits")} value={a.hitsPerSecond ?? game.survival?.hitsPerSecond ?? 0} onChange={(v) => edit((b) => void (b.assumptions.hitsPerSecond = Math.max(0, v)))} />
          </div>
          <p className="hint">{t("assume.hitsHint", { u: fmt(sv.quantum.uptime, 1), r: fmt(game.survival?.quantum?.resistance ?? 0, 0) })}</p>
        </>
      )}
      {sv.shield && (
        <>
          <div className="cols">
            <Field label={t("assume.shieldCover")} value={a.shieldCover ?? game.survival?.shieldCover ?? 0} onChange={(v) => edit((b) => void (b.assumptions.shieldCover = pct(v)))} />
          </div>
          <p className="hint">{t("assume.shieldHint")}</p>
        </>
      )}
      {uptimes.length > 0 && (
        <>
          <div className="cols">
            {uptimes.map((u) => (
              <Field
                key={u.talent}
                label={t("assume.uptime", { name: u.talent })}
                value={u.uptime}
                onChange={(v) => edit((b) => void (b.assumptions.talentUptime = { ...b.assumptions.talentUptime, [u.talent]: pct(v) }))}
              />
            ))}
          </div>
          <p className="hint">{t("assume.uptimeHint")}</p>
          {uptimes.flatMap((u) => (u.note ? [<p key={u.talent} className="hint" lang="en">{u.talent}: {u.note}</p>] : []))}
        </>
      )}
    </section>
  );
}
