import type { Key } from "./i18n";
import { BuildScreen } from "./screens/BuildScreen";
import { CompareScreen } from "./screens/CompareScreen";
import { LibraryScreen } from "./screens/LibraryScreen";
import { SavedScreen } from "./screens/SavedScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { StatPanel } from "./StatPanel";
import { useApp, type Screen } from "./state";

const NAV: [Screen, Key][] = [
  ["build", "nav.build"],
  ["compare", "nav.compare"],
  ["saved", "nav.saved"],
  ["library", "nav.library"],
  ["settings", "nav.settings"],
];

export default function App() {
  const { build, edit, exists, save, share, message, screen, setScreen, t } = useApp();
  return (
    <div className="shell">
      <header className="top">
        <span className="brand">Build Planner</span>
        <input className="build-name" type="text" aria-label={t("save.name")} value={build.name} onChange={(e) => edit((b) => void (b.name = e.target.value))} />
        <p className="status" role="status">
          {message}
        </p>
        <button type="button" onClick={share}>
          {t("share.copy")}
        </button>
        <button type="button" className="primary" disabled={!build.name.trim()} onClick={save}>
          {t(exists ? "save.overwrite" : "save.save")}
        </button>
      </header>
      <nav className="nav" aria-label={t("nav.aria")}>
        {NAV.map(([id, key]) => (
          <button key={id} type="button" aria-current={screen === id ? "page" : undefined} onClick={() => setScreen(id)}>
            {t(key)}
          </button>
        ))}
      </nav>
      <main>
        {screen === "build" && <BuildScreen />}
        {screen === "compare" && <CompareScreen />}
        {screen === "saved" && <SavedScreen />}
        {screen === "library" && <LibraryScreen />}
        {screen === "settings" && <SettingsScreen />}
      </main>
      <StatPanel />
    </div>
  );
}
