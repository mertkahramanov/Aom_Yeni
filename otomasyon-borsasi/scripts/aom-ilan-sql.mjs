// AOM'un 809 ikinci el ürününü Otomasyon Borsası veritabanına TASLAK ilan olarak yükleyen SQL'i üretir.
// Çıktı: aktarim/aom-ilanlar-yukle.sql  (Supabase SQL Editor'de çalıştırılır; tekrar çalıştırmak güvenlidir)
//
// - AOM, platform işletmecisi satıcı olarak eklenir (is_operator = true, durum: pending; vergi bilgileri sonra girilecek).
// - Fiyat kaynakta olmadığı için ilanlar "draft" olarak girer; fiyat girilip AOM onaylayınca "active" yapılır.
// - Marka boşsa, aom-aktarim.mjs ile aynı kurallarla tahmin edilen marka kullanılır; bulunamazsa markasız kalır.
// - Durum varsayılanı: "untested" (Test edilmedi). Depo konumu aktarılmaz.
//
// Çalıştırma (otomasyon-borsasi klasöründen): node scripts/aom-ilan-sql.mjs

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const SRC = join(here, "..", "..", "AOM_Web_v2_02-10-2026", "src", "data", "ikinci-el_07-10-2026.json");
const OUT = join(here, "..", "aktarim");
const rows = JSON.parse(readFileSync(SRC, "utf8"));

const knownBrands = [...new Set(rows.map((r) => r.brand.trim()).filter(Boolean))];
const CODE_RULES = [
  [/^(HG|HGH|HGW|EG|EGH|EGW|MGN|MGW)\d/i, "HIWIN"],
  [/^(3RG|3RT|3RV|6ES7|6SL3|6EP)/i, "Siemens"],
  [/^WPD\d/i, "Weidmüller"],
];
function brandOf(r) {
  if (r.brand.trim()) return r.brand.trim();
  const name = r.name.toLocaleLowerCase("tr-TR");
  const hit = knownBrands.find((b) => name.startsWith(b.toLocaleLowerCase("tr-TR") + " "));
  if (hit) return hit;
  for (const [re, b] of CODE_RULES) if (re.test(r.model)) return b;
  return null;
}

const q = (s) => (s == null ? "null" : `'${String(s).replace(/'/g, "''")}'`);
const HIDE = new Set(["Marka", "Orijinal kod", "Seri"]);

const values = rows.map((r) => {
  const specs = r.specs.filter(([l, v]) => v && !HIDE.has(l)).map(([label, value]) => ({ label, value }));
  return `  (${[q(r.slug), q(brandOf(r)), q(r.category), q(r.model), q(r.name), q(JSON.stringify(specs)), r.qty ?? 1].join(", ")})`;
});

const sql = `-- AOM ikinci el ürünleri → taslak ilanlar (scripts/aom-ilan-sql.mjs ile üretildi, ${rows.length} kayıt)
begin;

-- Platform işletmecisi satıcı kaydı için kullanıcı hesabı şartı kaldırılır (AOM'un hesabı sonra bağlanır)
alter table sellers alter column owner_id drop not null;

insert into sellers (owner_id, slug, kind, legal_name, display_name, tax_office, tax_number, address, city, phone, email, iban,
                     status, is_operator, etbis_declared)
values (null, 'aom', 'sirket', 'Angora Endüstriyel Makine (unvan girilecek)', 'AOM', 'GİRİLECEK', 'AOM-VKN-GIRILECEK',
        'GİRİLECEK', 'Ankara', 'GİRİLECEK', 'GİRİLECEK', 'GİRİLECEK', 'pending', true, false)
on conflict (slug) do nothing;

with src(slug, brand, category, model, title, specs, qty) as (values
${values.join(",\n")}
)
insert into listings (seller_id, slug, brand_id, category_id, model, title, specs, condition, stock_qty, status, source_ref)
select (select id from sellers where slug = 'aom'), s.slug, b.id, c.id, s.model, s.title, s.specs::jsonb,
       'untested', s.qty, 'draft', s.slug
from src s
join categories c on c.name = s.category
left join brands b on b.name = s.brand
on conflict (slug) do nothing;

commit;

select count(*) as aom_ilan, count(brand_id) as markali, count(*) filter (where status = 'draft') as taslak
from listings where seller_id = (select id from sellers where slug = 'aom');
`;

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "aom-ilanlar-yukle.sql"), sql, "utf8");
console.log(`${rows.length} kayıt, ${(sql.length / 1024).toFixed(0)} KB → aktarim/aom-ilanlar-yukle.sql`);
