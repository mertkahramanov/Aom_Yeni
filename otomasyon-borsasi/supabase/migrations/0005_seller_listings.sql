-- 0005: Satıcı ilanları için kurallar
-- - Satıcı (admin olmayan) ilanı "active" yapmak isterse ve daha önce yayına çıkmış (active/sold_out) ilan sayısı
--   10'dan azsa, ilan "review" (admin onayında) durumuna alınır.
-- - Satıcı "review" ve "sold_out" durumlarını kendisi seçemez; yalnız draft / active(→review) / removed.
-- - Satıcının ilanı yayındayken içeriği değişirse ve hâlâ deneme dönemindeyse yeniden onaya düşer.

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
                           or old.title is distinct from new.title or old.model is distinct from new.model) then
      new.status := 'review';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists listings_seller_rules on listings;
create trigger listings_seller_rules before insert or update on listings
  for each row execute function enforce_seller_listing_rules();
