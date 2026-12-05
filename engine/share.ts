import { z } from "zod";
import { Build, type GameData } from "./schema";

type Events = NonNullable<GameData["events"]>;
type Rolls = Build["other"][number]["stats"];

// Build → URL-safe base64 (UTF-8). No server; the code travels in the #b= part of the address.
// shortcut: no compression, the link is ~5 KB; add CompressionStream("deflate-raw") if that gets too long
export function encodeBuild(build: Build): string {
  let bin = "";
  for (const byte of new TextEncoder().encode(JSON.stringify(build))) bin += String.fromCharCode(byte);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// A weapon's base headshot damage used to be a row under Sources ("<weapon> base Headshot Damage"); now the weapon carries it.
// An old link or saved build still has the row: it moves onto the weapon, or goes when the weapon has its own, so it is never counted twice.
// A season event's bonuses used to sit in the build as a "Calibration" row, before their source was known. A row marked calibrated
// whose stats are exactly an event's is that event: the row goes and the event is switched on, so it is counted once and can be switched off.
// events: the game data's; a caller that passes none converts nothing.
export function upgradeBuild(build: Build, events: Events = []): Build {
  const same = (a: Rolls, b: Rolls) => a.length === b.length && b.every((x) => a.some((y) => y.stat === x.stat && y.value === x.value));
  for (const e of events) {
    const row = build.other.find((o) => o.calibrated && same(o.stats, e.stats));
    if (!row) continue;
    const on = build.assumptions.events ?? [];
    build = { ...build, other: build.other.filter((o) => o !== row), assumptions: { ...build.assumptions, events: on.includes(e.id) ? on : [...on, e.id] } };
  }
  // The editor used to save an augment value of 0 when a type was picked; every augment is above 0 at every level, so 0 means "not read"
  if (build.gear.some((g) => g.augment?.value === 0))
    build = { ...build, gear: build.gear.map((g) => (g.augment?.value === 0 ? { ...g, augment: { id: g.augment.id, level: g.augment.level } } : g)) };
  const row = build.other.find((o) => o.source.includes("base Headshot Damage") && o.stats.length === 1 && o.stats[0].stat === "headshotDamage");
  if (!row) return build;
  const own = build.weapon.coreAttrs.some((a) => a.stat === "headshotDamage");
  const { stat, value } = row.stats[0];
  return { ...build, other: build.other.filter((o) => o !== row), weapon: own ? build.weapon : { ...build.weapon, coreAttrs: [...build.weapon.coreAttrs, { stat, value }] } };
}

// The link comes from outside: always run it through the schema, never throw.
// shortcut: no versioning; an old link returns null if the schema changes in a way upgradeBuild does not cover
export function decodeBuild(code: string, events?: Events): Build | null {
  try {
    const bin = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
    const json = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    const r = Build.safeParse(JSON.parse(json));
    return r.success ? upgradeBuild(r.data, events) : null;
  } catch {
    return null;
  }
}

// Import: records merge by name. If a name appears twice in the file the last one wins.
export function mergeBuilds(current: Build[], incoming: Build[], overwrite: boolean) {
  const list = [...current];
  let added = 0;
  let replaced = 0;
  let skipped = 0;
  for (const b of new Map(incoming.map((x) => [x.name, x])).values()) {
    const i = list.findIndex((x) => x.name === b.name);
    if (i < 0) {
      list.push(b);
      added++;
    } else if (overwrite) {
      list[i] = b;
      replaced++;
    } else skipped++;
  }
  return { list, added, replaced, skipped };
}

// localStorage content: one corrupt record must not drop the rest of the list
export function parseSavedBuilds(raw: string | null, events?: Events): Build[] {
  try {
    const list = z.array(z.unknown()).parse(JSON.parse(raw ?? "[]"));
    return list.flatMap((item) => {
      const r = Build.safeParse(item);
      return r.success ? [upgradeBuild(r.data, events)] : [];
    });
  } catch {
    return [];
  }
}
