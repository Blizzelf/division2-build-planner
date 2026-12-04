import { catalogSkills } from "../../engine/div2hub";
import { survival } from "../../engine/survival";
import { game, useApp } from "../state";
import { Num } from "../ui";

// Two skill slots; a shield's health counts toward effective toughness
export function SkillsEditor() {
  const { build, edit, t, fmt } = useApp();
  const skills = build.skills ?? [];
  const { shield, lockedSkills } = survival(build, game);
  const setSkill = (i: number, name: string) =>
    edit((b) => {
      const list = [...(b.skills ?? [])];
      if (name) list[i] = { name };
      else list.splice(i, 1);
      b.skills = list.filter(Boolean);
    });
  return (
    <section className="card">
      <header>
        <span className="slot">{t("tile.skills")}</span>
      </header>
      {[0, 1].map((i) => {
        const sk = skills[i];
        const locked = lockedSkills.find((l) => l.skill === sk?.name);
        const isShield = !!sk && !locked && !!game.shields?.some((s) => s.name === sk.name);
        return (
          <div key={i} className="stack">
            <label className="stack">
              <span>{t("skills.slot", { n: i + 1 })}</span>
              <select value={sk?.name ?? ""} onChange={(e) => setSkill(i, e.target.value)} disabled={i > skills.length}>
                <option value="">{t("skills.pick")}</option>
                {catalogSkills.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            {locked && <p className="warn">{t("skills.needsSpec", { spec: locked.spec, node: locked.node })}</p>}
            {sk && !locked && !isShield && <p className="hint">{t("skills.notCounted")}</p>}
            {sk && isShield && (
              <>
                <p className="hint">
                  {t("skills.tier", { tier: shield?.tier ?? 0 })} ·{" "}
                  {t("skills.calculated", {
                    health: fmt(survival({ ...build, skills: [{ name: sk.name }] }, game).shield?.health ?? 0, 0),
                  })}
                </p>
                <label className="row">
                  <span>{t("skills.fromGame")}</span>
                  <Num
                    label={t("skills.fromGame")}
                    value={sk.shieldHealth ?? 0}
                    onChange={(v) => edit((b) => void (b.skills![i] = { ...b.skills![i], shieldHealth: Math.max(0, v) }))}
                  />
                </label>
              </>
            )}
          </div>
        );
      })}
      <p className="hint">{t("skills.hint")}</p>
    </section>
  );
}
