import { useMemo, useState } from "react";
import buildJson from "../builds/blizzelf-striker.json";
import { catalogGame as game, catalogGear, catalogGearMods, catalogTalents, catalogWeaponAttributes, catalogWeaponMods, catalogWeapons } from "../engine/div2hub";
import { dps } from "../engine/dps";
import { AugmentId, Build, StatKey, WeaponType } from "../engine/schema";
import { decodeBuild, encodeBuild, parseSavedBuilds } from "../engine/share";
import { SPEC_POINTS, activeSets, aggregate, delta, specSummary } from "../engine/stats";
const baseline = Build.parse(buildJson);

const STORE = "d2bp.builds";
const readSaved = () => {
  try {
    return parseSavedBuilds(localStorage.getItem(STORE));
  } catch {
    return [];
  }
};
const writeSaved = (list: Build[]) => {
  try {
    localStorage.setItem(STORE, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
};

// Sayfa #b=<kod> ile açıldıysa o build yüklenir
const start = (() => {
  const code = new URLSearchParams(location.hash.slice(1)).get("b");
  if (!code) return { build: baseline, message: "" };
  const b = decodeBuild(code);
  return b
    ? { build: b, message: `Bağlantıdaki "${b.name}" açıldı.` }
    : { build: baseline, message: "Bağlantıdaki build okunamadı. Dosyadaki build açıldı." };
})();

type Gear = Build["gear"][number];
type Roll = Gear["attributes"][number];

// Oyundaki İngilizce adlar: stat ekranıyla birebir karşılaştırılabilsin
const LABEL: Record<StatKey, string> = {
  weaponDamage: "Weapon Damage",
  armor: "Armor",
  skillTier: "Skill Tier",
  criticalHitChance: "Critical Hit Chance",
  criticalHitDamage: "Critical Hit Damage",
  headshotDamage: "Headshot Damage",
  healthDamage: "Health Damage",
  armorDamage: "Armor Damage",
  protectionFromElites: "Protection from Elites",
  weaponHandling: "Weapon Handling",
  rateOfFire: "Rate of Fire",
  magazineSize: "Magazine Size",
  stability: "Stability",
  reloadSpeed: "Reload Speed",
  assaultRifleDamage: "Assault Rifle Damage",
  smgDamage: "SMG Damage",
  lmgDamage: "LMG Damage",
  marksmanRifleDamage: "Marksman Rifle Damage",
  rifleDamage: "Rifle Damage",
  shotgunDamage: "Shotgun Damage",
  pistolDamage: "Pistol Damage",
  magazineSizePercent: "Magazine Size %",
  accuracy: "Accuracy",
  optimalRange: "Optimal Range",
  ammoCapacity: "Ammo Capacity",
  totalArmor: "Total Armor %",
  health: "Health",
  totalHealth: "Total Health %",
  armorRegen: "Armor Regeneration",
  armorOnKill: "Armor on Kill",
  hazardProtection: "Hazard Protection",
  explosiveResistance: "Explosive Resistance",
  pulseResistance: "Pulse Resistance",
  burnResistance: "Burn Resistance",
  bleedResistance: "Bleed Resistance",
  shockResistance: "Shock Resistance",
  disruptResistance: "Disrupt Resistance",
  blindDeafResistance: "Blind/Deaf Resistance",
  disorientResistance: "Disorient Resistance",
  ensnareResistance: "Ensnare Resistance",
  incomingRepairs: "Incoming Repairs",
  threat: "Threat",
  explosiveDamage: "Explosive Damage",
  statusEffects: "Status Effects",
  skillDamage: "Skill Damage",
  skillHaste: "Skill Haste",
  skillDuration: "Skill Duration",
  skillHealth: "Skill Health",
  skillEfficiency: "Skill Efficiency",
  repairSkills: "Repair Skills",
};
const FLAT = new Set<StatKey>(["armor", "health", "skillTier", "magazineSize"]);

const SLOTS: [Gear["slot"], string][] = [
  ["mask", "Maske"],
  ["chest", "Göğüs"],
  ["backpack", "Çanta"],
  ["gloves", "Eldiven"],
  ["holster", "Holster"],
  ["kneepads", "Dizlik"],
];
const RARITY: Record<Gear["rarity"], string> = {
  highEnd: "High-End",
  named: "Named",
  gearSet: "Gear Set",
  exotic: "Exotic",
  prototype: "Prototype",
};

// Seçince yuvadaki parça katalogdakiyle değişir; expertise ve augment sıfırlanır
function GearPicker({ slot, slotName, onPick }: { slot: Gear["slot"]; slotName: string; onPick: (g: Gear) => void }) {
  const items = catalogGear.filter((g) => g.slot === slot);
  return (
    <select
      aria-label={`${slotName} için katalogdan parça seç`}
      value=""
      onChange={(e) => {
        const g = items[Number(e.target.value)];
        if (g) onPick(structuredClone(g));
      }}
    >
      <option value="">Katalogdan parça seç</option>
      {(["exotic", "named", "gearSet", "highEnd"] as const).map((rarity) => (
        <optgroup key={rarity} label={RARITY[rarity]}>
          {items.map((g, i) => g.rarity === rarity && <option key={i} value={i}>{g.name}</option>)}
        </optgroup>
      ))}
    </select>
  );
}

const MOD_GROUPS: [string, string][] = [
  ["offensive", "Offensive"],
  ["defensive", "Defensive"],
  ["skill", "Skill"],
];
const MOD_SLOTS = new Set<Gear["slot"]>(["mask", "chest", "backpack"]);
const WEAPON_SLOT = { optics: "Optics", magazine: "Magazine", muzzle: "Muzzle", underbarrel: "Underbarrel" };

const fmt = (n: number, digits: number) =>
  n.toLocaleString("tr-TR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const pct = (v: number) => Math.min(100, Math.max(0, v));
const effect = (r: Roll) =>
  `${LABEL[r.stat]} ${r.value < 0 ? "−" : "+"}${fmt(Math.abs(r.value), FLAT.has(r.stat) ? 0 : 1)}${FLAT.has(r.stat) ? "" : "%"}`;

// Yetenek adı ve oyundaki metni; metin katalogda yoksa sadece ad
function Talent({ name, note }: { name: string; note?: string }) {
  const text = catalogTalents[name];
  return (
    <p className="talent">
      <strong>{name}</strong>
      {note && <span className="tag">{note}</span>}
      {text && <span lang="en"> {text}</span>}
    </p>
  );
}

function Num({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <input
      type="number"
      step="0.1"
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.valueAsNumber || 0)}
    />
  );
}

function RollRow({ roll, onChange, onRemove }: { roll: Roll; onChange: (r: Roll) => void; onRemove?: () => void }) {
  return (
    <div className={onRemove ? "row removable" : "row"}>
      <select aria-label="Stat" value={roll.stat} onChange={(e) => onChange({ ...roll, stat: e.target.value as StatKey })}>
        {StatKey.options.map((s) => (
          <option key={s} value={s}>
            {LABEL[s]}
          </option>
        ))}
      </select>
      <Num label={`${LABEL[roll.stat]} değeri`} value={roll.value} onChange={(value) => onChange({ ...roll, value })} />
      {onRemove && (
        <button type="button" className="small" aria-label={`${LABEL[roll.stat]} satırını sil`} onClick={onRemove}>
          Sil
        </button>
      )}
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="row">
      <span>{label}</span>
      <Num label={label} value={value} onChange={onChange} />
    </label>
  );
}

function Compare({ label, before, after, digits, lowerIsBetter }: { label: string; before: number; after: number; digits: number; lowerIsBetter?: boolean }) {
  const diff = after - before;
  const zero = Math.abs(diff) < 0.5 / 10 ** digits;
  return (
    <tr>
      <th scope="row">{label}</th>
      <td>{fmt(before, digits)}</td>
      <td>{fmt(after, digits)}</td>
      <td className={`delta ${zero ? "zero" : diff > 0 !== !!lowerIsBetter ? "up" : "down"}`}>
        {zero ? "0" : `${diff > 0 ? "+" : "−"}${fmt(Math.abs(diff), digits)}`}
      </td>
    </tr>
  );
}

export default function App() {
  const [build, setBuild] = useState(start.build);
  const [reference, setReference] = useState(baseline);
  const [saved, setSaved] = useState(readSaved);
  const [message, setMessage] = useState(start.message);
  const edit = (fn: (b: Build) => void) =>
    setBuild((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });

  const persist = (list: Build[], done: string) => {
    setSaved(list);
    setMessage(writeSaved(list) ? done : "Tarayıcı depolaması kapalı. Kayıt sadece bu sekme açıkken durur.");
  };
  const exists = saved.some((b) => b.name === build.name);
  const save = () => persist([...saved.filter((b) => b.name !== build.name), build], `"${build.name}" kaydedildi.`);
  const remove = (name: string) => {
    if (!confirm(`"${name}" silinsin mi? Bu geri alınamaz.`)) return;
    if (reference.name === name && reference !== baseline) setReference(baseline);
    persist(
      saved.filter((b) => b.name !== name),
      `"${name}" silindi.`,
    );
  };
  const share = async () => {
    const url = `${location.origin}${location.pathname}#b=${encodeBuild(build)}`;
    history.replaceState(null, "", url);
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Bağlantı kopyalandı. Açan kişi bu build'i görür.");
    } catch {
      setMessage("Kopyalanamadı. Bağlantı adres çubuğunda, oradan kopyala.");
    }
  };

  const ref = useMemo(() => ({ s: aggregate(reference, game), d: dps(reference, game) }), [reference]);
  const baseSummary = ref.s;
  const baseDps = ref.d;
  const same = JSON.stringify(build) === JSON.stringify(reference);

  const now = aggregate(build, game);
  const nowDps = dps(build, game);
  const d = delta(baseSummary, now);
  const chc = now.totals.criticalHitChance ?? 0;
  const cap = game.caps.find((c) => c.stat === "criticalHitChance")?.value ?? 100;
  const w = build.weapon;
  const a = build.assumptions;
  const mode = game.modes.find((m) => m.id === a.mode) ?? game.modes[0];
  const sets = activeSets(build, game);
  const spec = specSummary(build, game);
  // Görünüm için: düğümün üst zincirindeki düğüm sayısı (hub'lar sayılmaz)
  const depth = (name?: string): number => {
    const parent = spec?.spec.nodes.find((n) => n.name === name);
    return parent ? 1 + depth(parent.parent) : 0;
  };

  return (
    <div className="layout">
      <aside className="panel" aria-live="polite">
        <h1>{build.name}</h1>
        <p className="hint">Sağdaki değerleri değiştir. Fark, seçtiğin referans build'e göre hesaplanır.</p>
        <label className="stack">
          <span>Referans build</span>
          <select
            value={reference === baseline ? "" : reference.name}
            onChange={(e) => setReference(saved.find((b) => b.name === e.target.value) ?? baseline)}
          >
            <option value="">Dosyadaki build</option>
            {saved.map((b) => (
              <option key={b.name} value={b.name}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <button type="button" disabled={same} onClick={() => setBuild(reference)}>
          Referansa dön
        </button>

        <div className="chc">
          <div className="chc-label">
            <span>Critical Hit Chance</span>
            <span>
              {fmt(chc, 1)} / sınır {cap}
            </span>
          </div>
          <div className="chc-bar">
            <div className="chc-fill" style={{ width: `${Math.max(0, Math.min(chc, cap))}%` }} />
            <div className="chc-over" style={{ left: `${cap}%`, width: `${Math.max(0, Math.min(chc, 100) - cap)}%` }} />
            <div className="chc-cap" style={{ left: `${cap}%` }} />
          </div>
          {now.warnings.map((x) => (
            <p key={x.stat} className="warn">
              {LABEL[x.stat]} sınırı {x.cap}. {fmt(x.wasted, 1)} puan boşa gidiyor.
            </p>
          ))}
        </div>

        <table>
          <thead>
            <tr>
              <th scope="col">Stat</th>
              <th scope="col">Referans</th>
              <th scope="col">Bu build</th>
              <th scope="col">Fark</th>
            </tr>
          </thead>
          <tbody className="headline">
            <Compare label="DPS, sürekli ateş" before={baseDps.dps} after={nowDps.dps} digits={0} />
            <Compare label="Mermi hasarı, ortalama" before={baseDps.bulletDamage} after={nowDps.bulletDamage} digits={0} />
          </tbody>
          <tbody className="group">
            <Compare label="Silah hasarı" before={baseSummary.weapon.damage} after={now.weapon.damage} digits={0} />
            <Compare label="RPM" before={baseSummary.weapon.rpm} after={now.weapon.rpm} digits={0} />
            <Compare label="Şarjör, efektif" before={baseDps.magazine} after={nowDps.magazine} digits={1} />
            <Compare label="Reload, sn" before={baseSummary.weapon.reloadSec} after={now.weapon.reloadSec} digits={2} lowerIsBetter />
            <Compare label="Stack, ortalama" before={baseDps.avgStacks} after={nowDps.avgStacks} digits={1} />
            <Compare label="Stack sınırı" before={baseDps.maxStacks} after={nowDps.maxStacks} digits={0} />
          </tbody>
          <tbody>
            {StatKey.options.map((stat) => {
              const row = d.stats.find((s) => s.stat === stat);
              return row && <Compare key={stat} label={LABEL[stat]} before={row.before} after={row.after} digits={FLAT.has(stat) ? 0 : 1} />;
            })}
          </tbody>
        </table>
      </aside>

      <main>
        <section className="card">
          <header>
            <span className="slot">Kaydet ve paylaş</span>
          </header>
          <div className="actions">
            <label className="stack name">
              <span>Build adı</span>
              <input type="text" value={build.name} onChange={(e) => edit((b) => void (b.name = e.target.value))} />
            </label>
            <button type="button" className="primary" disabled={!build.name.trim()} onClick={save}>
              {exists ? "Üzerine kaydet" : "Kaydet"}
            </button>
            <button type="button" onClick={share}>
              Bağlantıyı kopyala
            </button>
          </div>
          <p className="hint" role="status">
            {message}
          </p>
          {saved.length === 0 ? (
            <p className="hint">Kayıtlı build yok. Kaydettiklerin bu tarayıcıda durur.</p>
          ) : (
            <table className="saved">
              <thead>
                <tr>
                  <th scope="col">Kayıtlı build</th>
                  <th scope="col">DPS</th>
                  <th scope="col">
                    <span className="sr-only">İşlemler</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {saved.map((b) => (
                  <tr key={b.name}>
                    <th scope="row">{b.name}</th>
                    <td>{fmt(dps(b, game).dps, 0)}</td>
                    <td className="buttons">
                      <button
                        type="button"
                        onClick={() => {
                          setBuild(b);
                          setMessage(`"${b.name}" açıldı.`);
                        }}
                      >
                        Aç
                      </button>
                      <button type="button" disabled={reference === b} onClick={() => setReference(b)}>
                        Referans yap
                      </button>
                      <button type="button" onClick={() => remove(b.name)}>
                        Sil
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="card weapon">
          <header>
            <span className="slot">Silah, {w.type}</span>
            <h2>{w.name}</h2>
          </header>
          {w.talent && <Talent name={w.talent} note="hesaba girmiyor" />}
          <label className="stack">
            <span>Katalogdan silah seç</span>
            <select
              value=""
              onChange={(e) => {
                const c = catalogWeapons[Number(e.target.value)];
                if (c) edit((b) => void (b.weapon = { ...structuredClone(c.weapon), expertise: b.weapon.expertise }));
              }}
            >
              <option value="">Baz değerleri, sabit core ve mod'ları yükler</option>
              {WeaponType.options.map((t) => (
                <optgroup key={t} label={t}>
                  {catalogWeapons.map(
                    (c, i) =>
                      c.weapon.type === t && (
                        <option key={i} value={i}>
                          {c.weapon.name}
                          {c.rarity !== "highEnd" && ` (${RARITY[c.rarity]})`}
                        </option>
                      ),
                  )}
                </optgroup>
              ))}
            </select>
          </label>
          {w.note && <p className="hint">{w.note}</p>}
          <div className="cols">
            <div>
              <Field label="Baz hasar" value={w.baseDamage} onChange={(v) => edit((b) => void (b.weapon.baseDamage = v))} />
              <Field label="Baz RPM" value={w.rpm} onChange={(v) => edit((b) => void (b.weapon.rpm = v))} />
              <Field label="Baz şarjör" value={w.magSize} onChange={(v) => edit((b) => void (b.weapon.magSize = Math.max(0, v)))} />
              <Field label="Baz reload, saniye" value={w.reloadSec} onChange={(v) => edit((b) => void (b.weapon.reloadSec = Math.max(0, v)))} />
              <Field label="Expertise %" value={w.expertise ?? 0} onChange={(v) => edit((b) => void (b.weapon.expertise = v))} />
            </div>
            <div>
              {w.coreAttrs.map((r, j) => (
                <RollRow key={`c${j}`} roll={r} onChange={(r) => edit((b) => void (b.weapon.coreAttrs[j] = r))} />
              ))}
              <div className="row">
                <select
                  aria-label="Silahın 3. attribute'u"
                  value={w.attribute?.stat ?? ""}
                  onChange={(e) =>
                    edit((b) => {
                      const a = catalogWeaponAttributes.find((a) => a.stat === e.target.value);
                      if (a) b.weapon.attribute = { ...a };
                      else delete b.weapon.attribute;
                    })
                  }
                >
                  <option value="">3. attribute yok</option>
                  {/* named silahın sabit attribute'u listede olmayabilir */}
                  {w.attribute && !catalogWeaponAttributes.some((a) => a.stat === w.attribute!.stat) && (
                    <option value={w.attribute.stat}>{LABEL[w.attribute.stat]}</option>
                  )}
                  {catalogWeaponAttributes.map((a) => (
                    <option key={a.stat} value={a.stat}>
                      {effect(a)}
                    </option>
                  ))}
                </select>
                {w.attribute && (
                  <Num label="3. attribute değeri" value={w.attribute.value} onChange={(v) => edit((b) => void (b.weapon.attribute!.value = v))} />
                )}
              </div>
              {w.modSlots?.map((s, j) => (
                <label key={s.slot} className="row">
                  <span>{WEAPON_SLOT[s.slot]}</span>
                  <select
                    aria-label={`${WEAPON_SLOT[s.slot]} mod`}
                    value={s.mod?.name ?? ""}
                    onChange={(e) =>
                      edit((b) => {
                        const m = catalogWeaponMods.find((m) => m.name === e.target.value);
                        const slot = b.weapon.modSlots![j];
                        if (m) slot.mod = { name: m.name, stats: structuredClone(m.stats) };
                        else delete slot.mod;
                      })
                    }
                  >
                    <option value="">Mod yok</option>
                    {catalogWeaponMods.map(
                      (m) =>
                        m.category === s.slot &&
                        m.compatibility.includes(s.type) && (
                          <option key={m.name} value={m.name}>
                            {m.name}: {m.stats.map(effect).join(", ") || "modelde karşılığı yok"}
                          </option>
                        ),
                    )}
                  </select>
                </label>
              ))}
              {w.mods.map((r, j) => (
                <RollRow
                  key={`m${j}`}
                  roll={r}
                  onChange={(r) => edit((b) => void (b.weapon.mods[j] = r))}
                  onRemove={() => edit((b) => void b.weapon.mods.splice(j, 1))}
                />
              ))}
              <div className="actions">
                <button type="button" className="small" onClick={() => edit((b) => void b.weapon.mods.push({ stat: "criticalHitChance", value: 0 }))}>
                  Mod ekle
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="card">
          <header>
            <span className="slot">DPS varsayımları</span>
          </header>
          <p className="hint">Bunlar ölçüm değil, tahmin. Kendi oyununa göre değiştir. DPS, stack'ler oturduktan sonraki sürekli ateş içindir.</p>
          <div className="cols">
            <Field label="İsabet %" value={a.accuracy} onChange={(v) => edit((b) => void (b.assumptions.accuracy = pct(v)))} />
            <Field label="Kafa vuruşu %" value={a.headshotRate} onChange={(v) => edit((b) => void (b.assumptions.headshotRate = pct(v)))} />
            <Field label="Hasarın cana giden payı %" value={a.healthShare} onChange={(v) => edit((b) => void (b.assumptions.healthShare = pct(v)))} />
            <label className="stack">
              <span>Oyun modu</span>
              <select value={mode.id} onChange={(e) => edit((b) => void (b.assumptions.mode = e.target.value))}>
                {game.modes.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {!mode.augments && <p className="hint">{mode.name} modunda augment'ler kapalı. Paradox ve Echo DPS'e sayılmıyor.</p>}
        </section>

        <section className="card">
          <header>
            <span className="slot">Set ve marka bonusları</span>
          </header>
          {sets.length === 0 && <p className="hint">Takılı parçalarda set ya da marka yok.</p>}
          {sets.map(({ def, pieces, kind }) => (
            <div key={def.id} className="set">
              <h3>
                {def.name} <span className="count">{pieces} parça</span>
              </h3>
              <ul>
                {def.bonuses.map((b) => (
                  <li key={b.pieces} className={pieces >= b.pieces ? "on" : "off"}>
                    <span className="need">{b.pieces}</span>
                    <div>
                      {b.effects.map(effect).join(", ")}
                      {b.talent && (
                        <Talent name={b.talent} note={b.stacking ? "DPS'e giriyor" : kind === "gearSet" ? "hesaba girmiyor" : undefined} />
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="hint">Yetenek metinleri div2hub/game-data'dan, oyundaki İngilizce haliyle.</p>
        </section>

        <div className="gear">
          {SLOTS.map(([slot, slotName]) => {
            const i = build.gear.findIndex((g) => g.slot === slot);
            const g = build.gear[i];
            const pick = (p: Gear) =>
              edit((b) => {
                const j = b.gear.findIndex((x) => x.slot === slot);
                if (j < 0) b.gear.push(p);
                else b.gear[j] = p;
              });
            if (!g)
              return (
                <section key={slot} className="card">
                  <span className="slot">{slotName}</span>
                  <p className="hint">Bu yuvada parça yok.</p>
                  <GearPicker slot={slot} slotName={slotName} onPick={pick} />
                </section>
              );
            return (
              <section key={slot} className="card">
                <header>
                  <span className="slot">
                    {slotName}, {RARITY[g.rarity]}
                  </span>
                  <h2>{g.name}</h2>
                </header>
                {g.talent && <Talent name={g.talent} />}
                <GearPicker slot={slot} slotName={slotName} onPick={pick} />
                <select
                  aria-label={`${slotName} set ya da marka`}
                  value={g.gearSet ? `gearSet:${g.gearSet}` : g.brand ? `brand:${g.brand}` : ""}
                  onChange={(e) =>
                    edit((b) => {
                      const x = b.gear[i];
                      delete x.gearSet;
                      delete x.brand;
                      const [kind, id] = e.target.value.split(":");
                      if (id) x[kind as "gearSet" | "brand"] = id;
                    })
                  }
                >
                  <option value="">Set ya da marka yok</option>
                  {game.gearSets.map((s) => (
                    <option key={s.id} value={`gearSet:${s.id}`}>
                      {s.name}
                    </option>
                  ))}
                  {game.brands.map((s) => (
                    <option key={s.id} value={`brand:${s.id}`}>
                      {s.name}
                    </option>
                  ))}
                </select>
                {g.core.map((c, j) => (
                  <label key={c.type} className={`row core ${c.type}`}>
                    <span>{LABEL[c.type]}</span>
                    <Num label={`${slotName} ${LABEL[c.type]}`} value={c.value} onChange={(v) => edit((b) => void (b.gear[i].core[j].value = v))} />
                  </label>
                ))}
                {g.attributes.map((r, j) => (
                  <RollRow
                    key={j}
                    roll={r}
                    onChange={(r) => edit((b) => void (b.gear[i].attributes[j] = r))}
                    onRemove={() => edit((b) => void b.gear[i].attributes.splice(j, 1))}
                  />
                ))}
                <div className="actions">
                  <button
                    type="button"
                    className="small"
                    onClick={() => edit((b) => void b.gear[i].attributes.push({ stat: "criticalHitChance", value: 0 }))}
                  >
                    Attribute ekle
                  </button>
                </div>
                {(g.modSlot ?? MOD_SLOTS.has(slot)) && (
                  <div className="row augment">
                    <select
                      aria-label={`${slotName} gear mod`}
                      value={g.mod?.stat ?? ""}
                      onChange={(e) =>
                        edit((b) => {
                          const m = catalogGearMods.find((m) => m.roll.stat === e.target.value);
                          if (m) b.gear[i].mod = { ...m.roll };
                          else delete b.gear[i].mod;
                        })
                      }
                    >
                      <option value="">Gear mod yok</option>
                      {MOD_GROUPS.map(([cat, name]) => (
                        <optgroup key={cat} label={name}>
                          {catalogGearMods.map(
                            (m) => m.category === cat && <option key={m.roll.stat} value={m.roll.stat}>{effect(m.roll)}</option>,
                          )}
                        </optgroup>
                      ))}
                    </select>
                    {g.mod && (
                      <Num label={`${slotName} gear mod değeri`} value={g.mod.value} onChange={(v) => edit((b) => void (b.gear[i].mod!.value = v))} />
                    )}
                  </div>
                )}
                <div className="row augment">
                  <select
                    aria-label={`${slotName} augment`}
                    value={g.augment?.id ?? ""}
                    onChange={(e) =>
                      edit((b) => {
                        const x = b.gear[i];
                        if (!e.target.value) delete x.augment;
                        else x.augment = { level: 1, value: 0, ...x.augment, id: e.target.value as AugmentId };
                      })
                    }
                  >
                    <option value="">Augment yok</option>
                    {AugmentId.options.map((id) => (
                      <option key={id} value={id}>
                        {id[0].toUpperCase() + id.slice(1)} augment
                      </option>
                    ))}
                  </select>
                  {g.augment && (
                    <Num
                      label={`${slotName} augment yüzdesi`}
                      value={g.augment.value ?? 0}
                      onChange={(v) => edit((b) => void (b.gear[i].augment!.value = Math.max(0, v)))}
                    />
                  )}
                </div>
              </section>
            );
          })}
        </div>

        <section className="card">
          <header>
            <span className="slot">Specialization</span>
          </header>
          <select
            aria-label="Specialization ağacı"
            value={build.specialization?.id ?? ""}
            onChange={(e) =>
              edit((b) => {
                if (e.target.value) b.specialization = { id: e.target.value, tiers: {} };
                else delete b.specialization;
              })
            }
          >
            <option value="">Specialization yok</option>
            {game.specializations?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          {spec && (
            <>
              <p className={spec.points > SPEC_POINTS ? "warn" : "hint"}>
                Puan {spec.points} / {SPEC_POINTS}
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
                          aria-label={`${node.name} kademesi`}
                          value={tier}
                          onChange={(e) =>
                            edit((b) => {
                              const v = Number(e.target.value);
                              if (v) b.specialization!.tiers[node.name] = v;
                              else delete b.specialization!.tiers[node.name];
                            })
                          }
                        >
                          {[0, ...node.costs.map((_, i) => i + 1)].map((t) => (
                            <option key={t} value={t}>
                              {t === 0 ? "Alınmadı" : `Kademe ${t} (${node.costs.slice(0, t).reduce((a, c) => a + c, 0)} puan)`}
                            </option>
                          ))}
                        </select>
                      </label>
                      <p className="talent">
                        {fx.length > 0 && <span className="tag">{fx.map(effect).join(", ")}</span>}
                        <span lang="en"> {node.texts[Math.max(0, tier - 1)]}</span>
                      </p>
                    </li>
                  );
                })}
              </ul>
              <p className="hint">
                Sadece "Increases … by N%" kademeleri stat'a eklenir; diğerleri metin olarak durur. Kalibrasyon satırına specialization'dan gelen bir
                değer koyduysan oradan düş.
              </p>
            </>
          )}
        </section>

        <section className="card">
          <header>
            <span className="slot">Gear ve silah dışı kaynaklar</span>
          </header>
          <p className="hint">
            SHD Watch gibi kaynakları buraya oyundaki değerleriyle ekle. Eklediğin kadarını kalibrasyon satırlarından düş.
          </p>
          <div className="cols">
            {build.other.map((o, i) => (
              <div key={i}>
                <label className="stack">
                  <span>
                    Kaynak adı {o.calibrated && <span className="tag">kalibre, doğrulanmadı</span>}
                    {o.verified && <span className="tag">oyundan doğrulandı</span>}
                  </span>
                  <input type="text" value={o.source} onChange={(e) => edit((b) => void (b.other[i].source = e.target.value))} />
                </label>
                {o.stats.map((r, j) => (
                  <RollRow
                    key={j}
                    roll={r}
                    onChange={(r) => edit((b) => void (b.other[i].stats[j] = r))}
                    onRemove={() => edit((b) => void b.other[i].stats.splice(j, 1))}
                  />
                ))}
                <div className="actions">
                  <button type="button" className="small" onClick={() => edit((b) => void b.other[i].stats.push({ stat: "weaponDamage", value: 0 }))}>
                    Satır ekle
                  </button>
                  <button type="button" className="small" onClick={() => edit((b) => void b.other.splice(i, 1))}>
                    Kaynağı sil
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="actions">
            <button type="button" onClick={() => edit((b) => void b.other.push({ source: "Specialization", stats: [] }))}>
              Kaynak ekle
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
