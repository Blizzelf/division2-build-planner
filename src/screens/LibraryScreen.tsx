import { useState } from "react";
import { catalogGearAttributes, catalogTalents, catalogWeaponAttributes } from "../../engine/div2hub";
import { LABEL, brief, effect, type Roll } from "../labels";
import { game, useApp } from "../state";

const TALENTS = Object.entries(catalogTalents).sort(([a], [b]) => a.localeCompare(b));
const GROUPS = [...game.gearSets, ...game.brands].sort((a, b) => a.name.localeCompare(b.name));

function Section({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  const { t } = useApp();
  if (count === 0) return null;
  return (
    <section className="card">
      <header>
        <h2>{title}</h2>
        <span className="slot">{t("library.count", { n: count })}</span>
      </header>
      {children}
    </section>
  );
}

export function LibraryScreen() {
  const { t, fmt } = useApp();
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const has = (...texts: string[]) => !needle || texts.some((s) => s.toLowerCase().includes(needle));

  const talents = TALENTS.filter(([name, text]) => has(name, text));
  const groups = GROUPS.map((g) => ({
    name: g.name,
    lines: g.bonuses.map((b) => `${b.pieces}: ${[...b.effects.map((r) => effect(r, fmt)), ...(b.talent ? [b.talent] : [])].join(", ")}`),
  })).filter((g) => has(g.name, ...g.lines));
  const attrs = (kind: string, rolls: Roll[]) => rolls.filter((r) => has(LABEL[r.stat], kind)).map((r) => ({ kind, r }));
  const maxima = [...attrs(t("library.gearAttr"), catalogGearAttributes.map((a) => a.roll)), ...attrs(t("library.weaponAttr"), catalogWeaponAttributes)];
  const total = talents.length + groups.length + maxima.length;

  return (
    <>
      <input type="search" aria-label={t("library.search")} placeholder={t("library.search")} value={q} onChange={(e) => setQ(e.target.value)} />
      {total === 0 && <p className="hint">{t("library.empty", { q: q.trim() })}</p>}
      <Section title={t("library.attrs")} count={maxima.length}>
        <ul className="lib">
          {maxima.map(({ kind, r }) => (
            <li key={kind + r.stat}>
              <strong>{brief(r, fmt)}</strong>
              <span>
                {kind} · {LABEL[r.stat]}
              </span>
            </li>
          ))}
        </ul>
      </Section>
      <Section title={t("library.sets")} count={groups.length}>
        <ul className="lib">
          {groups.map((g) => (
            <li key={g.name}>
              <strong>{g.name}</strong>
              <span>
                {g.lines.map((l) => (
                  <span key={l} className="lib-line">
                    {l}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </Section>
      <Section title={t("library.talents")} count={talents.length}>
        <ul className="lib">
          {talents.map(([name, text]) => (
            <li key={name}>
              <strong>{name}</strong>
              <span lang="en">{text}</span>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
