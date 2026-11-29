import type { Metadata } from "next";
import Link from "next/link";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";
import { CONDITIONS, formatPrice, grossKurus, type Condition } from "@/lib/listing";
import { photoUrl } from "@/lib/photos";
/* eslint-disable @next/next/no-img-element */

export const metadata: Metadata = { title: "Ara" };

type Search = { q?: string; marka?: string; kategori?: string; durum?: string; min?: string; max?: string; sayfa?: string };
const PAGE_SIZE = 24;

type Row = {
  id: string; slug: string; title: string; model: string; condition: Condition; price_kurus: number | null; vat_rate: number;
  stock_qty: number; brand: string | null; category: string; seller: string; city: string | null; photo: string | null; photo_is_stock: boolean | null;
};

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
    .select("id,slug,title,model,condition,price_kurus,vat_rate,stock_qty,brand,category,seller,city,photo,photo_is_stock", { count: "exact" });

  if (q) {
    // Model kodu birebir/kısmi eşleşme veya kelime araması (Türkçe sözlük)
    // PostgREST filtre sözdizimini bozacak karakterleri temizle, değeri tırnakla
    const safe = q.replace(/[%,()"\\:*]/g, " ").replace(/\s+/g, " ").trim();
    if (safe) query = query.or(`model.ilike."%${safe}%",search.wfts(turkish)."${safe}"`);
  }
  if (sp.marka) query = query.eq("brand_slug", sp.marka);
  if (sp.kategori) query = query.eq("category_slug", sp.kategori);
  if (sp.durum && sp.durum in CONDITIONS) query = query.eq("condition", sp.durum);
  if (sp.min) query = query.gte("price_kurus", Math.round(Number(sp.min) * 100));
  if (sp.max) query = query.lte("price_kurus", Math.round(Number(sp.max) * 100));

  const from = (page - 1) * PAGE_SIZE;
  const { data, count, error } = await query.order("created_at", { ascending: false }).range(from, from + PAGE_SIZE - 1);
  const rows = (data ?? []) as Row[];

  return (
    <section>
      <h1>{q ? `“${q}” için sonuçlar` : "Tüm ilanlar"}</h1>
      <form className="filters" action="/ara">
        <input type="hidden" name="q" value={q} />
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
        {rows.map((r) => (
          <li key={r.id} className="card">
            <Link href={`/ilan/${r.slug}`}>
              <span className="card-photo">{r.photo ? <img src={photoUrl(r.photo)!} alt="" loading="lazy" /> : <span className="muted small">Fotoğraf yok</span>}{r.photo_is_stock && <span className="stock-label">Temsili</span>}</span>
              <span className="muted">{r.brand ?? "Marka belirtilmemiş"} · {r.category}</span>
              <strong>{r.model}</strong>
              <span>{r.title}</span>
              <span className="badge">{CONDITIONS[r.condition]}</span>
              <span className="price">{r.price_kurus != null ? <>{formatPrice(grossKurus(r.price_kurus, r.vat_rate))} <span className="muted small">KDV dahil</span></> : "Teklif isteyin"}</span>
              <span className="muted">{r.seller}{r.city ? ` · ${r.city}` : ""} · {r.stock_qty} adet</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
