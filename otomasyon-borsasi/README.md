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

## Faz 2 — sipariş akışı (29-11-2026)

- İlan detay sayfası (`/ilan/[slug]`): durum, teknik özellikler, KDV dahil fiyat, satıcı tanıtıcı bilgileri.
- Sepet (`/sepet`, çerezde yalnız ilan kimliği + adet) ve ödeme sayfası (`/odeme`): teslimat/fatura, ön bilgilendirme
  formu ve mesafeli satış sözleşmesi onayı (metinler TASLAK, `src/lib/contracts.ts`).
- Siparişlerim (`/hesap/siparisler`), satıcı paneli (`/satici/siparisler`), admin siparişleri (`/admin/siparisler`).
- `supabase/migrations/0003_orders.sql`: create_order, pay_order_test, seller_order_update, buyer_confirm_delivery,
  buyer_request_return, admin_complete_seller_order. Fiyat/stok/komisyon veritabanında hesaplanır.
- Ödeme modu `settings.payment_mode`: şu an `test` (gerçek ödeme yok, sitede turuncu uyarı). Canlı satıştan önce
  iyzico bağlanınca `iyzico` yapılacak; o zamana kadar gerçek satış istenmiyorsa `disabled` yapılmalı.

## Satıcı paneli (29-11-2026)

- `/satici/ilanlar`: satıcının ilanları; `/satici/ilanlar/yeni` ve `/satici/ilanlar/[id]`: ilan formu + fotoğraflar.
- `0005_seller_listings.sql`: satıcının ilk 10 ilanı yayına çıkmadan admin onayına (`review`) düşer; satıcı `review`/`sold_out`
  durumlarını kendisi seçemez. Admin onayı: Admin → İlanlar → durum "Yayında".
- Fotoğraf işlemleri ortak: `src/lib/photo-actions.ts`, `src/components/PhotoManager.tsx` (yetki RLS ile).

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
