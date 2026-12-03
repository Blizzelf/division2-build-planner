import { dps } from "../../engine/dps";
import { game, useApp } from "../state";

export function SavedScreen() {
  const { build, saved, reference, open, setReference, remove, save, share, t, fmt } = useApp();
  return (
    <section className="card">
      <header>
        <h2>{t("nav.saved")}</h2>
      </header>
      <p className="hint">{t("saved.why")}</p>
      <div className="actions">
        <button type="button" onClick={share}>
          {t("share.copy")}
        </button>
      </div>
      {saved.length === 0 ? (
        <div className="empty">
          <p className="hint">{t("saved.empty")}</p>
          <button type="button" className="primary" disabled={!build.name.trim()} onClick={save}>
            {t("saved.saveThis")}
          </button>
        </div>
      ) : (
        <table className="saved">
          <thead>
            <tr>
              <th scope="col">{t("saved.col")}</th>
              <th scope="col">DPS</th>
              <th scope="col">
                <span className="sr-only">{t("saved.actions")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {saved.map((b) => (
              <tr key={b.name}>
                <th scope="row">{b.name}</th>
                <td>{fmt(dps(b, game).dps, 0)}</td>
                <td className="buttons">
                  <button type="button" onClick={() => open(b)}>
                    {t("saved.open")}
                  </button>
                  <button type="button" disabled={reference === b} onClick={() => setReference(b)}>
                    {t("saved.makeRef")}
                  </button>
                  <button type="button" onClick={() => remove(b.name)}>
                    {t("common.delete")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
