import type { Lang } from "../i18n";
import { useApp } from "../state";

export function SettingsScreen() {
  const { lang, setLang, t } = useApp();
  return (
    <section className="card">
      <header>
        <h2>{t("nav.settings")}</h2>
      </header>
      <label className="stack name">
        <span>{t("settings.language")}</span>
        <select value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
          <option value="tr">Türkçe</option>
          <option value="en">English</option>
        </select>
      </label>
    </section>
  );
}
