-- Otomasyon Borsası — ilk şema (taslak, 29-11-2026)
-- Supabase Postgres. Para tutarları kuruş cinsinden tam sayı (bigint) tutulur: 10.000,00 TL = 1000000.
-- Ödeme kuruluşu (iyzico Pazaryeri varsayımı) alanları genel adlarla tutulur: provider_*.

create extension if not exists pg_trgm;
create extension if not exists unaccent;

-- ---------------------------------------------------------------------------
-- Kullanıcılar ve roller
-- ---------------------------------------------------------------------------
create type user_role as enum ('buyer', 'seller', 'admin');

create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null default '',
  phone       text,
  role        user_role not null default 'buyer',
  marketing_consent boolean not null default false,   -- KVKK / İYS: ayrı açık rıza
  created_at  timestamptz not null default now()
);

-- Kayıt olan her kullanıcı için otomatik profil
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------------------------------------------------------------------------
-- Satıcılar (başvuru + onay)
-- ---------------------------------------------------------------------------
create type seller_status as enum ('pending', 'approved', 'rejected', 'suspended');
create type seller_kind   as enum ('sahis', 'sirket');  -- ilk sürümde bireysel (vergisiz) satıcı yok

create table sellers (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null references profiles(id) on delete restrict,
  slug            text not null unique,
  kind            seller_kind not null,
  legal_name      text not null,            -- unvan / ad soyad
  display_name    text not null,
  tax_office      text not null,
  tax_number      text not null,            -- VKN (şirket) veya TCKN (şahıs)
  mersis_no       text,
  kep_address     text,
  address         text not null,
  city            text not null,
  phone           text not null,
  email           text not null,
  iban            text not null,
  etbis_declared  boolean not null default false,
  status          seller_status not null default 'pending',
  reject_reason   text,
  commission_bps  integer,                  -- null = genel oran; 800 = %8
  is_operator     boolean not null default false, -- AOM: platform işletmecisi (komisyon yok)
  provider_submerchant_key text,            -- ödeme kuruluşundaki alt üye işyeri anahtarı
  approved_at     timestamptz,
  created_at      timestamptz not null default now(),
  unique (tax_number)
);
create index on sellers (owner_id);

