import { z } from "zod";
import { Build } from "./schema";

// Build → URL-safe base64 (UTF-8). No server; the code travels in the #b= part of the address.
// shortcut: no compression, the link is ~5 KB; add CompressionStream("deflate-raw") if that gets too long
export function encodeBuild(build: Build): string {
  let bin = "";
  for (const byte of new TextEncoder().encode(JSON.stringify(build))) bin += String.fromCharCode(byte);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// The link comes from outside: always run it through the schema, never throw.
// shortcut: no versioning/migration; old links return null if the schema changes
export function decodeBuild(code: string): Build | null {
  try {
    const bin = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
    const json = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    const r = Build.safeParse(JSON.parse(json));
    return r.success ? r.data : null;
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
export function parseSavedBuilds(raw: string | null): Build[] {
  try {
    const list = z.array(z.unknown()).parse(JSON.parse(raw ?? "[]"));
    return list.flatMap((item) => {
      const r = Build.safeParse(item);
      return r.success ? [r.data] : [];
    });
  } catch {
    return [];
  }
}
