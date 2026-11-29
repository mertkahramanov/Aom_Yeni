-- 0003: Sipariş akışı (sepet → sipariş → ödeme → kargo → teslim → hakediş / iade)
-- Tüm durum geçişleri security definer fonksiyonlarla yapılır; istemci tablolara doğrudan yazamaz.
-- Fiyat, stok ve komisyon her zaman veritabanından hesaplanır (tarayıcıdan gelen fiyata güvenilmez).
--
-- Ödeme modu (settings.payment_mode):
--   'disabled' → sipariş oluşturulamaz (canlıda ödeme kuruluşu bağlanana kadar)
--   'test'     → sipariş oluşturulur, "Test ödemesi" ile ödenmiş sayılır (gerçek para yok)
--   'iyzico'   → (Faz 2b) gerçek ödeme; ödenmiş işareti yalnız sunucu tarafındaki ödeme bildirimiyle

insert into settings (key, value) values ('payment_mode', '"test"') on conflict (key) do nothing;

alter table order_items add column if not exists vat_rate smallint not null default 20;
alter table orders add column if not exists payment_mode text;
alter table orders add column if not exists preinfo_accepted_at timestamptz;
alter table orders add column if not exists contract_accepted_at timestamptz;

create sequence if not exists order_number_seq start 1001;

-- Vitrin görünümüne KDV oranı ve satıcı işletmeci bilgisi eklenir (sütunlar sona eklenir)
create or replace view listings_public_v as
  select l.id, l.slug, l.title, l.model, l.condition, l.price_kurus, l.stock_qty, l.warranty_days,
         l.created_at, l.search, l.brand_id, l.category_id,
         b.name as brand, b.slug as brand_slug, c.name as category, c.slug as category_slug,
         s.display_name as seller, s.slug as seller_slug, coalesce(l.ships_from_city, s.city) as city,
         (select p.storage_path from listing_photos p where p.listing_id = l.id order by p.sort limit 1) as photo,
         l.vat_rate, l.seller_id, l.description, l.specs, l.test_note
  from listings l
  join sellers s on s.id = l.seller_id and s.status = 'approved'
  join categories c on c.id = l.category_id
  left join brands b on b.id = l.brand_id
  where l.status = 'active';
grant select on listings_public_v to anon, authenticated;

