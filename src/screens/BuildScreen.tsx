import type { ReactNode } from "react";
import { SPEC_POINTS, specSummary } from "../../engine/stats";
import { AssumptionsEditor } from "../editors/AssumptionsEditor";
import { GearEditor } from "../editors/GearEditor";
import { SetsList } from "../editors/SetsList";
import { SourcesEditor } from "../editors/SourcesEditor";
import { SpecEditor } from "../editors/SpecEditor";
import { WeaponEditor } from "../editors/WeaponEditor";
import { LABEL, RARITY, SLOT_KEYS, brief } from "../labels";
import { game, useApp, type Selected } from "../state";

// Kutucuk: seçilince altında düzenleyicisi açılır. rarity sol kenardaki rengi belirler.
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
  const { build, selected, t, fmt, now, nowDps } = useApp();
  const w = build.weapon;
  const spec = specSummary(build, game);
  const groupName = (id?: string, list = [...game.gearSets, ...game.brands]) => list.find((s) => s.id === id)?.name;
  const slot = SLOT_KEYS.find(([s]) => s === selected);

  return (
    <>
      <div className="tiles">
        <Tile id="weapon" kind={`${t("tile.weapon")}, ${w.type}`} title={w.name}>
          <span className="tile-meta">
            {fmt(now.weapon.rpm, 0)} RPM · {fmt(nowDps.magazine, 0)} · {fmt(now.weapon.reloadSec, 2)} s
          </span>
          <span className="tile-meta">{[...w.coreAttrs, ...(w.attribute ? [w.attribute] : [])].map((r) => brief(r, fmt)).join(" · ")}</span>
        </Tile>
        {SLOT_KEYS.map(([s, key]) => {
          const g = build.gear.find((x) => x.slot === s);
          if (!g) return <Tile key={s} id={s} kind={t(key)} title={t("tile.empty")} />;
          return (
            <Tile key={s} id={s} kind={`${t(key)}, ${RARITY[g.rarity]}`} title={g.name} rarity={g.rarity}>
              <span className="tile-meta">{groupName(g.gearSet ?? g.brand) ?? "–"}</span>
              <span className="tile-meta">
                {[...g.core.map((c) => brief({ stat: c.type, value: c.value }, fmt)), ...g.attributes.map((r) => brief(r, fmt))].join(" · ")}
              </span>
            </Tile>
          );
        })}
        <Tile id="spec" kind={t("tile.spec")} title={spec?.spec.name ?? t("spec.none")}>
          {spec && <span className="tile-meta">{t("spec.points", { used: spec.points, total: SPEC_POINTS })}</span>}
        </Tile>
        <Tile id="sources" kind={t("tile.sources")} title={build.other.map((o) => o.source).join(", ") || "–"} />
        <Tile id="assumptions" kind={t("tile.assumptions")} title={`${LABEL.accuracy} ${fmt(build.assumptions.accuracy, 0)} · HS ${fmt(build.assumptions.headshotRate, 0)}`} />
      </div>

      {selected === "weapon" && <WeaponEditor />}
      {slot && <GearEditor slot={slot[0]} slotName={t(slot[1])} />}
      {selected === "spec" && <SpecEditor />}
      {selected === "sources" && <SourcesEditor />}
      {selected === "assumptions" && <AssumptionsEditor />}
      <SetsList />
    </>
  );
}