create table seller_documents (
  id          uuid primary key default gen_random_uuid(),
  seller_id   uuid not null references sellers(id) on delete cascade,
  kind        text not null,                -- vergi_levhasi, imza_sirkuleri, ticaret_sicil
  storage_path text not null,               -- özel bucket: seller-docs
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Katalog: marka, kategori
-- ---------------------------------------------------------------------------
create table brands (
  id    serial primary key,
  name  text not null unique,
  slug  text not null unique
);

create table categories (
  id    serial primary key,
  name  text not null unique,
  slug  text not null unique,
  sort  integer not null default 0
);

-- ---------------------------------------------------------------------------
-- İlanlar
-- ---------------------------------------------------------------------------
create type listing_status    as enum ('draft', 'review', 'active', 'sold_out', 'removed');
create type listing_condition as enum ('new_unused', 'refurbished', 'tested_working', 'untested', 'for_parts');

create table listings (
  id             uuid primary key default gen_random_uuid(),
  seller_id      uuid not null references sellers(id) on delete restrict,
  slug           text not null unique,
  brand_id       integer references brands(id),   -- null = markasız
  category_id    integer not null references categories(id),
  model          text not null,                   -- üretici kodu
  title          text not null,
  description    text not null default '',
  specs          jsonb not null default '[]',     -- [{label, value}]
  condition      listing_condition not null,
  test_note      text,                            -- ör. "Test edildi, 06-10-2026"
  warranty_days  integer not null default 0,      -- satıcının verdiği garanti
  price_kurus    bigint check (price_kurus > 0),  -- fiyatsız ilan yayına çıkamaz (aşağıdaki check)
  vat_rate       smallint not null default 20,
  stock_qty      integer not null default 1 check (stock_qty >= 0),
  ships_from_city text,
  internal_location text,                         -- depo/sandık no: yalnız satıcı ve admin görür
  status         listing_status not null default 'draft',
  source_ref     text,                            -- aktarımda eski site slug'ı (ör. 2el-kbs-lm40uu)
  search         tsvector,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint active_needs_price check (status <> 'active' or price_kurus is not null)
);
create index on listings (seller_id);
create index on listings (status, category_id);
create index listings_search_idx on listings using gin (search);
create index listings_model_trgm on listings using gin (model gin_trgm_ops);

create table listing_photos (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references listings(id) on delete cascade,
  storage_path text not null,                -- açık bucket: listing-photos
  is_stock_image boolean not null default false, -- üretici görseli: "Temsili görsel" etiketi
  sort        integer not null default 0
);
create index on listing_photos (listing_id, sort);

-- Arama metni: başlık + model + marka + kategori (Türkçe sözlük, aksansız)
create function listings_search_refresh() returns trigger
language plpgsql as $$
declare b text; c text;
begin
  select name into b from brands where id = new.brand_id;
  select name into c from categories where id = new.category_id;
  new.search :=
    setweight(to_tsvector('simple', unaccent(coalesce(new.model, ''))), 'A') ||
    setweight(to_tsvector('turkish', unaccent(coalesce(new.title, ''))), 'A') ||
    setweight(to_tsvector('simple', unaccent(coalesce(b, ''))), 'B') ||
    setweight(to_tsvector('turkish', unaccent(coalesce(c, ''))), 'C');
  new.updated_at := now();
  return new;
end $$;
create trigger listings_search_trg before insert or update on listings
  for each row execute function listings_search_refresh();

-- ---------------------------------------------------------------------------
-- Siparişler (tek ödeme, satıcı başına alt sipariş)
-- ---------------------------------------------------------------------------
create type order_status as enum (
  'awaiting_payment', 'paid', 'preparing', 'shipped', 'delivered',
  'completed', 'return_requested', 'returned', 'cancelled'
);

create table orders (                          -- alıcının tek ödemesi
  id             uuid primary key default gen_random_uuid(),
  number         text not null unique,          -- ör. OB-2026-000123
  buyer_id       uuid not null references profiles(id),
  invoice_type   text not null check (invoice_type in ('bireysel', 'kurumsal')),
  invoice_name   text not null,
  invoice_tax_office text,
  invoice_tax_number text,
  ship_name      text not null,
  ship_phone     text not null,
  ship_address   text not null,
  ship_city      text not null,
  total_kurus    bigint not null,
  provider_payment_id text,
  paid_at        timestamptz,
  created_at     timestamptz not null default now()
);

create table seller_orders (                   -- her satıcının kendi parçası
  id             uuid primary key default gen_random_uuid(),
  order_id       uuid not null references orders(id) on delete cascade,
  seller_id      uuid not null references sellers(id),
  status         order_status not null default 'awaiting_payment',
  subtotal_kurus bigint not null,
  commission_kurus bigint not null,
  payout_kurus   bigint not null,               -- satıcıya geçecek tutar
  cargo_company  text,
  tracking_no    text,
  shipped_at     timestamptz,
  delivered_at   timestamptz,
  payout_due_at  timestamptz,                   -- teslim + 7 gün
  payout_released_at timestamptz,
  preinfo_doc_path text,                        -- ön bilgilendirme formu (PDF)
  contract_doc_path text,                       -- mesafeli satış sözleşmesi (PDF)
  seller_invoice_path text,
  created_at     timestamptz not null default now()
);
create index on seller_orders (seller_id, status);
create index on seller_orders (order_id);

create table order_items (
  id             uuid primary key default gen_random_uuid(),
  seller_order_id uuid not null references seller_orders(id) on delete cascade,
  listing_id     uuid not null references listings(id),
  title_snapshot text not null,
  model_snapshot text not null,
  condition_snapshot listing_condition not null,
  unit_price_kurus bigint not null,
  qty            integer not null check (qty > 0),
  provider_item_tx_id text                     -- ödeme kuruluşundaki kırılım id (onay/iade için)
);

create table order_events (                     -- sipariş geçmişi
  id             bigserial primary key,
  seller_order_id uuid not null references seller_orders(id) on delete cascade,
  status         order_status not null,
  note           text,
  actor_id       uuid references profiles(id),
  created_at     timestamptz not null default now()
);

create table return_requests (
  id             uuid primary key default gen_random_uuid(),
  seller_order_id uuid not null references seller_orders(id) on delete cascade,
  reason         text not null check (reason in ('cayma', 'calismiyor', 'ilanla_uyusmuyor', 'hasarli', 'diger')),
  description    text not null,
  status         text not null default 'open' check (status in ('open', 'accepted', 'rejected', 'refunded')),
  created_at     timestamptz not null default now()
);

-- İhlal / şikayet bildirimi (aracı hizmet sağlayıcı yükümlülüğü)
create table reports (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid references listings(id) on delete set null,
  reporter_email text not null,
  kind        text not null check (kind in ('sahte_urun', 'marka_ihlali', 'guvensiz', 'yaniltici', 'diger')),
  description text not null,
  status      text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  created_at  timestamptz not null default now()
);

create table settings (                         -- komisyon vb. genel ayarlar
  key   text primary key,
  value jsonb not null
);
insert into settings (key, value) values
  ('commission_bps', '800'),                    -- %8
  ('launch_commission_bps', '500'),             -- açılış: %5
  ('min_commission_kurus', '5000'),             -- 50 TL
  ('payout_delay_days', '7');

-- ---------------------------------------------------------------------------
-- Satır düzeyi güvenlik (RLS)
-- ---------------------------------------------------------------------------
alter table profiles         enable row level security;
alter table sellers          enable row level security;
alter table seller_documents enable row level security;
alter table brands           enable row level security;
alter table categories       enable row level security;
alter table listings         enable row level security;
alter table listing_photos   enable row level security;
alter table orders           enable row level security;
alter table seller_orders    enable row level security;
alter table order_items      enable row level security;
alter table order_events     enable row level security;
alter table return_requests  enable row level security;
alter table reports          enable row level security;
alter table settings         enable row level security;

-- Profil: herkes kendini, admin herkesi
create policy profiles_self on profiles for select using (id = auth.uid() or is_admin());
create policy profiles_self_update on profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from profiles where id = auth.uid())); -- rolünü kendisi değiştiremez

