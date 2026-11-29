// AOM'un mevcut sitesindeki ikinci el ürünleri Otomasyon Borsası'na aktarım için hazırlar.
//
// Çıktılar (otomasyon-borsasi/aktarim/ altında):
//   aom-ilanlar.csv      → Excel'de açılır (UTF-8, ";" ayraçlı). AOM fiyat, durum, test, garanti sütunlarını doldurur.
//   katalog-seed.sql     → Kategori ve marka listesini veritabanına yükler.
//   ozet.txt             → Sayılar ve eksikler.
//
// Çalıştırma (otomasyon-borsasi klasöründen):  node scripts/aom-aktarim.mjs
// Kaynak veri değiştirilmez; yalnız okunur.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const SRC = join(here, "..", "..", "AOM_Web_v2_02-10-2026", "src", "data", "ikinci-el_07-10-2026.json");
const OUT = join(here, "..", "aktarim");

/** @type {{slug:string,brand:string,model:string,name:string,category:string,group:string,specs:[string,string][],qty:number|null,img:{file:string,scope:string}|null,source:string}[]} */
const rows = JSON.parse(readFileSync(SRC, "utf8"));

const slugify = (s) =>
  s.toLocaleLowerCase("tr-TR")
    .replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const knownBrands = [...new Set(rows.map((r) => r.brand.trim()).filter(Boolean))];

// Markası boş kayıtlar için öneri: önce ürün adında geçen bilinen marka, sonra model kodu kalıbı.
// Öneriler kesin değildir; AOM "marka" sütununu onaylayarak doldurur.
const CODE_RULES = [
  [/^(HG|HGH|HGW|EG|EGH|EGW|MGN|MGW)\d/i, "HIWIN"],
  [/^(3RG|3RT|3RV|6ES7|6SL3|6EP)/i, "Siemens"],
  [/^WPD\d/i, "Weidmüller"],
];
function suggestBrand(r) {
  const name = r.name.toLocaleLowerCase("tr-TR");
  const hit = knownBrands.find((b) => name.startsWith(b.toLocaleLowerCase("tr-TR") + " "));
  if (hit) return hit;
  for (const [re, b] of CODE_RULES) if (re.test(r.model)) return b;
  return "";
}

const HIDE = new Set(["Marka", "Orijinal kod", "Seri"]);
const csvCell = (v) => {
  const s = v == null ? "" : String(v);
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const header = [
  "kaynak_slug", "marka", "marka_onerisi", "model", "kategori", "baslik", "stok_adet",
  "fiyat_tl_kdv_haric", "durum", "test_notu", "garanti_gun", "uretici_gorseli", "uretici_sayfasi", "ozellikler",
];
const lines = [header.join(";")];
let blankBrand = 0, suggested = 0, withImg = 0;

for (const r of rows) {
  const brand = r.brand.trim();
  const sug = brand ? "" : suggestBrand(r);
  if (!brand) { blankBrand++; if (sug) suggested++; }
  if (r.img) withImg++;
  const specs = r.specs.filter(([l, v]) => v && !HIDE.has(l)).map(([l, v]) => `${l}: ${v}`).join(" | ");
  lines.push([
    r.slug, brand, sug, r.model, r.category, r.name, r.qty ?? "",
    "",            // fiyat: AOM dolduracak (boşsa ilan yayına çıkmaz)
    "untested",    // durum: new_unused | refurbished | tested_working | untested | for_parts
    "", "0",
    r.img ? r.img.file : "", r.source, specs,
  ].map(csvCell).join(";"));
}

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "aom-ilanlar.csv"), "﻿" + lines.join("\r\n") + "\r\n", "utf8");

// Katalog seed
const cats = [...new Set(rows.map((r) => r.category))].sort((a, b) => a.localeCompare(b, "tr"));
const brands = [...new Set([...knownBrands, ...CODE_RULES.map(([, b]) => b)])].sort((a, b) => a.localeCompare(b, "tr"));
const q = (s) => `'${s.replace(/'/g, "''")}'`;
const seed = [
  "-- Otomasyon Borsası katalog seed (scripts/aom-aktarim.mjs ile üretildi)",
  "insert into categories (name, slug, sort) values",
  cats.map((c, i) => `  (${q(c)}, ${q(slugify(c))}, ${i})`).join(",\n") + "\non conflict (name) do nothing;",
  "",
  "insert into brands (name, slug) values",
  brands.map((b) => `  (${q(b)}, ${q(slugify(b))})`).join(",\n") + "\non conflict (name) do nothing;",
  "",
].join("\n");
writeFileSync(join(OUT, "katalog-seed.sql"), seed, "utf8");

const summary = [
  `Kaynak: ${SRC}`,
  `Kayıt: ${rows.length}`,
  `Toplam stok: ${rows.reduce((s, r) => s + (r.qty ?? 0), 0)} adet`,
  `Kategori: ${cats.length}, marka: ${brands.length}`,
  `Markası boş: ${blankBrand} (öneri üretilen: ${suggested}, kalan: ${blankBrand - suggested})`,
  `Üretici görseli olan: ${withImg} (gerçek fotoğraf yok)`,
  `Fiyatı olan: 0 → AOM'un "fiyat_tl_kdv_haric" sütununu doldurması gerekiyor`,
].join("\n");
writeFileSync(join(OUT, "ozet.txt"), summary + "\n", "utf8");
console.log(summary);
