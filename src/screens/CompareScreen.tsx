import { StatKey } from "../../engine/schema";
import { delta } from "../../engine/stats";
import { FLAT, LABEL } from "../labels";
import { useApp } from "../state";
import { Compare } from "../ui";

export function CompareScreen() {
  const { build, reference, baseline, saved, setBuild, setReference, now, nowDps, ref, t } = useApp();
  const d = delta(ref.s, now);
  const same = JSON.stringify(build) === JSON.stringify(reference);
  return (
    <section className="card">
      <header>
        <h2>{t("nav.compare")}</h2>
      </header>
      <p className="hint">{t("compare.hint")}</p>
      <div className="actions">
        <label className="stack name">
          <span>{t("compare.reference")}</span>
          <select value={reference === baseline ? "" : reference.name} onChange={(e) => setReference(saved.find((b) => b.name === e.target.value) ?? baseline)}>
            <option value="">{t("compare.fileBuild")}</option>
            {saved.map((b) => (
              <option key={b.name} value={b.name}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <button type="button" disabled={same} onClick={() => setBuild(reference)}>
          {t("compare.reset")}
        </button>
      </div>
      <table className="diff">
        <thead>
          <tr>
            <th scope="col">{t("table.stat")}</th>
            <th scope="col">{t("table.reference")}</th>
            <th scope="col">{t("table.this")}</th>
            <th scope="col">{t("table.diff")}</th>
          </tr>
        </thead>
        <tbody className="headline">
          <Compare label={t("row.dps")} before={ref.d.dps} after={nowDps.dps} digits={0} />
          <Compare label={t("row.bullet")} before={ref.d.bulletDamage} after={nowDps.bulletDamage} digits={0} />
        </tbody>
        <tbody className="group">
          <Compare label={t("row.weaponDamage")} before={ref.s.weapon.damage} after={now.weapon.damage} digits={0} />
          <Compare label={t("row.rpm")} before={ref.s.weapon.rpm} after={now.weapon.rpm} digits={0} />
          <Compare label={t("row.magazine")} before={ref.d.magazine} after={nowDps.magazine} digits={1} />
          <Compare label={t("row.reload")} before={ref.s.weapon.reloadSec} after={now.weapon.reloadSec} digits={2} lowerIsBetter />
          <Compare label={t("row.avgStacks")} before={ref.d.avgStacks} after={nowDps.avgStacks} digits={1} />
          <Compare label={t("row.maxStacks")} before={ref.d.maxStacks} after={nowDps.maxStacks} digits={0} />
        </tbody>
        <tbody>
          {StatKey.options.map((stat) => {
            const row = d.stats.find((s) => s.stat === stat);
            return row && <Compare key={stat} label={LABEL[stat]} before={row.before} after={row.after} digits={FLAT.has(stat) ? 0 : 1} />;
          })}
        </tbody>
      </table>
    </section>
  );
}
