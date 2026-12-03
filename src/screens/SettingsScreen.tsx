import pkg from "../../package.json";
import type { Lang } from "../i18n";
import { useApp } from "../state";

export function SettingsScreen() {
  const { lang, setLang, t } = useApp();
  return (
    <>
      <section className="card">
        <label className="stack name">
          <span>{t("settings.language")}</span>
          <select value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
            <option value="tr">Türkçe</option>
            <option value="en">English</option>
          </select>
        </label>
      </section>
      <section className="card">
        <header>
          <h2>{t("settings.sources")}</h2>
        </header>
        <div className="about">
          <p>
            {t("settings.div2hub")} <a href="https://github.com/div2hub/game-data">github.com/div2hub/game-data</a>
          </p>
          <p>{t("settings.wiki")}</p>
          <p>{t("settings.library")}</p>
          <p className="hint">{t("settings.estimates")}</p>
        </div>
      </section>
      <section className="card">
        <div className="about">
          <p>{t("settings.unofficial")}</p>
          <p className="hint">{t("settings.version", { v: pkg.version })}</p>
        </div>
      </section>
    </>
  );
}