-- Katalog herkese açık, yazma yalnız admin
create policy brands_read on brands for select using (true);
create policy brands_admin on brands for all using (is_admin()) with check (is_admin());
create policy categories_read on categories for select using (true);
create policy categories_admin on categories for all using (is_admin()) with check (is_admin());

-- Satıcı: tablonun tamamı (IBAN, vergi no dahil) yalnız sahibine ve admine.
create policy sellers_owner on sellers for select using (owner_id = auth.uid() or is_admin());
create policy sellers_apply on sellers for insert with check (owner_id = auth.uid() and status = 'pending' and not is_operator);
create policy sellers_admin on sellers for update using (is_admin()) with check (is_admin());

-- Vitrin: ilan sayfasında gösterilmesi gereken satıcı bilgileri (aracı hizmet sağlayıcı yükümlülüğü).
-- View sahibinin yetkisiyle çalışır; IBAN ve vergi no dışarı verilmez.
create view sellers_public_v as
  select id, slug, kind, legal_name, display_name, mersis_no, kep_address, address, city, phone, email, is_operator
  from sellers where status = 'approved';
grant select on sellers_public_v to anon, authenticated;

-- Arama ve liste sayfaları için tek okuma noktası (yalnız aktif ilanlar, onaylı satıcılar).
create view listings_public_v as
  select l.id, l.slug, l.title, l.model, l.condition, l.price_kurus, l.stock_qty, l.warranty_days,
         l.created_at, l.search, l.brand_id, l.category_id,
         b.name as brand, b.slug as brand_slug, c.name as category, c.slug as category_slug,
         s.display_name as seller, s.slug as seller_slug, coalesce(l.ships_from_city, s.city) as city,
         (select p.storage_path from listing_photos p where p.listing_id = l.id order by p.sort limit 1) as photo
  from listings l
  join sellers s on s.id = l.seller_id and s.status = 'approved'
  join categories c on c.id = l.category_id
  left join brands b on b.id = l.brand_id
  where l.status = 'active';
