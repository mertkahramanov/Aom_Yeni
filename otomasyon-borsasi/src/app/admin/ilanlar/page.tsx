import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CONDITIONS, CURRENCIES, HAS_PRICE, priceInput, type Condition, type PriceFields } from "@/lib/listing";
import { publishPricedDrafts, updateListing } from "../actions";

const PAGE = 50;
const STATUS: Record<string, string> = { draft: "Taslak", review: "İncelemede", active: "Yayında", sold_out: "Tükendi", removed: "Kaldırıldı" };

type Search = { q?: string; durum?: string; satici?: string; fiyat?: string; sayfa?: string; hata?: string; yayinlandi?: string };
type Row = PriceFields & {
  id: string; slug: string; model: string; title: string; condition: Condition; stock_qty: number;
  status: string; test_note: string | null; warranty_days: number; brands: { name: string } | null; categories: { name: string } | null; listing_photos: { is_stock_image: boolean }[];
};

export default async function AdminListings({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.sayfa) || 1);
  const supabase = await createClient();

  let q = supabase
    .from("listings")
    .select("id, slug, model, title, condition, price_kurus, price_currency, price_fx_cents, stock_qty, status, test_note, warranty_days, brands(name), categories(name), listing_photos(is_stock_image)", { count: "exact" });
  if (sp.q) {
    const safe = sp.q.replace(/[%,()"\\:*]/g, " ").trim();
    if (safe) q = q.or(`model.ilike."%${safe}%",title.ilike."%${safe}%"`);
  }
  if (sp.durum && sp.durum in STATUS) q = q.eq("status", sp.durum);
  if (sp.satici) q = q.eq("seller_id", sp.satici);
  if (sp.fiyat === "var") q = q.or(HAS_PRICE);
  if (sp.fiyat === "yok") q = q.is("price_kurus", null).is("price_fx_cents", null);

  const from = (page - 1) * PAGE;
  const { data, count } = await q.order("model").range(from, from + PAGE - 1);
  const rows = (data ?? []) as unknown as Row[];
  const total = count ?? 0;

  const params = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && !["hata", "yayinlandi"].includes(k)) as [string, string][]);
  const back = `/admin/ilanlar?${params.toString()}`;
  const pageLink = (p: number) => { const u = new URLSearchParams(params); u.set("sayfa", String(p)); return `/admin/ilanlar?${u}`; };

  return (
    <section>
      <h1>İlanlar</h1>
      {sp.hata && <p className="error">{sp.hata}</p>}
      {sp.yayinlandi && <p className="notice">Fiyatı girilmiş taslaklar yayına alındı. Vitrinde görünmeleri için satıcının onaylı olması gerekir.</p>}

      <form className="filters" action="/admin/ilanlar">
        <input name="q" placeholder="Model veya başlık" defaultValue={sp.q} />
        <select name="durum" defaultValue={sp.durum ?? ""}>
          <option value="">Tüm durumlar</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select name="fiyat" defaultValue={sp.fiyat ?? ""}>
          <option value="">Fiyat: hepsi</option>
          <option value="yok">Fiyatı yok</option>
          <option value="var">Fiyatı var</option>
        </select>
        {sp.satici && <input type="hidden" name="satici" value={sp.satici} />}
        <button type="submit">Filtrele</button>
      </form>

      <form action={publishPricedDrafts} className="filters">
        <input type="hidden" name="seller_id" value={sp.satici ?? ""} />
        <button type="submit">Fiyatı girilmiş taslakları yayına al</button>
      </form>

      <p className="muted">{total.toLocaleString("tr-TR")} ilan · sayfa {page}/{Math.max(1, Math.ceil(total / PAGE))}</p>

      <table className="table">
        <thead>
          <tr><th>Model / ürün</th><th>Fiyat (KDV hariç)</th><th>Durum sınıfı</th><th>Stok</th><th>Test notu</th><th>Garanti (gün)</th><th>Yayın</th><th></th></tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const fid = `f-${r.id}`;
            return (
              <tr key={r.id} id={`i-${r.id}`}>
                <td>
                  <b>{r.model}</b> · <Link href={`/admin/ilanlar/${r.id}/fotograflar`} className="small">Fotoğraflar ({r.listing_photos.filter((p) => !p.is_stock_image).length}{r.listing_photos.some((p) => p.is_stock_image) ? " + temsili" : ""})</Link>
                  <div className="muted">{r.brands?.name ?? "Markasız"} · {r.categories?.name}</div>
                  <div className="muted small">{r.title}</div>
                  <form id={fid} action={updateListing}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="back" value={back} />
                  </form>
                </td>
                <td><input form={fid} name="price" inputMode="decimal" size={9} defaultValue={priceInput(r)} />
                  <select form={fid} name="currency" defaultValue={r.price_currency} aria-label="Para birimi">
                    {Object.entries(CURRENCIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
                <td>
                  <select form={fid} name="condition" defaultValue={r.condition}>
                    {Object.entries(CONDITIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
                <td><input form={fid} name="stock" type="number" min={0} style={{ width: 70 }} defaultValue={r.stock_qty} /></td>
                <td><input form={fid} name="test_note" size={14} defaultValue={r.test_note ?? ""} /></td>
                <td><input form={fid} name="warranty_days" type="number" min={0} style={{ width: 60 }} defaultValue={r.warranty_days} /></td>
                <td>
                  <select form={fid} name="status" defaultValue={r.status}>
                    {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
                <td><button form={fid} type="submit">Kaydet</button></td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <p className="filters">
        {page > 1 && <Link href={pageLink(page - 1)}>← Önceki</Link>}
        {from + PAGE < total && <Link href={pageLink(page + 1)}>Sonraki →</Link>}
      </p>
    </section>
  );
}
