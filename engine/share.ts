import { z } from "zod";
import { Build } from "./schema";

// Build → URL-güvenli base64 (UTF-8). Sunucu yok; kod adresin #b= kısmında taşınır.
// shortcut: sıkıştırma yok, bağlantı ~5 KB; uzun gelirse CompressionStream("deflate-raw") ekle
export function encodeBuild(build: Build): string {
  let bin = "";
  for (const byte of new TextEncoder().encode(JSON.stringify(build))) bin += String.fromCharCode(byte);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Bağlantı dışarıdan gelir: her zaman şemadan geçir, hata fırlatma.
// shortcut: sürüm/göç yok; şema değişirse eski bağlantılar null döner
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

// İçe aktarma: kayıtlar ada göre birleşir. Dosyada aynı ad iki kez geçerse sonuncusu sayılır.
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

// localStorage içeriği: bozuk tek kayıt listenin geri kalanını düşürmesin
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