grant select on listings_public_v to anon, authenticated;

create policy seller_docs_owner on seller_documents for all
  using (is_admin() or exists (select 1 from sellers s where s.id = seller_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from sellers s where s.id = seller_id and s.owner_id = auth.uid()));

-- İlanlar: aktif ilan herkese; sahibi ve admin hepsini
create policy listings_public on listings for select using (
  status = 'active' or is_admin()
  or exists (select 1 from sellers s where s.id = seller_id and s.owner_id = auth.uid()));
create policy listings_owner_write on listings for all
  using (exists (select 1 from sellers s where s.id = seller_id and s.owner_id = auth.uid() and s.status = 'approved'))
  with check (exists (select 1 from sellers s where s.id = seller_id and s.owner_id = auth.uid() and s.status = 'approved'));
create policy listings_admin on listings for all using (is_admin()) with check (is_admin());

create policy photos_public on listing_photos for select using (
  exists (select 1 from listings l where l.id = listing_id and (l.status = 'active' or is_admin()
    or exists (select 1 from sellers s where s.id = l.seller_id and s.owner_id = auth.uid()))));
create policy photos_owner_write on listing_photos for all
  using (exists (select 1 from listings l join sellers s on s.id = l.seller_id where l.id = listing_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from listings l join sellers s on s.id = l.seller_id where l.id = listing_id and s.owner_id = auth.uid()));

-- Siparişler: alıcı kendi siparişini, satıcı yalnız kendi alt siparişini (ve o siparişin teslimat adresini) görür.
-- Sipariş oluşturma ve durum geçişleri sunucu tarafında service role ile yapılır (istemciden doğrudan yazma yok).
create policy orders_buyer on orders for select using (
  buyer_id = auth.uid() or is_admin()
  or exists (select 1 from seller_orders so join sellers s on s.id = so.seller_id
             where so.order_id = orders.id and s.owner_id = auth.uid()));
create policy seller_orders_read on seller_orders for select using (
  is_admin()
  or exists (select 1 from sellers s where s.id = seller_id and s.owner_id = auth.uid())
  or exists (select 1 from orders o where o.id = order_id and o.buyer_id = auth.uid()));
create policy order_items_read on order_items for select using (
  exists (select 1 from seller_orders so where so.id = seller_order_id));  -- seller_orders RLS'i süzer
create policy order_events_read on order_events for select using (
  exists (select 1 from seller_orders so where so.id = seller_order_id));
create policy returns_read on return_requests for select using (
  exists (select 1 from seller_orders so where so.id = seller_order_id));

create policy reports_insert on reports for insert with check (true);
create policy reports_admin on reports for select using (is_admin());
create policy settings_read on settings for select using (true);
create policy settings_admin on settings for update using (is_admin()) with check (is_admin());

