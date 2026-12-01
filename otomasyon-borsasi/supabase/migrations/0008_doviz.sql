-- 0008: USD/EUR fiyat, günlük TCMB döviz satış kuru ve siparişte TL tutarın sabitlenmesi
-- ÖNCE bu dosya çalıştırılır, SONRA kod yayına alınır (eski kod bu şemayla da çalışır).
-- Kur, veritabanının kendi zamanlayıcısıyla (pg_cron) saatte bir TCMB'den okunur; gizli anahtar gerekmez.
-- 3 gün boyunca okunamayan kur bayat sayılır: TL karşılığı gösterilmez, ürün sepete eklenemez.
create extension if not exists http with schema extensions;
create extension if not exists pg_cron;

begin;

alter table listings add column if not exists price_currency text not null default 'TRY';
alter table listings add column if not exists price_fx_cents bigint;   -- döviz fiyatı, KDV hariç, sent
alter table listings drop constraint if exists listings_price_currency_check;
alter table listings add constraint listings_price_currency_check check (
  (price_currency = 'TRY' and price_fx_cents is null)
  or (price_currency in ('USD', 'EUR') and price_kurus is null and price_fx_cents is not null and price_fx_cents > 0));

alter table order_items add column if not exists price_currency text not null default 'TRY';
alter table order_items add column if not exists price_fx_cents bigint;
alter table order_items add column if not exists fx_rate numeric;
alter table order_items add column if not exists fx_date date;

create table if not exists exchange_rates (
  currency      text primary key check (currency in ('USD', 'EUR')),
  rate          numeric not null check (rate > 0),   -- TCMB döviz satış: 1 birim = ? TL
  bulletin_date date not null,
  fetched_at    timestamptz not null default now()
);
alter table exchange_rates enable row level security;
drop policy if exists exchange_rates_read on exchange_rates;
create policy exchange_rates_read on exchange_rates for select using (true);
revoke all on exchange_rates from anon, authenticated;
grant select on exchange_rates to anon, authenticated;

-- TCMB today.xml metnini işler. Eksik/geçersiz kur, eski bülten veya %20'den büyük sıçrama reddedilir.
create or replace function apply_tcmb_rates(doc text) returns void
language plpgsql security definer set search_path = public as $$
declare
  d date;
  cur text;
  block text;
  v numeric;
  u numeric;
  prev exchange_rates%rowtype;
begin
  d := to_date(substring(doc from 'Tarih="([0-9]{2}\.[0-9]{2}\.[0-9]{4})"'), 'DD.MM.YYYY');
  if d is null or d > current_date + 1 then raise exception 'TCMB bülten tarihi okunamadı'; end if;
  foreach cur in array array['USD', 'EUR'] loop
    block := split_part(split_part(doc, 'CurrencyCode="' || cur || '"', 2), '</Currency>', 1);
    u := substring(block from '<Unit>([0-9]+)</Unit>')::numeric;
    v := substring(block from '<ForexSelling>([0-9]+\.?[0-9]*)</ForexSelling>')::numeric / nullif(u, 0);
    if v is null or v <= 0 then raise exception 'TCMB % kuru okunamadı', cur; end if;
    select * into prev from exchange_rates where currency = cur;
    if found then
      if d < prev.bulletin_date then raise exception 'TCMB bülteni kayıtlıdan eski'; end if;
      if abs(v - prev.rate) > prev.rate * 0.20 then raise exception 'TCMB % kuru %%20''den fazla değişti (% -> %)', cur, prev.rate, v; end if;
    end if;
    insert into exchange_rates (currency, rate, bulletin_date, fetched_at) values (cur, v, d, now())
    on conflict (currency) do update set rate = excluded.rate, bulletin_date = excluded.bulletin_date, fetched_at = excluded.fetched_at;
  end loop;
end $$;

create or replace function refresh_exchange_rates() returns void
language plpgsql security definer set search_path = public, extensions as $$
declare code int; body text;
begin
  -- http eklentisinin varsayılan bağlantı süresi 1 sn; TCMB'ye yetmiyor
  perform extensions.http_set_curlopt('CURLOPT_CONNECTTIMEOUT_MS', '10000');
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '15000');
  select r.status, r.content into code, body from extensions.http_get('https://www.tcmb.gov.tr/kurlar/today.xml') r;
  if code is distinct from 200 then raise exception 'TCMB yanıtı: %', code; end if;
  perform apply_tcmb_rates(body);
end $$;
revoke all on function apply_tcmb_rates(text) from public, anon, authenticated;
revoke all on function refresh_exchange_rates() from public, anon, authenticated;

