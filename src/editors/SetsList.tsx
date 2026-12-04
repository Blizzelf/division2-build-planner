import { activeSets } from "../../engine/stats";
import { effect } from "../labels";
import { game, useApp } from "../state";
import { Talent, isCounted } from "../ui";

export function SetsList() {
  const { build, t, fmt } = useApp();
  const sets = activeSets(build, game);
  return (
    <section className="card">
      <header>
        <span className="slot">{t("sets.title")}</span>
      </header>
      {sets.length === 0 && <p className="hint">{t("sets.none")}</p>}
      {sets.map(({ def, pieces, kind }) => (
        <div key={def.id} className="set">
          <h3>
            {def.name} <span className="count">{t("sets.pieces", { n: pieces })}</span>
          </h3>
          <ul>
            {def.bonuses.map((b) => (
              <li key={b.pieces} className={pieces >= b.pieces ? "on" : "off"}>
                <span className="need">{b.pieces}</span>
                <div>
                  {b.effects.map((r) => effect(r, fmt)).join(", ")}
                  {b.talent && <Talent name={b.talent} note={isCounted(b.talent) ? t("talent.inDps") : kind === "gearSet" ? t("talent.notCounted") : undefined} />}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="hint">{t("sets.textSource")}</p>
    </section>
  );
}