-- ---------------------------------------------------------------------------
-- API erişim izinleri (projede "yeni tablolara otomatik API erişimi" kapalı).
-- Hangi satırın görüleceğine yukarıdaki RLS politikaları karar verir.
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on brands, categories, listings, listing_photos, settings to anon, authenticated;
grant select on listings_public_v, sellers_public_v to anon, authenticated;
grant insert on reports to anon, authenticated;
grant select, update on profiles to authenticated;
grant select, insert on sellers, seller_documents to authenticated;
grant update on sellers to authenticated;                 -- RLS: yalnız admin
grant insert, update, delete on listings, listing_photos to authenticated;
grant insert, update, delete on brands, categories to authenticated;  -- RLS: yalnız admin
grant select on orders, seller_orders, order_items, order_events, return_requests, reports to authenticated;
grant update on settings to authenticated;                -- RLS: yalnız admin
grant usage on all sequences in schema public to authenticated;
-- Otomasyon Borsası katalog seed (scripts/aom-aktarim.mjs ile üretildi)
insert into categories (name, slug, sort) values
  ('Butonlar, anahtarlar ve sinyal lambaları', 'butonlar-anahtarlar-ve-sinyal-lambalari', 0),
  ('Endüstriyel haberleşme', 'endustriyel-haberlesme', 1),
  ('Fanlar', 'fanlar', 2),
  ('Güç aktarma: kasnak ve dişli', 'guc-aktarma-kasnak-ve-disli', 3),
  ('Güç kaynakları ve trafolar', 'guc-kaynaklari-ve-trafolar', 4),
  ('Hız kontrol cihazları (inverter)', 'hiz-kontrol-cihazlari-inverter', 5),
  ('Konveyör ve mekanik parçalar', 'konveyor-ve-mekanik-parcalar', 6),
  ('Motorlar ve redüktörler', 'motorlar-ve-reduktorler', 7),
  ('Operatör panelleri, ekranlar ve kontrol cihazları', 'operator-panelleri-ekranlar-ve-kontrol-cihazlari', 8),
  ('PLC ve PLC modülleri', 'plc-ve-plc-modulleri', 9),
  ('Pnömatik ve vakum', 'pnomatik-ve-vakum', 10),
  ('Röleler ve röle soketleri', 'roleler-ve-role-soketleri', 11),
  ('Rulmanlar ve lineer hareket', 'rulmanlar-ve-lineer-hareket', 12),
  ('Sensörler ve enkoderler', 'sensorler-ve-enkoderler', 13),
  ('Servo motorlar ve sürücüler', 'servo-motorlar-ve-suruculer', 14),
  ('Sigortalar', 'sigortalar', 15),
  ('Şalt ürünleri', 'salt-urunleri', 16),
  ('Terminal bloklar ve klemensler', 'terminal-bloklar-ve-klemensler', 17)
on conflict (name) do nothing;

