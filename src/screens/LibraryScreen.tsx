import { useApp } from "../state";

// İçerik Task 5'te gelir
export function LibraryScreen() {
  const { t } = useApp();
  return (
    <section className="card">
      <header>
        <h2>{t("nav.library")}</h2>
      </header>
    </section>
  );
}
