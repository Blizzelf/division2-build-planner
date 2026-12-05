import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import buildJson from "../builds/blizzelf-striker.json";
import { catalogGame } from "../engine/div2hub";
import { dps } from "../engine/dps";
import { Build } from "../engine/schema";
import { decodeBuild, encodeBuild, mergeBuilds, parseSavedBuilds } from "../engine/share";
import { aggregate } from "../engine/stats";
import { LANG_STORE, dict, fmtNumber, makeT, pickLang, type Key, type Lang } from "./i18n";
import type { Gear } from "./labels";

export const game = catalogGame;
const baseline = Build.parse(buildJson);
const STORE = "d2bp.builds";

// Storage may be off (private window): read returns null, write returns false
const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

type Message = { key: Key; vars?: Record<string, string | number> } | null;

// If the page was opened with #b=<code>, that build is loaded
const start = ((): { build: Build; message: Message } => {
  const code = new URLSearchParams(location.hash.slice(1)).get("b");
  if (!code) return { build: baseline, message: null };
  const b = decodeBuild(code, game.events);
  return b ? { build: b, message: { key: "link.opened", vars: { name: b.name } } } : { build: baseline, message: { key: "link.invalid" } };
})();

export type Screen = "build" | "compare" | "saved" | "library" | "settings";
export type Selected = "weapon" | Gear["slot"] | "spec" | "skills" | "sources" | "assumptions";

function useAppState() {
  const [build, setBuild] = useState(start.build);
  const [reference, setReference] = useState(baseline);
  const [saved, setSaved] = useState(() => parseSavedBuilds(read(STORE), game.events));
  const [note, setNote] = useState<Message>(start.message);
  const [lang, setLangState] = useState<Lang>(() => pickLang(read(LANG_STORE)));
  const [screen, setScreen] = useState<Screen>("build");
  const [selected, setSelected] = useState<Selected>("weapon");

  const t = useMemo(() => makeT(lang), [lang]);
  const fmt = (n: number, digits: number) => fmtNumber(lang, n, digits);
  // The percent sign goes first in Turkish, last in English
  const percent = (n: number, digits: number) => (lang === "tr" ? `%${fmt(n, digits)}` : `${fmt(n, digits)}%`);
  useEffect(() => void (document.documentElement.lang = lang), [lang]);
  const setLang = (l: Lang) => {
    setLangState(l);
    write(LANG_STORE, l);
  };

  const edit = (fn: (b: Build) => void) =>
    setBuild((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });

  const persist = (list: Build[], done: Message) => {
    setSaved(list);
    setNote(write(STORE, JSON.stringify(list)) ? done : { key: "storage.off" });
  };
  const exists = saved.some((b) => b.name === build.name);
  const save = () => persist([...saved.filter((b) => b.name !== build.name), build], { key: "saved.done", vars: { name: build.name } });
  const remove = (name: string) => {
    if (!confirm(t("saved.confirmDelete", { name }))) return;
    if (reference.name === name && reference !== baseline) setReference(baseline);
    persist(
      saved.filter((b) => b.name !== name),
      { key: "saved.deleted", vars: { name } },
    );
  };
  const open = (b: Build) => {
    setBuild(b);
    setNote({ key: "saved.opened", vars: { name: b.name } });
  };
  const exportSaved = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(saved, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "d2bp-builds.json";
    a.click();
    // Revoking in the same tick can cancel the download in some browsers
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  // The file comes from outside: parseSavedBuilds runs it through the schema and skips broken records
  const importSaved = (text: string) => {
    const incoming = parseSavedBuilds(text, game.events);
    if (incoming.length === 0) return setNote({ key: "saved.importInvalid" });
    const clash = new Set(incoming.map((b) => b.name).filter((n) => saved.some((s) => s.name === n))).size;
    const r = mergeBuilds(saved, incoming, clash > 0 && confirm(t("saved.confirmOverwrite", { n: clash })));
    persist(r.list, { key: "saved.imported", vars: { added: r.added, replaced: r.replaced, skipped: r.skipped } });
  };
  const share = async () => {
    const url = `${location.origin}${location.pathname}#b=${encodeBuild(build)}`;
    history.replaceState(null, "", url);
    try {
      await navigator.clipboard.writeText(url);
      setNote({ key: "share.copied" });
    } catch {
      setNote({ key: "share.failed" });
    }
  };

  const ref = useMemo(() => ({ s: aggregate(reference, game), d: dps(reference, game) }), [reference]);
  const now = useMemo(() => aggregate(build, game), [build]);
  const nowDps = useMemo(() => dps(build, game), [build]);
  // A game mode name is translated if the dictionary has it; otherwise the name in the data stays
  const modeName = (m: { id: string; name: string }) => (`mode.${m.id}` in dict.tr ? t(`mode.${m.id}` as Key) : m.name);

  return {
    build, reference, baseline, saved, exists, message: note ? t(note.key, note.vars) : "",
    edit, open, setBuild, setReference, save, remove, share, exportSaved, importSaved,
    now, nowDps, ref,
    lang, setLang, t, fmt, percent, modeName,
    screen, setScreen, selected, setSelected,
  };
}

const Ctx = createContext<ReturnType<typeof useAppState> | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  return <Ctx.Provider value={useAppState()}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be called inside AppProvider");
  return v;
}