insert into brands (name, slug) values
  ('ABB', 'abb'),
  ('Airbest', 'airbest'),
  ('Airtac', 'airtac'),
  ('Anzhou', 'anzhou'),
  ('Apex Dynamics', 'apex-dynamics'),
  ('APT', 'apt'),
  ('Autonics', 'autonics'),
  ('Banner', 'banner'),
  ('Bemis', 'bemis'),
  ('Bianfu', 'bianfu'),
  ('Bismai', 'bismai'),
  ('BMD', 'bmd'),
  ('BOC', 'boc'),
  ('Bussmann', 'bussmann'),
  ('C&U', 'c-u'),
  ('Carlo Gavazzi', 'carlo-gavazzi'),
  ('CAT', 'cat'),
  ('CHINT', 'chint'),
  ('CHNDS', 'chnds'),
  ('CKD', 'ckd'),
  ('Commonwealth', 'commonwealth'),
  ('CPG', 'cpg'),
  ('Damla Led', 'damla-led'),
  ('Deeppower', 'deeppower'),
  ('Degson', 'degson'),
  ('Delixi', 'delixi'),
  ('Delta', 'delta'),
  ('Dinkle', 'dinkle'),
  ('Dolair', 'dolair'),
  ('Dopac', 'dopac'),
  ('Eatec', 'eatec'),
  ('Eaton', 'eaton'),
  ('ebm-papst', 'ebm-papst'),
  ('ELCO', 'elco'),
  ('EMAS', 'emas'),
  ('ER-NA', 'er-na'),
  ('ESPE', 'espe'),
  ('Estun', 'estun'),
  ('Expflex', 'expflex'),
  ('Festo', 'festo'),
  ('FSL', 'fsl'),
  ('GOLD', 'gold'),
  ('GOOT', 'goot'),
  ('Guidesun', 'guidesun'),
  ('Gwest', 'gwest'),
  ('HIWIN', 'hiwin'),
  ('HLPC', 'hlpc'),
  ('Howcore', 'howcore'),
  ('HRB', 'hrb'),
  ('Huaxiang', 'huaxiang'),
  ('HURO', 'huro'),
  ('Huyang', 'huyang'),
  ('HYC', 'hyc'),
  ('IDEC', 'idec'),
  ('ILME', 'ilme'),
  ('Inovance', 'inovance'),
  ('Italweber', 'italweber'),
  ('JESA', 'jesa'),
  ('Jiangyin Changjiang', 'jiangyin-changjiang'),
  ('Jie Le', 'jie-le'),
  ('JLD', 'jld'),
  ('JSCC', 'jscc'),
  ('Juche', 'juche'),
  ('Juijia', 'juijia'),
  ('JXPC', 'jxpc'),
  ('Kaifeng', 'kaifeng'),
  ('KAKU', 'kaku'),
  ('Kangyu', 'kangyu'),
  ('KBL', 'kbl'),
  ('KBS', 'kbs'),
  ('Kcenn', 'kcenn'),
  ('KEBA', 'keba'),
  ('KEFA', 'kefa'),
  ('Keyence', 'keyence'),
  ('Klemsan', 'klemsan'),
  ('KWC', 'kwc'),
  ('Kzscr', 'kzscr'),
  ('Leadshine', 'leadshine'),
  ('Leetro', 'leetro'),
  ('Lyno Power', 'lyno-power'),
  ('Marxlow', 'marxlow'),
  ('Mean Well', 'mean-well'),
  ('Mind Electric', 'mind-electric'),
  ('Ming Quan', 'ming-quan'),
  ('Mingchuan', 'mingchuan'),
  ('Misumi', 'misumi'),
  ('Mitsubishi Electric', 'mitsubishi-electric'),
  ('MLS', 'mls'),
  ('MRO', 'mro'),
  ('Multitech', 'multitech'),
  ('Mutual Motor', 'mutual-motor'),
  ('Nader', 'nader'),
  ('Navi', 'navi'),
  ('Ningbo', 'ningbo'),
  ('NSK', 'nsk'),
  ('Obend', 'obend'),
  ('Omron', 'omron'),
  ('Onka', 'onka'),
  ('Panasonic', 'panasonic'),
  ('People', 'people'),
  ('Phoenix Contact', 'phoenix-contact'),
  ('PIAB', 'piab'),
  ('Pneutech', 'pneutech'),
  ('Pro-face', 'pro-face'),
  ('Qeepo', 'qeepo'),
  ('Qitai', 'qitai'),
  ('Qronz', 'qronz'),
  ('Riko', 'riko'),
  ('RKC', 'rkc'),
  ('Rongweixin', 'rongweixin'),
  ('RSB', 'rsb'),
  ('S&F', 's-f'),
  ('S&Y', 's-y'),
  ('Schaffner', 'schaffner'),
  ('Schmalz', 'schmalz'),
  ('Schneider Electric', 'schneider-electric'),
  ('Scicala', 'scicala'),
  ('Senmun', 'senmun'),
  ('Sensorc', 'sensorc'),
  ('Servotronix', 'servotronix'),
  ('SEV', 'sev'),
  ('SHAC', 'shac'),
  ('Shihlin Electric', 'shihlin-electric'),
  ('SICK', 'sick'),
  ('Siemens', 'siemens'),
  ('Siron', 'siron'),
  ('SKF', 'skf'),
  ('SMC', 'smc'),
  ('Sunhenry', 'sunhenry'),
  ('Suninc', 'suninc'),
  ('SUTA', 'suta'),
  ('Suzhou Si''aoke', 'suzhou-si-aoke'),
  ('TAED', 'taed'),
  ('Taiju', 'taiju'),
  ('Tayee', 'tayee'),
  ('TEND', 'tend'),
  ('TESE', 'tese'),
  ('TLB', 'tlb'),
  ('TP-Link', 'tp-link'),
  ('UPUN', 'upun'),
  ('Wansin', 'wansin'),
  ('Weidmüller', 'weidmuller'),
  ('Weintek', 'weintek'),
  ('Werma', 'werma'),
  ('Wi-Che', 'wi-che'),
  ('Wieland', 'wieland'),
  ('Winroller', 'winroller'),
  ('Wonkedq', 'wonkedq'),
  ('Wuxi', 'wuxi'),
  ('Wuxi Zhenjie', 'wuxi-zhenjie'),
  ('Xinde', 'xinde'),
  ('YAKO', 'yako'),
  ('YHDE', 'yhde'),
  ('Yueqing', 'yueqing'),
  ('ZD', 'zd'),
  ('Zhejiang', 'zhejiang'),
  ('Zhendafan', 'zhendafan'),
  ('Zhongb', 'zhongb'),
  ('ZMR', 'zmr')
on conflict (name) do nothing;
