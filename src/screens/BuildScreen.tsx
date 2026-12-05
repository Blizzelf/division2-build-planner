import { activeEvents } from "../../engine/stats";
import { survival } from "../../engine/survival";
import type { ReactNode } from "react";
import { SPEC_POINTS, specSummary } from "../../engine/stats";
import { AssumptionsEditor } from "../editors/AssumptionsEditor";
import { GearEditor } from "../editors/GearEditor";
import { SetsList } from "../editors/SetsList";
import { SkillsEditor } from "../editors/SkillsEditor";
import { SourcesEditor } from "../editors/SourcesEditor";
import { SpecEditor } from "../editors/SpecEditor";
import { WeaponEditor } from "../editors/WeaponEditor";
import { RARITY, SLOT_KEYS, brief } from "../labels";
import { game, useApp, type Selected } from "../state";

// Tile: when selected its editor opens below. rarity sets the colour of the left edge.
function Tile({ id, kind, title, rarity, children }: { id: Selected; kind: string; title: string; rarity?: string; children?: ReactNode }) {
  const { selected, setSelected } = useApp();
  return (
    <button type="button" className={`tile${rarity ? ` r-${rarity}` : ""}`} aria-pressed={selected === id} onClick={() => setSelected(id)}>
      <span className="tile-kind">{kind}</span>
      <span className="tile-title" title={title}>
        {title}
      </span>
      {children}
    </button>
  );
}

export function BuildScreen() {
  const { build, selected, t, fmt, now, nowDps, modeName } = useApp();
  const w = build.weapon;
  const a = build.assumptions;
  const hits = a.hitsPerSecond ?? game.survival?.hitsPerSecond ?? 0;
  const spec = specSummary(build, game);
  const groupName = (id?: string, list = [...game.gearSets, ...game.brands]) => list.find((s) => s.id === id)?.name;
  const slot = SLOT_KEYS.find(([s]) => s === selected);

  return (
    <>
      <div className="tiles">
        <Tile id="weapon" kind={`${t("tile.weapon")}, ${w.type}`} title={w.name}>
          <span className="tile-meta">{[...w.coreAttrs, ...(w.attribute ? [w.attribute] : [])].map((r) => brief(r, fmt)).join(" · ")}</span>
          <span className="tile-figs">
            <span>
              <b>{fmt(now.weapon.rpm, 0)}</b> RPM
            </span>
            <span>
              <b>{fmt(nowDps.magazine, 0)}</b> {t("tile.rounds")}
            </span>
            <span>
              <b>{fmt(now.weapon.reloadSec, 2)}</b> {t("tile.reload")}
            </span>
          </span>
        </Tile>
        {SLOT_KEYS.map(([s, key]) => {
          const g = build.gear.find((x) => x.slot === s);
          if (!g) return <Tile key={s} id={s} kind={t(key)} title={t("tile.empty")} />;
          return (
            <Tile key={s} id={s} kind={`${t(key)}, ${RARITY[g.rarity]}`} title={g.name} rarity={g.rarity}>
              <span className="tile-meta">{groupName(g.gearSet ?? g.brand) ?? g.talent ?? "–"}</span>
              <span className="tile-meta">
                {[...g.core.map((c) => brief({ stat: c.type, value: c.value }, fmt)), ...g.attributes.map((r) => brief(r, fmt))].join(" · ")}
              </span>
            </Tile>
          );
        })}
        <Tile id="spec" kind={t("tile.spec")} title={spec?.spec.name ?? t("spec.none")}>
          {spec && <span className="tile-meta">{t("spec.points", { used: spec.points, total: SPEC_POINTS })}</span>}
        </Tile>
        <Tile id="skills" kind={t("tile.skills")} title={(build.skills ?? []).map((s) => s.name).join(" · ") || t("skills.none")} />
        <Tile id="sources" kind={t("tile.sources")} title={t("tile.sourcesCount", { n: build.other.length })}>
          <span className="tile-meta">{build.other.map((o) => o.source).join(" · ") || "–"}</span>
        </Tile>
        <Tile id="assumptions" kind={t("tile.assumptions")} title={[modeName(game.modes.find((m) => m.id === a.mode) ?? game.modes[0]), ...activeEvents(build, game).map((e) => e.name)].join(" · ")}>
          <span className="tile-meta">
            {t("tile.aim", { a: fmt(a.accuracy, 0), h: fmt(a.headshotRate, 0), s: fmt(a.healthShare, 0) })}
            {(now.totals.outOfCoverDamage ?? 0) > 0 && ` · ${t("tile.cover", { c: fmt(a.outOfCoverShare ?? game.outOfCoverShare ?? 0, 0) })}`}
            {survival(build, game).quantum.chance > 0 && ` · ${t("tile.hits", { n: fmt(hits, Number.isInteger(hits) ? 0 : 1) })}`}
          </span>
        </Tile>
      </div>

      {selected === "weapon" && <WeaponEditor />}
      {slot && <GearEditor slot={slot[0]} slotName={t(slot[1])} />}
      {selected === "spec" && <SpecEditor />}
      {selected === "skills" && <SkillsEditor />}
      {selected === "sources" && <SourcesEditor />}
      {selected === "assumptions" && <AssumptionsEditor />}
      <SetsList />
    </>
  );
}
