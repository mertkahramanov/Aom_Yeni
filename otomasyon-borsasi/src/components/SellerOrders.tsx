import { createClient } from "@/lib/supabase/server";
import { formatPrice, ORDER_STATUS } from "@/lib/listing";
import { completeSellerOrder, updateSellerOrder } from "@/app/hesap/actions";

type Row = {
  id: string; status: string; subtotal_kurus: number; commission_kurus: number; payout_kurus: number;
  cargo_company: string | null; tracking_no: string | null; payout_due_at: string | null; created_at: string; seller_id: string;
  orders: { number: string; ship_name: string; ship_phone: string; ship_address: string; ship_city: string; invoice_type: string; invoice_name: string; invoice_tax_office: string | null; invoice_tax_number: string | null } | null;
  order_items: { id: string; model_snapshot: string; qty: number; unit_price_kurus: number }[];
};

/** Satıcı (kendi siparişleri) ve admin (tümü) için ortak sipariş tablosu. RLS kimin neyi göreceğini belirler. */
export default async function SellerOrders({ sellerId, admin, back, status }: { sellerId?: string; admin?: boolean; back: string; status?: string }) {
  const supabase = await createClient();
  let q = supabase
    .from("seller_orders")
    .select("id, status, subtotal_kurus, commission_kurus, payout_kurus, cargo_company, tracking_no, payout_due_at, created_at, seller_id, orders(number, ship_name, ship_phone, ship_address, ship_city, invoice_type, invoice_name, invoice_tax_office, invoice_tax_number), order_items(id, model_snapshot, qty, unit_price_kurus)")
    .neq("status", "awaiting_payment")
    .order("created_at", { ascending: false })
    .limit(100);
  if (sellerId) q = q.eq("seller_id", sellerId);
  if (status) q = q.eq("status", status);
  const { data, error } = await q;
  const rows = (data ?? []) as unknown as Row[];

  if (error) return <p className="error">Siparişler okunamadı.</p>;
  if (rows.length === 0) return <p>Ödemesi alınmış sipariş yok.</p>;

  return (
    <table className="table">
      <thead><tr><th>Sipariş</th><th>Ürünler</th><th>Teslimat / fatura</th><th>Tutar</th><th>Durum</th><th>İşlem</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            <td><b>{r.orders?.number}</b><div className="muted small">{new Date(r.created_at).toLocaleDateString("tr-TR")}</div></td>
            <td>{r.order_items.map((i) => <div key={i.id}>{i.model_snapshot} × {i.qty}</div>)}</td>
            <td className="small">
              {r.orders?.ship_name} · {r.orders?.ship_phone}<br />{r.orders?.ship_address}, {r.orders?.ship_city}
              <div className="muted">Fatura: {r.orders?.invoice_type === "kurumsal" ? `${r.orders.invoice_name}, ${r.orders.invoice_tax_office} / ${r.orders.invoice_tax_number}` : r.orders?.invoice_name}</div>
            </td>
            <td className="small">{formatPrice(r.subtotal_kurus)}<div className="muted">Komisyon {formatPrice(r.commission_kurus)} · Hakediş {formatPrice(r.payout_kurus)}</div></td>
            <td>{ORDER_STATUS[r.status] ?? r.status}{r.tracking_no && <div className="muted small">{r.cargo_company} {r.tracking_no}</div>}{r.payout_due_at && <div className="muted small">Hakediş: {new Date(r.payout_due_at).toLocaleDateString("tr-TR")}</div>}</td>
            <td>
              {r.status === "paid" && (
                <form action={updateSellerOrder}>
                  <input type="hidden" name="seller_order_id" value={r.id} />
                  <input type="hidden" name="status" value="preparing" />
                  <input type="hidden" name="back" value={back} />
                  <button type="submit" className="small-btn">Hazırlanıyor</button>
                </form>
              )}
              {(r.status === "paid" || r.status === "preparing") && (
                <form action={updateSellerOrder} className="stack">
                  <input type="hidden" name="seller_order_id" value={r.id} />
                  <input type="hidden" name="status" value="shipped" />
                  <input type="hidden" name="back" value={back} />
                  <input name="cargo" placeholder="Kargo firması" required size={12} />
                  <input name="tracking" placeholder="Takip no" required size={12} />
                  <button type="submit" className="small-btn">Kargoya verildi</button>
                </form>
              )}
              {admin && r.status === "delivered" && (
                <form action={completeSellerOrder}>
                  <input type="hidden" name="seller_order_id" value={r.id} />
                  <button type="submit" className="small-btn">Hakedişi serbest bırak</button>
                </form>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
