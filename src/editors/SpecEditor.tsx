import { SPEC_POINTS, specSummary } from "../../engine/stats";
import { effect } from "../labels";
import { game, useApp } from "../state";

export function SpecEditor() {
  const { build, edit, t, fmt } = useApp();
  const spec = specSummary(build, game);
  // For display: the number of nodes in the node's parent chain (hubs are not counted)
  const depth = (name?: string): number => {
    const parent = spec?.spec.nodes.find((n) => n.name === name);
    return parent ? 1 + depth(parent.parent) : 0;
  };
  return (
    <section className="card">
      <header>
        <span className="slot">Specialization</span>
      </header>
      <select
        aria-label={t("spec.treeAria")}
        value={build.specialization?.id ?? ""}
        onChange={(e) =>
          edit((b) => {
            if (e.target.value) b.specialization = { id: e.target.value, tiers: {} };
            else delete b.specialization;
          })
        }
      >
        <option value="">{t("spec.none")}</option>
        {game.specializations?.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
      {spec && (
        <>
          <p className={spec.points > SPEC_POINTS ? "warn" : "hint"}>
            {t("spec.points", { used: spec.points, total: SPEC_POINTS })}
            {spec.hubs.map((h) => (
              <span key={h.name} className={h.used > h.budget ? "warn" : undefined}>
                {" "}· {h.name} {h.used} / {h.budget}
              </span>
            ))}
          </p>
          <ul className="spec">
            {spec.nodes.map(({ node, tier }) => {
              const fx = tier ? node.effects[tier - 1] : [];
              return (
                <li key={node.name} style={{ marginLeft: `${depth(node.parent) * 1.25}rem` }} className={tier ? "on" : "off"}>
                  <label className="row">
                    <span>{node.name}</span>
                    <select
                      aria-label={t("spec.tierAria", { node: node.name })}
                      value={tier}
                      onChange={(e) =>
                        edit((b) => {
                          const v = Number(e.target.value);
                          if (v) b.specialization!.tiers[node.name] = v;
                          else delete b.specialization!.tiers[node.name];
                        })
                      }
                    >
                      {[0, ...node.costs.map((_, i) => i + 1)].map((tr) => (
                        <option key={tr} value={tr}>
                          {tr === 0 ? t("spec.notTaken") : t("spec.tier", { tier: tr, points: node.costs.slice(0, tr).reduce((a, c) => a + c, 0) })}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="talent">
                    {fx.length > 0 && <span className="tag">{fx.map((r) => effect(r, fmt)).join(", ")}</span>}
                    <span lang="en"> {node.texts[Math.max(0, tier - 1)]}</span>
                  </p>
                </li>
              );
            })}
          </ul>
          <p className="hint">{t("spec.hint")}</p>
        </>
      )}
    </section>
  );
}
