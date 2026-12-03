import { useApp } from "../state";
import { RollRow } from "../ui";

export function SourcesEditor() {
  const { build, edit, t } = useApp();
  return (
    <section className="card">
      <header>
        <span className="slot">{t("sources.title")}</span>
      </header>
      <p className="hint">{t("sources.hint")}</p>
      <div className="cols">
        {build.other.map((o, i) => (
          <div key={i}>
            <label className="stack">
              <span>
                {t("sources.name")} {o.calibrated && <span className="tag">{t("sources.calibrated")}</span>}
                {o.verified && <span className="tag">{t("sources.verified")}</span>}
              </span>
              <input type="text" value={o.source} onChange={(e) => edit((b) => void (b.other[i].source = e.target.value))} />
            </label>
            {o.stats.map((r, j) => (
              <RollRow
                key={j}
                roll={r}
                onChange={(r) => edit((b) => void (b.other[i].stats[j] = r))}
                onRemove={() => edit((b) => void b.other[i].stats.splice(j, 1))}
              />
            ))}
            <div className="actions">
              <button type="button" className="small" onClick={() => edit((b) => void b.other[i].stats.push({ stat: "weaponDamage", value: 0 }))}>
                {t("sources.addRow")}
              </button>
              <button type="button" className="small" onClick={() => edit((b) => void b.other.splice(i, 1))}>
                {t("sources.remove")}
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className="actions">
        <button type="button" onClick={() => edit((b) => void b.other.push({ source: "SHD Watch", stats: [] }))}>
          {t("sources.add")}
        </button>
      </div>
    </section>
  );
}