-- İlanın geçerli TL fiyatı (KDV hariç kuruş). Döviz ilanda kur yoksa/bayatsa null.
create or replace function effective_price_kurus(cur text, kurus bigint, fx_cents bigint) returns bigint
language sql stable security definer set search_path = public as $$
  select case when cur = 'TRY' then kurus
              else (select round(fx_cents * r.rate)::bigint from exchange_rates r
                     where r.currency = cur and r.fetched_at > now() - interval '3 days') end;
$$;

create or replace view listings_public_v as
  select l.id, l.slug, l.title, l.model, l.condition,
         case when l.price_currency = 'TRY' then l.price_kurus
              else round(l.price_fx_cents * r.rate)::bigint end as price_kurus,   -- geçerli TL karşılığı (KDV hariç)
         l.stock_qty, l.warranty_days,
         l.created_at, l.search, l.brand_id, l.category_id,
         b.name as brand, b.slug as brand_slug, c.name as category, c.slug as category_slug,
         s.display_name as seller, s.slug as seller_slug, coalesce(l.ships_from_city, s.city) as city,
         (select p.storage_path from listing_photos p where p.listing_id = l.id order by p.is_stock_image, p.sort limit 1) as photo,
         l.vat_rate, l.seller_id, l.description, l.specs, l.test_note,
         (select p.is_stock_image from listing_photos p where p.listing_id = l.id order by p.is_stock_image, p.sort limit 1) as photo_is_stock,
         l.price_currency, l.price_fx_cents, r.rate as fx_rate, r.bulletin_date as fx_date
  from listings l
  join sellers s on s.id = l.seller_id and s.status = 'approved'
  join categories c on c.id = l.category_id
  left join brands b on b.id = l.brand_id
  left join exchange_rates r on r.currency = l.price_currency and r.fetched_at > now() - interval '3 days'
  where l.status = 'active';
alter view listings_public_v set (security_invoker = false);
grant select on listings_public_v to anon, authenticated;

create or replace function enforce_seller_listing_rules() returns trigger
language plpgsql security definer set search_path = public as $$
declare published int;
begin
  if is_admin() then return new; end if;

  if new.status in ('review', 'sold_out') and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    new.status := 'draft';
  end if;

  if new.status = 'active' then
    select count(*) into published from listings
     where seller_id = new.seller_id and status in ('active', 'sold_out') and id <> new.id;
    if published < 10 and (tg_op = 'INSERT' or old.status <> 'active'
                           or old.price_kurus is distinct from new.price_kurus
                           or old.price_currency is distinct from new.price_currency
                           or old.price_fx_cents is distinct from new.price_fx_cents
                           or old.title is distinct from new.title or old.model is distinct from new.model) then
      new.status := 'review';
    end if;
  end if;
  return new;
end $$;


