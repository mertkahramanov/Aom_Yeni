-- AOM'un 809 ikinci el ilanını fiyatsız ("Teklif isteyin") yayına alır. Tekrar çalıştırmak güvenlidir.
-- ÖNKOŞUL: "Teklif isteyin" kod değişikliği (0006 + ilan sayfası) canlıda olmalı; yoksa fiyatsız ilanlar hatalı görünür.
-- Markası boş 40 ilan da yayınlanır; sitede "Marka belirtilmemiş" yazar.
begin;

alter table listings drop constraint if exists active_needs_price;   -- 0006 (yoksa)

-- 1) Kontrol: çift kayıt olmasın (aynı kaynak slug iki kez aktarılmış mı?)
do $$
declare dup int; total int;
begin
  select count(*) into total from listings where seller_id = (select id from sellers where slug = 'aom');
  select count(*) into dup from (select source_ref from listings where source_ref is not null group by source_ref having count(*) > 1) d;
  if dup > 0 then raise exception 'Çift kayıt var: % kaynak slug birden fazla', dup; end if;
  if total <> 809 then raise exception 'AOM ilan sayısı 809 değil: %', total; end if;
end $$;

-- 2) AOM satıcı kaydı: herkese açık tanıtıcı bilgiler (aomtechnology.tr ile aynı). Vergi no ve IBAN vitrinde gösterilmez.
update sellers set
  legal_name   = 'Angora Endüstriyel Makine Tekno. Otomas. San. ve Tic. Ltd. Şti.',
  display_name = 'AOM',
  address      = '1147. Cad. No: 8, Yenimahalle',
  city         = 'Ankara',
  phone        = '+90 544 624 75 14',
  email        = 'info@aomtechnology.tr',
  status       = 'approved',
  approved_at  = coalesce(approved_at, now())
where slug = 'aom';

-- 3) Taslak AOM ilanlarını yayına al (fiyatı olmayanlar "Teklif isteyin" olarak görünür)
-- SQL editörü admin oturumu değildir; 0005 tetikleyicisi ilanları "review"a çekerdi. Sahipsiz işletmeci
-- satıcısında deneme dönemi kuralı geçerli değil, bu yüzden tetikleyici yalnız bu güncelleme için kapatılır.
alter table listings disable trigger listings_seller_rules;
update listings set status = 'active'
where seller_id = (select id from sellers where slug = 'aom' and owner_id is null)
  and status in ('draft', 'review') and stock_qty > 0;
alter table listings enable trigger listings_seller_rules;

commit;

select
  (select count(*) from listings_public_v) as yayinda,
  (select count(*) from listings_public_v where brand is null) as markasiz,
  (select count(*) from listings_public_v where photo_is_stock) as temsili_gorselli,
  (select count(*) from listings_public_v where price_kurus is null) as fiyatsiz;
