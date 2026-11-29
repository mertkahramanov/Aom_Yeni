-- 0004: İlan fotoğrafları
-- Depolama: Supabase Storage "listing-photos" (herkese açık okuma). Dosya yolu: {listing_id}/{rastgele}.jpg
-- Yazma: ilanın satıcısı veya admin. Dosya en fazla 5 MB, yalnız jpeg/png/webp.
-- listing_photos.storage_path: depodaki yol VEYA tam adres (https://...) — AOM'un üretici görselleri için.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
                               allowed_mime_types = excluded.allowed_mime_types;

-- Yol içindeki ilan kimliği: storage.foldername(name)[1]
create or replace function can_edit_listing_photo(object_name text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare lid uuid;
begin
  begin
    lid := (storage.foldername(object_name))[1]::uuid;
  exception when others then
    return false;
  end;
  return is_admin() or owns_listing(lid);
end $$;

drop policy if exists listing_photos_read on storage.objects;
create policy listing_photos_read on storage.objects for select
  using (bucket_id = 'listing-photos');
drop policy if exists listing_photos_insert on storage.objects;
create policy listing_photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and can_edit_listing_photo(name));
drop policy if exists listing_photos_update on storage.objects;
create policy listing_photos_update on storage.objects for update to authenticated
  using (bucket_id = 'listing-photos' and can_edit_listing_photo(name));
drop policy if exists listing_photos_delete on storage.objects;
create policy listing_photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'listing-photos' and can_edit_listing_photo(name));

-- listing_photos tablosu: admin de yönetebilsin (AOM ilanlarının sahibi kullanıcı değil)
drop policy if exists photos_admin on listing_photos;
create policy photos_admin on listing_photos for all using (is_admin()) with check (is_admin());

-- İlan başına en fazla 12 fotoğraf
create or replace function limit_listing_photos() returns trigger
language plpgsql as $$
begin
  if (select count(*) from listing_photos where listing_id = new.listing_id) >= 12 then
    raise exception 'Bir ilana en fazla 12 fotoğraf eklenebilir';
  end if;
  return new;
end $$;
drop trigger if exists listing_photos_limit on listing_photos;
create trigger listing_photos_limit before insert on listing_photos for each row execute function limit_listing_photos();

-- Vitrin görünümüne "kapak görseli temsili mi" bilgisi (gerçek fotoğraf varsa o öne geçer)
create or replace view listings_public_v as
  select l.id, l.slug, l.title, l.model, l.condition, l.price_kurus, l.stock_qty, l.warranty_days,
         l.created_at, l.search, l.brand_id, l.category_id,
         b.name as brand, b.slug as brand_slug, c.name as category, c.slug as category_slug,
         s.display_name as seller, s.slug as seller_slug, coalesce(l.ships_from_city, s.city) as city,
         (select p.storage_path from listing_photos p where p.listing_id = l.id order by p.is_stock_image, p.sort limit 1) as photo,
         l.vat_rate, l.seller_id, l.description, l.specs, l.test_note,
         (select p.is_stock_image from listing_photos p where p.listing_id = l.id order by p.is_stock_image, p.sort limit 1) as photo_is_stock
  from listings l
  join sellers s on s.id = l.seller_id and s.status = 'approved'
  join categories c on c.id = l.category_id
  left join brands b on b.id = l.brand_id
  where l.status = 'active';
alter view listings_public_v set (security_invoker = false);
grant select on listings_public_v to anon, authenticated;