create or replace function setting_int(k text, fallback bigint) returns bigint
language sql stable security definer set search_path = public as $$
  select coalesce((select (value #>> '{}')::bigint from settings where key = k), fallback);
$$;

create or replace function payment_mode() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select value #>> '{}' from settings where key = 'payment_mode'), 'disabled');
$$;
grant execute on function payment_mode() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Sipariş oluştur. items: [{"listing_id": "...", "qty": 2}, ...]
-- ---------------------------------------------------------------------------
create or replace function create_order(
  items jsonb,
  invoice_type text, invoice_name text, invoice_tax_office text, invoice_tax_number text,
  ship_name text, ship_phone text, ship_address text, ship_city text,
  preinfo_ok boolean, contract_ok boolean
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
    select l.id as listing_id, l.seller_id, l.title, l.model, l.condition, l.price_kurus, l.vat_rate,
           greatest(1, (x.value ->> 'qty')::int) as qty, l.stock_qty
    from jsonb_array_elements(items) x
    join listings l on l.id = (x.value ->> 'listing_id')::uuid;

  if (select count(*) from _cart) <> jsonb_array_length(items) then raise exception 'Sepette geçersiz ürün var'; end if;
  if exists (select 1 from _cart c join listings l on l.id = c.listing_id
             join sellers s on s.id = l.seller_id
             where l.status <> 'active' or s.status <> 'approved' or l.price_kurus is null) then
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
                             unit_price_kurus, vat_rate, qty)
    select so_id, c.listing_id, c.title, c.model, c.condition,
           round(c.price_kurus * (100 + c.vat_rate) / 100.0)::bigint, c.vat_rate, c.qty
    from _cart c where c.seller_id = seller_rec.seller_id;

    insert into order_events (seller_order_id, status, note, actor_id) values (so_id, 'awaiting_payment', 'Sipariş oluşturuldu', uid);
    total := total + subtotal;
  end loop;

  update orders set total_kurus = total where id = oid;
  return oid;
end $$;
grant execute on function create_order(jsonb, text, text, text, text, text, text, text, text, boolean, boolean) to authenticated;

-- Ödenmiş say: stok düşer, satıcı siparişleri "paid" olur.
create or replace function _apply_payment(oid uuid, payment_ref text) returns void
language plpgsql security definer set search_path = public as $$
declare so_rec record;
begin
  if exists (select 1 from orders where id = oid and paid_at is not null) then return; end if;
  -- Stok kontrolü ve düşümü
  if exists (select 1 from order_items i join seller_orders so on so.id = i.seller_order_id
             join listings l on l.id = i.listing_id
             where so.order_id = oid and l.stock_qty < i.qty) then
    raise exception 'Ödeme sırasında stok tükendi';
  end if;
  update listings l set stock_qty = l.stock_qty - t.qty,
         status = case when l.stock_qty - t.qty = 0 then 'sold_out'::listing_status else l.status end
    from (select i.listing_id, sum(i.qty) qty from order_items i join seller_orders so on so.id = i.seller_order_id
          where so.order_id = oid group by i.listing_id) t
   where l.id = t.listing_id;
  update orders set paid_at = now(), provider_payment_id = payment_ref where id = oid;
  for so_rec in select id from seller_orders where order_id = oid loop
    update seller_orders set status = 'paid' where id = so_rec.id;
    insert into order_events (seller_order_id, status, note) values (so_rec.id, 'paid', 'Ödeme alındı (' || payment_ref || ')');
  end loop;
end $$;
revoke all on function _apply_payment(uuid, text) from public, anon, authenticated;

-- Test modu: alıcı kendi siparişini "ödenmiş" yapar. Canlı ödeme modunda çalışmaz.
create or replace function pay_order_test(oid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if payment_mode() <> 'test' then raise exception 'Test ödemesi kapalı'; end if;
  if not exists (select 1 from orders where id = oid and buyer_id = auth.uid()) then raise exception 'Sipariş bulunamadı'; end if;
  perform _apply_payment(oid, 'TEST-' || to_char(now(), 'YYYYMMDDHH24MISS'));
end $$;
grant execute on function pay_order_test(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Satıcı / admin: hazırlanıyor, kargoya verildi
-- ---------------------------------------------------------------------------
create or replace function seller_order_update(soid uuid, new_status text, cargo text default null, tracking text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare so record;
begin
  select * into so from seller_orders where id = soid for update;
  if so is null then raise exception 'Sipariş bulunamadı'; end if;
  if not (is_admin() or owns_seller(so.seller_id)) then raise exception 'Yetki yok'; end if;

  if new_status = 'preparing' and so.status = 'paid' then
    update seller_orders set status = 'preparing' where id = soid;
  elsif new_status = 'shipped' and so.status in ('paid', 'preparing') then
    if coalesce(trim(cargo), '') = '' or coalesce(trim(tracking), '') = '' then raise exception 'Kargo firması ve takip no gerekli'; end if;
    update seller_orders set status = 'shipped', cargo_company = trim(cargo), tracking_no = trim(tracking), shipped_at = now() where id = soid;
  else
    raise exception 'Bu durum değişikliği yapılamaz';
  end if;
  insert into order_events (seller_order_id, status, note, actor_id)
  values (soid, new_status::order_status, case when new_status = 'shipped' then trim(cargo) || ' ' || trim(tracking) end, auth.uid());
end $$;
grant execute on function seller_order_update(uuid, text, text, text) to authenticated;

-- Alıcı: teslim aldım (hakediş süresi başlar)
create or replace function buyer_confirm_delivery(soid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare so record;
begin
  select so2.* into so from seller_orders so2 join orders o on o.id = so2.order_id
   where so2.id = soid and o.buyer_id = auth.uid() for update of so2;
  if so is null then raise exception 'Sipariş bulunamadı'; end if;
  if so.status <> 'shipped' then raise exception 'Sipariş kargoda değil'; end if;
  update seller_orders set status = 'delivered', delivered_at = now(),
         payout_due_at = now() + make_interval(days => setting_int('payout_delay_days', 7)::int)
   where id = soid;
  insert into order_events (seller_order_id, status, note, actor_id) values (soid, 'delivered', 'Alıcı teslim aldı', auth.uid());
end $$;
grant execute on function buyer_confirm_delivery(uuid) to authenticated;

-- Alıcı: iade / itiraz talebi (teslimden sonra 14 gün)
create or replace function buyer_request_return(soid uuid, reason text, description text) returns void
language plpgsql security definer set search_path = public as $$
declare so record;
begin
  select so2.* into so from seller_orders so2 join orders o on o.id = so2.order_id
   where so2.id = soid and o.buyer_id = auth.uid() for update of so2;
  if so is null then raise exception 'Sipariş bulunamadı'; end if;
  if so.status not in ('shipped', 'delivered') then raise exception 'Bu sipariş için iade talebi açılamaz'; end if;
  if so.delivered_at is not null and so.delivered_at < now() - interval '14 days' then raise exception 'İade süresi geçti'; end if;
  if so.payout_released_at is not null then raise exception 'Hakediş ödendi; destek ile iletişime geçin'; end if;
  insert into return_requests (seller_order_id, reason, description) values (soid, reason, coalesce(description, ''));
  update seller_orders set status = 'return_requested' where id = soid;
  insert into order_events (seller_order_id, status, note, actor_id) values (soid, 'return_requested', reason, auth.uid());
end $$;
grant execute on function buyer_request_return(uuid, text, text) to authenticated;

-- Admin: hakedişi serbest bırak / siparişi tamamla
create or replace function admin_complete_seller_order(soid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Yetki yok'; end if;
  update seller_orders set status = 'completed', payout_released_at = now()
   where id = soid and status = 'delivered';
  if not found then raise exception 'Yalnız teslim edilmiş sipariş tamamlanabilir'; end if;
  insert into order_events (seller_order_id, status, note, actor_id) values (soid, 'completed', 'Hakediş serbest bırakıldı', auth.uid());
end $$;
grant execute on function admin_complete_seller_order(uuid) to authenticated;

alter view listings_public_v set (security_invoker = false);

-- Satıcı onaylanınca kullanıcının rolü "seller" olur (admin rolü korunur)
create or replace function sync_seller_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.owner_id is not null and new.status = 'approved' then
    update profiles set role = 'seller' where id = new.owner_id and role = 'buyer';
  end if;
  return new;
end $$;
drop trigger if exists sellers_role_sync on sellers;
create trigger sellers_role_sync after insert or update of status on sellers
  for each row execute function sync_seller_role();
