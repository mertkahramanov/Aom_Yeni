import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getMySeller, LISTING_STATUS } from "@/lib/seller";
import { formatMoney, formatPrice, type PriceFields } from "@/lib/listing";
import { setListingStatus } from "./actions";

export const metadata: Metadata = { title: "İlanlarım" };

type Row = PriceFields & { id: string; slug: string; model: string; title: string; status: string; stock_qty: number; listing_photos: { is_stock_image: boolean }[] };

export default async function MyListings() {
  const seller = await getMySeller("/satici/ilanlar");
  if (!seller) return <section><h1>İlanlarım</h1><p>Satıcı hesabınız yok. <Link href="/satici-ol">Başvuru yapın</Link>.</p></section>;
  if (seller.status !== "approved") return <section><h1>İlanlarım</h1><p className="notice">Satıcı başvurunuz inceleniyor. Onaylanınca ilan ekleyebilirsiniz.</p></section>;

  const supabase = await createClient();
  const { data } = await supabase.from("listings")
    .select("id, slug, model, title, status, price_kurus, price_currency, price_fx_cents, stock_qty, listing_photos(is_stock_image)")
    .eq("seller_id", seller.id).order("created_at", { ascending: false });
  const rows = (data ?? []) as Row[];

  return (
    <section>
      <h1>{seller.display_name} — ilanlarım</h1>
      <p><Link href="/satici/ilanlar/yeni" className="button btn-green">+ Yeni ilan</Link></p>
      {rows.length === 0 ? <p>Henüz ilanınız yok.</p> : (
        <table className="table">
          <thead><tr><th>Ürün</th><th>Fiyat (KDV hariç)</th><th>Stok</th><th>Fotoğraf</th><th>Durum</th><th></th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const real = r.listing_photos.filter((p) => !p.is_stock_image).length;
              return (
                <tr key={r.id}>
                  <td><Link href={`/satici/ilanlar/${r.id}`}><b>{r.model}</b></Link><div className="muted small">{r.title}</div></td>
                  <td>{r.price_fx_cents != null ? formatMoney(r.price_fx_cents, r.price_currency) : formatPrice(r.price_kurus)}</td>
                  <td>{r.stock_qty}</td>
                  <td>{real}{real === 0 && <span className="muted small"> (ekleyin)</span>}</td>
                  <td>{LISTING_STATUS[r.status] ?? r.status}</td>
                  <td>
                    {r.status === "active" && <Link href={`/ilan/${r.slug}`} className="small">Gör</Link>}{" "}
                    {r.status !== "removed" && (
                      <form action={setListingStatus} className="inline">
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="status" value="removed" />
                        <button type="submit" className="link-button small">Kaldır</button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
