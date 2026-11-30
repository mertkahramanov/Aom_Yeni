import type { Metadata } from "next";
import Link from "next/link";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";
import { CONDITIONS } from "@/lib/listing";
import { GROUPS } from "@/lib/groups";
import ListingCard, { CARD_COLUMNS, type CardRow } from "@/components/ListingCard";

export const metadata: Metadata = { title: "Ara" };

type Search = { q?: string; marka?: string; kategori?: string; grup?: string; durum?: string; min?: string; max?: string; sayfa?: string };
const PAGE_SIZE = 24;

export default async function SearchPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const page = Math.max(1, Number(sp.sayfa) || 1);

  if (!supabaseConfigured) {
    return (
      <section>
        <h1>Arama</h1>
        <p className="notice">Veritabanı bağlantısı henüz yapılandırılmadı (.env.local). Supabase projesi açılınca sonuçlar burada listelenir.</p>
      </section>
    );
  }

  const supabase = await createClient();
  let query = supabase
    .from("listings_public_v")
    .select(CARD_COLUMNS, { count: "exact" });

  if (q) {
    // Model kodu birebir/kısmi eşleşme veya kelime araması (Türkçe sözlük)
    // PostgREST filtre sözdizimini bozacak karakterleri temizle, değeri tırnakla
    const safe = q.replace(/[%,()"\\:*]/g, " ").replace(/\s+/g, " ").trim();
    if (safe) query = query.or(`model.ilike."%${safe}%",search.wfts(turkish)."${safe}"`);
  }
  if (sp.marka) query = query.eq("brand_slug", sp.marka);
  if (sp.kategori) query = query.eq("category_slug", sp.kategori);
  const group = GROUPS.find((g) => g.slug === sp.grup);
  if (group) query = query.in("category_slug", group.categories.map(([slug]) => slug));
  if (sp.durum && sp.durum in CONDITIONS) query = query.eq("condition", sp.durum);
  if (sp.min) query = query.gte("price_kurus", Math.round(Number(sp.min) * 100));
  if (sp.max) query = query.lte("price_kurus", Math.round(Number(sp.max) * 100));

  const from = (page - 1) * PAGE_SIZE;
  const { data, count, error } = await query.order("created_at", { ascending: false }).order("id").range(from, from + PAGE_SIZE - 1);
  const rows = (data ?? []) as unknown as CardRow[];

  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const categoryName = GROUPS.flatMap((g) => g.categories).find(([slug]) => slug === sp.kategori)?.[1];
  const pageHref = (n: number) => {
    const params = new URLSearchParams();
    for (const k of ["q", "marka", "kategori", "grup", "durum", "min", "max"] as const) if (sp[k]) params.set(k, sp[k]);
    params.set("sayfa", String(n));
    return `/ara?${params}`;
  };

  return (
    <section>
      <h1>{q ? `“${q}” için sonuçlar` : categoryName ?? group?.name ?? "Tüm ilanlar"}</h1>
      <form className="filters" action="/ara">
        <input type="hidden" name="q" value={q} />
        {sp.marka && <input type="hidden" name="marka" value={sp.marka} />}
        {sp.kategori && <input type="hidden" name="kategori" value={sp.kategori} />}
        {sp.grup && <input type="hidden" name="grup" value={sp.grup} />}
        <select name="durum" defaultValue={sp.durum ?? ""} aria-label="Durum">
          <option value="">Tüm durumlar</option>
          {Object.entries(CONDITIONS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <input name="min" type="number" min="0" placeholder="En az TL (KDV hariç)" defaultValue={sp.min} />
        <input name="max" type="number" min="0" placeholder="En çok TL (KDV hariç)" defaultValue={sp.max} />
        <button type="submit">Filtrele</button>
      </form>

      {error && <p className="notice">Arama şu an yapılamadı. Lütfen biraz sonra tekrar deneyin.</p>}
      {!error && <p className="muted">{count ?? 0} ilan</p>}

      <ul className="grid">
        {rows.map((r) => <ListingCard key={r.id} r={r} />)}
      </ul>
      {pages > 1 && (
        <nav className="pager" aria-label="Sayfalar">
          {page > 1 && <Link href={pageHref(page - 1)}>← Önceki</Link>}
          <span className="muted">{page} / {pages}</span>
          {page < pages && <Link href={pageHref(page + 1)}>Sonraki →</Link>}
        </nav>
      )}
    </section>
  );
}
