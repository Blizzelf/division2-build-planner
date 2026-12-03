// Uygulama simgesini üretir: public/icon.svg ve PNG'ler. Bağımlılık yok (PNG'yi zlib ile yazar).
// İşaret: altı gear yuvası, biri seçili. Kendi çizimimiz; oyunun amblemi değil.
// Çalıştır: node scripts/make-icons.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const BG = "#20241f";
const SLOT = "#555d50";
const PICK = "#f0701a";
// 512'lik ızgara: 3 × 96 + 2 × 32 = 352 genişlik, 2 × 112 + 32 = 256 yükseklik; ortalı, maskable güvenli alanın içinde
const rects = [0, 1, 2, 3, 4, 5].map((i) => ({ x: 80 + (i % 3) * 128, y: 128 + Math.floor(i / 3) * 144, w: 96, h: 112, fill: i === 4 ? PICK : SLOT }));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${BG}"/>${rects
  .map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${r.fill}"/>`)
  .join("")}</svg>\n`;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc(body), body.length + 4);
  return out;
};

function png(size) {
  const k = size / 512;
  const row = size * 3 + 1;
  const raw = Buffer.alloc(row * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const hit = rects.find((r) => x >= r.x * k && x < (r.x + r.w) * k && y >= r.y * k && y < (r.y + r.h) * k);
      raw.set(rgb(hit ? hit.fill : BG), y * row + 1 + x * 3);
    }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 2, 0, 0, 0], 8); // 8 bit, RGB
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

mkdirSync("public", { recursive: true });
writeFileSync("public/icon.svg", svg);
for (const size of [192, 512]) writeFileSync(`public/icon-${size}.png`, png(size));
console.log("public/icon.svg, icon-192.png, icon-512.png yazıldı");
