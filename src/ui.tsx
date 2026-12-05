import { catalogTalents } from "../engine/div2hub";
import { StatKey } from "../engine/schema";
import { LABEL, type Roll } from "./labels";
import { countedTalents, toughnessOnly } from "../engine/talents";
import { game, useApp } from "./state";

export const pct = (v: number) => Math.min(100, Math.max(0, v));

// Talent name and its in-game text; name only if the catalog has no text
// The engine's calculated talents, for the "counts toward DPS" tag
const counted = countedTalents(game);
export const isCounted = (name: string) => counted.has(name);
// The tag's dictionary key for a gear or weapon talent
// No effects: counted on purpose (Actum Est adds no damage, Bullet Hell is already in the catalog numbers)
const noExtra = (name: string) => game.talentEffects?.find((t) => t.talent === name)?.effects.length === 0;
export const talentTag = (name: string) =>
  !counted.has(name) ? "talent.notCounted" : noExtra(name) ? "talent.noExtra" : toughnessOnly(name, game) ? "talent.inToughness" : "talent.inDps";

export function Talent({ name, note }: { name: string; note?: string }) {
  const text = catalogTalents[name];
  return (
    <p className="talent">
      <strong>{name}</strong>
      {note && <span className="tag">{note}</span>}
      {text && <span lang="en"> {text}</span>}
    </p>
  );
}

export function Num({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return <input type="number" step="0.1" aria-label={label} value={value} onChange={(e) => onChange(e.target.valueAsNumber || 0)} />;
}

// If onRecal is given the row shows a recal checkbox; a fixed attribute gets the "fixed" tag instead
export function RollRow({
  roll,
  onChange,
  onRemove,
  onRecal,
}: {
  roll: Roll;
  onChange: (r: Roll) => void;
  onRemove?: () => void;
  onRecal?: (on: boolean) => void;
}) {
  const { t } = useApp();
  const stat = LABEL[roll.stat];
  return (
    <div className={`row${onRemove ? " removable" : ""}${onRecal ? " recal" : ""}`}>
      <select aria-label={t("roll.stat")} value={roll.stat} onChange={(e) => onChange({ ...roll, stat: e.target.value as StatKey })}>
        {StatKey.options.map((s) => (
          <option key={s} value={s}>
            {LABEL[s]}
          </option>
        ))}
      </select>
      <Num label={t("roll.value", { stat })} value={roll.value} onChange={(value) => onChange({ ...roll, value })} />
      {onRecal &&
        (roll.fixed ? (
          <span className="tag">{t("gear.fixed")}</span>
        ) : (
          <label className="check">
            <input type="checkbox" aria-label={t("gear.recalAria", { stat })} checked={!!roll.recalibrated} onChange={(e) => onRecal(e.target.checked)} />
            {t("gear.recal")}
          </label>
        ))}
      {onRemove && (
        <button type="button" className="small" aria-label={t("roll.removeAria", { stat })} onClick={onRemove}>
          {t("common.delete")}
        </button>
      )}
    </div>
  );
}

export function Field({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="row">
      <span>{label}</span>
      <Num label={label} value={value} onChange={onChange} />
    </label>
  );
}

// The sign of the difference is shown with +/− as well as colour
export function Delta({ diff, digits, lowerIsBetter, suffix = "" }: { diff: number; digits: number; lowerIsBetter?: boolean; suffix?: string }) {
  const { fmt } = useApp();
  const zero = Math.abs(diff) < 0.5 / 10 ** digits;
  return (
    <span className={`delta ${zero ? "zero" : diff > 0 !== !!lowerIsBetter ? "up" : "down"}`}>
      {zero ? "–" : `${diff > 0 ? "+" : "−"}${fmt(Math.abs(diff), digits)}${suffix}`}
    </span>
  );
}

export function Compare({ label, before, after, digits, lowerIsBetter }: { label: string; before: number; after: number; digits: number; lowerIsBetter?: boolean }) {
  const { fmt } = useApp();
  return (
    <tr>
      <th scope="row">{label}</th>
      <td>{fmt(before, digits)}</td>
      <td>{fmt(after, digits)}</td>
      <td>
        <Delta diff={after - before} digits={digits} lowerIsBetter={lowerIsBetter} />
      </td>
    </tr>
  );
}
