import Link from "next/link";
import { GROUPS } from "@/lib/groups";
import HeroSlider from "@/components/HeroSlider";
import ListingCard, { CARD_COLUMNS, type CardRow } from "@/components/ListingCard";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

export const revalidate = 300;

const STEPS = [
  ["Onaylı satıcı", "Her satıcının vergi ve kimlik bilgileri yayından önce kontrol edilir."],
  ["Gerçek durum bilgisi", "Her ilanda durum sınıfı, test bilgisi ve gerçek fotoğraf bulunur."],
  ["Güvenli ödeme", "Kartla ödersiniz; para ürün teslim alınana kadar satıcıya geçmez."],
];

type Group = { slug: string; name: string; n: number };

function countBy(rows: { slug: string | null; name: string | null }[]): Group[] {
  const m = new Map<string, Group>();
  for (const r of rows) {
    if (!r.slug || !r.name) continue;
    const g = m.get(r.slug) ?? { slug: r.slug, name: r.name, n: 0 };
    g.n++;
    m.set(r.slug, g);
  }
  return [...m.values()].sort((a, b) => b.n - a.n);
}

async function loadHome() {
  if (!supabaseConfigured) return null;
  const supabase = await createClient();
  const { data: all } = await supabase.from("listings_public_v").select("brand,brand_slug,category,category_slug,stock_qty").limit(5000);
  const rows = all ?? [];
  const categories = countBy(rows.map((r) => ({ slug: r.category_slug, name: r.category })));
  const brands = countBy(rows.map((r) => ({ slug: r.brand_slug, name: r.brand })));

  // Fotoğraflı ilanlar önde: gerçek fotoğraf, sonra temsili görsel
  const featured = (brandSlug: string | null, n: number) => {
    let q = supabase.from("listings_public_v").select(CARD_COLUMNS).not("photo", "is", null);
    if (brandSlug) q = q.eq("brand_slug", brandSlug);
    return q.order("photo_is_stock", { ascending: true }).order("created_at", { ascending: false }).limit(n);
  };

  const { data: top } = await featured(null, 8);
  const brandRows = await Promise.all(
    brands.slice(0, 3).map(async (b) => {
      const { data } = await featured(b.slug, 4);
      return { brand: b, items: (data ?? []) as unknown as CardRow[] };
    }),
  );
  return {
    total: rows.length,
    units: rows.reduce((s, r) => s + (r.stock_qty ?? 0), 0),
    categories,
    brands,
    featured: (top ?? []) as unknown as CardRow[],
    brandRows: brandRows.filter((b) => b.items.length > 0),
  };
}

export default async function Home() {
  const home = await loadHome();

  return (
    <>
      <HeroSlider />
      <section className="hero">
        <h1>İkinci el endüstriyel otomasyon ürünleri</h1>
        <p>PLC, servo, inverter, sensör, pnömatik ve yedek parça. Model koduyla arayın, sepete ekleyin, kartla ödeyin.</p>
        <form action="/ara" className="hero-search">
          <input name="q" placeholder="Model kodu yazın" aria-label="Model kodu" />
          <button type="submit">Ara</button>
        </form>
      </section>

      {home && home.total > 0 && (
        <>
          <section className="stats" aria-label="Pazar yeri özeti">
            <div><b>{home.total.toLocaleString("tr-TR")}</b><span>ilan</span></div>
            <div><b>{home.units.toLocaleString("tr-TR")}</b><span>adet stok</span></div>
            <div><b>{home.brands.length}</b><span>marka</span></div>
            <div><b>{home.categories.length}</b><span>kategori</span></div>
          </section>

          <section className="home-block">
            <div className="block-head">
              <h2>Kategoriler</h2>
              <Link href="/ara">Tüm ilanlar →</Link>
            </div>
            {GROUPS.map((g) => {
              const cats = home.categories.filter((c) => g.categories.some(([slug]) => slug === c.slug));
              return cats.length > 0 && (
                <div key={g.slug} className="cat-group">
                  <h3><Link href={`/ara?grup=${g.slug}`}>{g.name}</Link> <span className="muted small">{cats.reduce((n, c) => n + c.n, 0)} ilan</span></h3>
                  <ul className="cat-tiles">
                    {cats.map((c) => (
                      <li key={c.slug}>
                        <Link href={`/ara?kategori=${c.slug}`}>
                          <span>{c.name}</span>
                          <span className="muted small">{c.n} ilan</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </section>

          {home.featured.length > 0 && (
            <section className="home-block">
              <div className="block-head">
                <h2>Öne çıkan ilanlar</h2>
                <Link href="/ara">Tümünü gör →</Link>
              </div>
              <ul className="grid">
                {home.featured.map((r) => <ListingCard key={r.id} r={r} />)}
              </ul>
            </section>
          )}

          {home.brandRows.map(({ brand, items }) => (
            <section key={brand.slug} className="home-block">
              <div className="block-head">
                <h2>{brand.name} ürünleri <span className="muted small">{brand.n} ilan</span></h2>
                <Link href={`/ara?marka=${brand.slug}`}>Tümünü gör →</Link>
              </div>
              <ul className="grid">
                {items.map((r) => <ListingCard key={r.id} r={r} />)}
              </ul>
            </section>
          ))}

          <section className="home-block">
            <div className="block-head"><h2>Markalar</h2></div>
            <ul className="brand-chips">
              {home.brands.slice(0, 30).map((b) => (
                <li key={b.slug}><Link href={`/ara?marka=${b.slug}`}>{b.name} <span className="muted small">{b.n}</span></Link></li>
              ))}
            </ul>
          </section>
        </>
      )}

      <section className="features">
        {STEPS.map(([t, d]) => (
          <div key={t}>
            <h2>{t}</h2>
            <p>{d}</p>
          </div>
        ))}
      </section>
      <section className="cta">
        <h2>Elinizde kullanılmayan otomasyon ürünü mü var?</h2>
        <p>İlan vermek ücretsiz; yalnız satış olunca komisyon alınır.</p>
        <Link href="/satici-ol" className="button btn-green">Satıcı başvurusu yap</Link>
      </section>
    </>
  );
}
