// Kategori kapak görseli seçimi (07-12-2026, Mert: "ana ürün kapak sayfalarını orjinal ürün varsa içindeki
// orjinal ve en kaliteli görselden seç"). Eskiden kapak, kategorideki ilk görselli ürünün görseliydi; bu
// çoğu zaman AOM küre yer tutucusuydu. Şimdi: yer tutucu olmayan (orijinal) görseller arasından piksel
// alanı en büyük olan seçilir; hiç orijinal yoksa eski davranış (ilk görsel) korunur.
// Boyutlar derleme sırasında public/ altındaki dosyanın başlığından okunur (JPEG/PNG/WebP), sonuç önbelleğe alınır.
import fs from "node:fs";
import path from "node:path";
import type { Product } from "@/data/magaza";

const PLACEHOLDER = "aom-kure-gorsel-yok";
const cache = new Map<string, number>();

function readSize(buf: Buffer): [number, number] | null {
  // PNG
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  // WebP (VP8 / VP8L / VP8X)
  if (buf.length > 30 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    const kind = buf.toString("ascii", 12, 16);
    if (kind === "VP8 ") return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
    if (kind === "VP8L") {
      const b = buf.readUInt32LE(21);
      return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1];
    }
    if (kind === "VP8X") return [buf.readUIntLE(24, 3) + 1, buf.readUIntLE(27, 3) + 1];
    return null;
  }
  // JPEG: SOF işaretçisini ara
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) return null;
      const m = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
      i += 2 + len;
    }
  }
  return null;
}

/** Görselin piksel alanı (bulunamazsa 0). */
function area(src: string): number {
  const hit = cache.get(src);
  if (hit !== undefined) return hit;
  let a = 0;
  try {
    if (src.startsWith("/")) {
      const buf = fs.readFileSync(path.join(process.cwd(), "public", decodeURIComponent(src)));
      const s = readSize(buf);
      if (s) a = s[0] * s[1];
    }
  } catch {
    a = 0;
  }
  cache.set(src, a);
  return a;
}

/** Ürün listesinden kapak görseli: en yüksek çözünürlüklü orijinal görsel, yoksa ilk görsel. */
export function kapakGorseli(items: Product[]): Product["image"] | undefined {
  let best: Product["image"] | undefined;
  let bestArea = 0;
  for (const p of items) {
    const img = p.image;
    if (!img || img.src.includes(PLACEHOLDER)) continue;
    const a = area(img.src);
    if (a > bestArea) {
      best = img;
      bestArea = a;
    }
  }
  return best ?? items.find((p) => p.image)?.image;
}
