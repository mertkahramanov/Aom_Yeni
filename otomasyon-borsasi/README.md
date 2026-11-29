# Otomasyon Borsası

İkinci el endüstriyel otomasyon ürünleri için çok satıcılı, online ödemeli pazar yeri. AOM'un mevcut sitesinden
(`../AOM_Web_v2_02-10-2026`) ayrı bir projedir; Vercel'de ayrı proje olarak, kök klasör `otomasyon-borsasi` seçilerek
yayınlanır. Plan: https://claude.ai/artifact/MY9Tfs7iioSzYkGzQUnSNp

## Durum (29-11-2026) — Faz 0/1 başlangıcı

- Next.js 15 iskeleti: ana sayfa, arama (`/ara`), satıcı başvuru formu (`/satici-ol`, gönderim henüz bağlı değil),
  yasal metinler için yer tutucu sayfalar.
- Veritabanı şeması: `supabase/migrations/0001_init.sql` (satıcı, ilan, sipariş, iade, ihlal bildirimi, RLS).
- AOM aktarım betiği: `node scripts/aom-aktarim.mjs` → `aktarim/aom-ilanlar.csv` (Excel), `aktarim/katalog-seed.sql`.
- Ödeme kuruluşu teklif talebi taslağı: `docs/odeme-teklif-talebi.md`.

## Supabase (29-11-2026)

- Proje: `otomasyon-borsasi` (organizasyon AOM, ücretsiz paket, Frankfurt / eu-central-1).
- Çalıştırılanlar (SQL Editor, sırayla): `0001_init.sql` + `aktarim/katalog-seed.sql` → `aktarim/aom-ilanlar-yukle.sql` → `0002_rls_fix.sql`.
- Sonuç: 18 kategori, 159 marka, AOM satıcı kaydı (vergi/IBAN bilgileri "GİRİLECEK", durum: pending),
  809 taslak ilan (769'u markalı). Fiyat yok → hiçbiri yayında değil.
- İlanları yeniden üretmek: `node scripts/aom-ilan-sql.mjs` (tekrar çalıştırmak güvenli, var olan ilanı atlar).

## Çalıştırma

```
npm install
cp .env.example .env.local   # Supabase anahtarlarını girin
npm run dev
```

Supabase projesi açıldıktan sonra SQL Editor'de sırayla `supabase/migrations/0001_init.sql` ve
`aktarim/katalog-seed.sql` çalıştırılır.

## Sıradaki işler (Faz 1)

1. Supabase projesi (Frankfurt) ve Vercel projesi açılması.
2. Giriş/kayıt (Supabase Auth), oturum middleware'i.
3. Satıcı başvurusunun kaydı + belge yükleme + admin onay ekranı.
4. İlan ekleme/düzenleme + fotoğraf yükleme; ilan detay sayfası (`/ilan/[slug]`).
5. AOM Excel'i doldurduktan sonra toplu içe aktarma.
