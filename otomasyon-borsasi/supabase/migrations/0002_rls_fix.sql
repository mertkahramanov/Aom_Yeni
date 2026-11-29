-- 0002: RLS politikaları satıcı tablosuna doğrudan bakmasın.
-- Sorun: ziyaretçi (anon) sellers tablosunu okuyamadığı için, sellers'a başvuran politikalar
-- "permission denied for table sellers" hatası veriyordu (listings ve listings_public_v okunamıyordu).
-- Çözüm: sahiplik kontrolleri security definer fonksiyonlara taşındı; aynı sonuç, tabloyu açmadan.
-- Ayrıca sahipsiz (owner_id null) işletmeci satıcı kaydı için 0001'deki NOT NULL kaldırılmıştı (aom-ilanlar-yukle.sql).

create or replace function owns_seller(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from sellers where id = sid and owner_id = auth.uid());
$$;

create or replace function owns_approved_seller(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from sellers where id = sid and owner_id = auth.uid() and status = 'approved');
$$;

create or replace function can_see_listing(lid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from listings l where l.id = lid
                 and (l.status = 'active' or is_admin() or owns_seller(l.seller_id)));
$$;

create or replace function owns_listing(lid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from listings l where l.id = lid and owns_seller(l.seller_id));
$$;

create or replace function can_see_seller_order(soid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from seller_orders so join orders o on o.id = so.order_id
                 where so.id = soid and (is_admin() or owns_seller(so.seller_id) or o.buyer_id = auth.uid()));
$$;

create or replace function sells_in_order(oid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from seller_orders so where so.order_id = oid and owns_seller(so.seller_id));
$$;

drop policy if exists seller_docs_owner on seller_documents;
create policy seller_docs_owner on seller_documents for all
  using (is_admin() or owns_seller(seller_id)) with check (owns_seller(seller_id));

drop policy if exists listings_public on listings;
create policy listings_public on listings for select using (status = 'active' or is_admin() or owns_seller(seller_id));
drop policy if exists listings_owner_write on listings;
create policy listings_owner_write on listings for all
  using (owns_approved_seller(seller_id)) with check (owns_approved_seller(seller_id));

drop policy if exists photos_public on listing_photos;
create policy photos_public on listing_photos for select using (can_see_listing(listing_id));
drop policy if exists photos_owner_write on listing_photos;
create policy photos_owner_write on listing_photos for all using (owns_listing(listing_id)) with check (owns_listing(listing_id));

drop policy if exists orders_buyer on orders;
create policy orders_buyer on orders for select using (buyer_id = auth.uid() or is_admin() or sells_in_order(id));
drop policy if exists seller_orders_read on seller_orders;
create policy seller_orders_read on seller_orders for select using (can_see_seller_order(id));
drop policy if exists order_items_read on order_items;
create policy order_items_read on order_items for select using (can_see_seller_order(seller_order_id));
drop policy if exists order_events_read on order_events;
create policy order_events_read on order_events for select using (can_see_seller_order(seller_order_id));
drop policy if exists returns_read on return_requests;
create policy returns_read on return_requests for select using (can_see_seller_order(seller_order_id));

-- Vitrin görünümleri sahibinin yetkisiyle çalışsın (yalnız aktif ilan / onaylı satıcı süzülür)
alter view listings_public_v set (security_invoker = false);
alter view sellers_public_v set (security_invoker = false);