-- Eski imza kaldırılır; yoksa API iki create_order arasında seçim yapamaz.
drop function if exists create_order(jsonb, text, text, text, text, text, text, text, text, boolean, boolean);
create or replace function create_order(
  items jsonb,
  invoice_type text, invoice_name text, invoice_tax_office text, invoice_tax_number text,
  ship_name text, ship_phone text, ship_address text, ship_city text,
  preinfo_ok boolean, contract_ok boolean,
  expected_total_kurus bigint default null   -- alıcının onayladığı toplam; kur değiştiyse sipariş oluşmaz
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  mode text := payment_mode();
  oid uuid;
  so_id uuid;
  it record;
  seller_rec record;
  subtotal bigint;
  commission bigint;
  rate bigint;
  total bigint := 0;
begin
  if uid is null then raise exception 'Giriş gerekli'; end if;
  if mode = 'disabled' then raise exception 'Online ödeme henüz açık değil'; end if;
  -- Test modunda ödeme alınmadan stok düşer: yalnız admin deneyebilir
  if mode = 'test' and not is_admin() then raise exception 'Online ödeme henüz açık değil; satıcıdan teklif isteyin'; end if;
  if not coalesce(preinfo_ok, false) or not coalesce(contract_ok, false) then
    raise exception 'Ön bilgilendirme formu ve mesafeli satış sözleşmesi onaylanmalı';
  end if;
  if invoice_type not in ('bireysel', 'kurumsal') then raise exception 'Fatura türü geçersiz'; end if;
  if invoice_type = 'kurumsal' and (coalesce(invoice_tax_number, '') = '' or coalesce(invoice_tax_office, '') = '') then
    raise exception 'Kurumsal fatura için vergi dairesi ve numarası gerekli';
  end if;
  if coalesce(trim(ship_name), '') = '' or coalesce(trim(ship_address), '') = '' or coalesce(trim(ship_city), '') = ''
     or coalesce(trim(ship_phone), '') = '' then
    raise exception 'Teslimat bilgileri eksik';
  end if;
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 then raise exception 'Sepet boş'; end if;

  -- Sepetteki her ilanı kilitleyerek kontrol et (aynı anda iki kişi son ürünü alamaz)
  perform 1 from listings
   where id in (select (x.value ->> 'listing_id')::uuid from jsonb_array_elements(items) x)
   for update;

  drop table if exists _cart;
  create temp table _cart on commit drop as
    select l.id as listing_id, l.seller_id, l.title, l.model, l.condition,
           effective_price_kurus(l.price_currency, l.price_kurus, l.price_fx_cents) as price_kurus, l.vat_rate,
           l.price_currency, l.price_fx_cents, r.rate as fx_rate, r.bulletin_date as fx_date,
           greatest(1, (x.value ->> 'qty')::int) as qty, l.stock_qty
    from jsonb_array_elements(items) x
    join listings l on l.id = (x.value ->> 'listing_id')::uuid
    left join exchange_rates r on r.currency = l.price_currency;

  if (select count(*) from _cart) <> jsonb_array_length(items) then raise exception 'Sepette geçersiz ürün var'; end if;
  if exists (select 1 from _cart c join listings l on l.id = c.listing_id
             join sellers s on s.id = l.seller_id
             where l.status <> 'active' or s.status <> 'approved' or c.price_kurus is null) then
    raise exception 'Sepetteki bir ürün artık satışta değil';
  end if;
  if exists (select 1 from _cart where qty > stock_qty) then raise exception 'Bir ürünün stoğu yetersiz'; end if;

  insert into orders (number, buyer_id, invoice_type, invoice_name, invoice_tax_office, invoice_tax_number,
                      ship_name, ship_phone, ship_address, ship_city, total_kurus, payment_mode,
                      preinfo_accepted_at, contract_accepted_at)
  values ('OB-' || to_char(now(), 'YYYY') || '-' || nextval('order_number_seq'), uid, invoice_type, trim(invoice_name),
          nullif(trim(invoice_tax_office), ''), nullif(trim(invoice_tax_number), ''),
          trim(ship_name), trim(ship_phone), trim(ship_address), trim(ship_city), 0, mode, now(), now())
  returning id into oid;

  for seller_rec in select distinct c.seller_id, s.is_operator, s.commission_bps
                    from _cart c join sellers s on s.id = c.seller_id loop
    select coalesce(sum(round(c.price_kurus * (100 + c.vat_rate) / 100.0) * c.qty), 0)::bigint into subtotal
      from _cart c where c.seller_id = seller_rec.seller_id;
    rate := case when seller_rec.is_operator then 0 else coalesce(seller_rec.commission_bps, setting_int('commission_bps', 800)) end;
    commission := case when rate = 0 then 0
                       else greatest(round(subtotal * rate / 10000.0)::bigint, setting_int('min_commission_kurus', 5000)) end;
    commission := least(commission, subtotal);

    insert into seller_orders (order_id, seller_id, status, subtotal_kurus, commission_kurus, payout_kurus)
    values (oid, seller_rec.seller_id, 'awaiting_payment', subtotal, commission, subtotal - commission)
    returning id into so_id;

    insert into order_items (seller_order_id, listing_id, title_snapshot, model_snapshot, condition_snapshot,
                             unit_price_kurus, vat_rate, qty, price_currency, price_fx_cents, fx_rate, fx_date)
    select so_id, c.listing_id, c.title, c.model, c.condition,
           round(c.price_kurus * (100 + c.vat_rate) / 100.0)::bigint, c.vat_rate, c.qty,
           c.price_currency, c.price_fx_cents, c.fx_rate, c.fx_date
    from _cart c where c.seller_id = seller_rec.seller_id;

    insert into order_events (seller_order_id, status, note, actor_id) values (so_id, 'awaiting_payment', 'Sipariş oluşturuldu', uid);
    total := total + subtotal;
  end loop;

  if expected_total_kurus is not null and expected_total_kurus <> total then
    raise exception 'Fiyat veya kur değişti. Sayfayı yenileyip yeni toplamı onaylayın';
  end if;

  update orders set total_kurus = total where id = oid;
  return oid;
end $$;
grant execute on function create_order(jsonb, text, text, text, text, text, text, text, text, boolean, boolean, bigint) to authenticated;

-- Saatte bir (aynı adla yeniden çalıştırmak işi günceller)
select cron.schedule('tcmb-kur', '40 * * * *', 'select public.refresh_exchange_rates()');

commit;

-- İlk kur. Hata verirse şema kalır; saatlik iş yeniden dener.
select refresh_exchange_rates();
select currency, rate, bulletin_date, fetched_at from exchange_rates;
