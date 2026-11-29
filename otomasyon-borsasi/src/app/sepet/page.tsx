import type { Metadata } from "next";
import Link from "next/link";
import { loadCart } from "@/lib/cart-view";
import { CONDITIONS, formatPrice } from "@/lib/listing";
import { removeCartLine, updateCartLine } from "./actions";

export const metadata: Metadata = { title: "Sepet" };

export default async function CartPage({ searchParams }: { searchParams: Promise<{ hata?: string }> }) {
  const { hata } = await searchParams;
  const { groups, total, missing } = await loadCart();

  return (
    <section>
      <h1>Sepet</h1>
      {hata && <p className="error">{hata}</p>}
      {missing > 0 && <p className="notice">Sepetinizdeki {missing} ürün artık satışta değil veya stoğu bitti; listeden çıkarıldı.</p>}
      {groups.length === 0 ? (
        <p>Sepetiniz boş. <Link href="/ara">İlanlara göz atın</Link>.</p>
      ) : (
        <>
          {groups.map((g) => (
            <div key={g.seller_id} className="cart-group">
              <h2>Satıcı: {g.seller}</h2>
              <table className="table">
                <thead><tr><th>Ürün</th><th>Birim (KDV dahil)</th><th>Adet</th><th>Tutar</th><th></th></tr></thead>
                <tbody>
                  {g.items.map((it) => (
                    <tr key={it.id}>
                      <td><Link href={`/ilan/${it.slug}`}><b>{it.model}</b></Link><div className="muted small">{it.brand ?? "Marka belirtilmemiş"} · {CONDITIONS[it.condition]}</div></td>
                      <td>{formatPrice(it.unitGross)}</td>
                      <td>
                        <form action={updateCartLine} className="inline">
                          <input type="hidden" name="id" value={it.id} />
                          <input name="qty" type="number" min={0} max={it.stock_qty} defaultValue={it.qty} style={{ width: 64 }} />
                          <button type="submit" className="small-btn">Güncelle</button>
                        </form>
                      </td>
                      <td>{formatPrice(it.lineGross)}</td>
                      <td>
                        <form action={removeCartLine}>
                          <input type="hidden" name="id" value={it.id} />
                          <button type="submit" className="link-button">Kaldır</button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="muted">Bu satıcının ara toplamı: {formatPrice(g.subtotal)} · Kargo satıcı tarafından gönderilir.</p>
            </div>
          ))}
          <div className="cart-total">
            <p>Genel toplam (KDV dahil): <b className="price big">{formatPrice(total)}</b></p>
            <p className="muted small">Kargo ücreti ürün fiyatına dahildir; ek ücret alınmaz.</p>
            <Link href="/odeme" className="button btn-green">Siparişi tamamla</Link>
          </div>
        </>
      )}
    </section>
  );
}
