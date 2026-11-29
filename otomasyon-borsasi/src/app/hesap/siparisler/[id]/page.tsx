import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CONDITIONS, formatPrice, ORDER_STATUS, RETURN_REASONS, type Condition } from "@/lib/listing";
import { confirmDelivery, payTest, requestReturn } from "../../actions";

export const metadata: Metadata = { title: "Sipariş" };

type SO = {
  id: string; status: string; subtotal_kurus: number; cargo_company: string | null; tracking_no: string | null;
  shipped_at: string | null; delivered_at: string | null; seller_id: string;
  order_items: { id: string; model_snapshot: string; title_snapshot: string; condition_snapshot: Condition; unit_price_kurus: number; qty: number }[];
  order_events: { id: number; status: string; note: string | null; created_at: string }[];
};

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ hata?: string }> }) {
  const { id } = await params;
  const { hata } = await searchParams;
  await requireViewer(`/hesap/siparisler/${id}`);
  const supabase = await createClient();
  const { data: o } = await supabase
    .from("orders")
    .select("*, seller_orders(id, status, subtotal_kurus, cargo_company, tracking_no, shipped_at, delivered_at, seller_id, order_items(*), order_events(*))")
    .eq("id", id)
    .maybeSingle();
  if (!o) notFound();
  const { data: mode } = await supabase.rpc("payment_mode");
  const sos = (o.seller_orders ?? []) as SO[];
  const { data: sellers } = await supabase.from("sellers_public_v").select("id, display_name, phone, email").in("id", sos.map((s) => s.seller_id));
  const sellerName = new Map((sellers ?? []).map((s) => [s.id as string, s]));

  return (
    <section>
      <p><Link href="/hesap/siparisler">← Siparişlerim</Link></p>
      <h1>Sipariş {o.number}</h1>
      {hata && <p className="error">{hata}</p>}
      <p>Toplam: <b>{formatPrice(o.total_kurus)}</b> · {new Date(o.created_at).toLocaleString("tr-TR")}</p>
      <p className="muted small">Teslimat: {o.ship_name}, {o.ship_address}, {o.ship_city} · Fatura: {o.invoice_type === "kurumsal" ? `${o.invoice_name} (VKN ${o.invoice_tax_number})` : o.invoice_name}</p>

      {!o.paid_at && (
        mode === "test" ? (
          <form action={payTest} className="notice">
            <input type="hidden" name="order_id" value={o.id} />
            <p><b>Test modu:</b> gerçek ödeme alınmaz.</p>
            <button type="submit">Test ödemesi yap</button>
          </form>
        ) : <p className="notice">Ödeme bekleniyor.</p>
      )}

      {sos.map((so) => {
        const seller = sellerName.get(so.seller_id);
        return (
          <div key={so.id} className="cart-group">
            <h2>{seller?.display_name ?? "Satıcı"} — {ORDER_STATUS[so.status] ?? so.status}</h2>
            <ul>
              {so.order_items.map((i) => (
                <li key={i.id}><b>{i.model_snapshot}</b> × {i.qty} — {formatPrice(i.unit_price_kurus * i.qty)} <span className="muted small">({CONDITIONS[i.condition_snapshot]})</span></li>
              ))}
            </ul>
            {so.tracking_no && <p>Kargo: {so.cargo_company} · Takip no: <b>{so.tracking_no}</b></p>}
            {seller && <p className="muted small">Satıcı iletişim: {seller.phone} · {seller.email}</p>}

            {so.status === "shipped" && (
              <form action={confirmDelivery}>
                <input type="hidden" name="order_id" value={o.id} />
                <input type="hidden" name="seller_order_id" value={so.id} />
                <button type="submit">Teslim aldım</button>
              </form>
            )}
            {(so.status === "shipped" || so.status === "delivered") && (
              <details>
                <summary>İade / itiraz talebi</summary>
                <form action={requestReturn} className="form">
                  <input type="hidden" name="order_id" value={o.id} />
                  <input type="hidden" name="seller_order_id" value={so.id} />
                  <label>Neden
                    <select name="reason" required defaultValue="">
                      <option value="" disabled>Seçin</option>
                      {Object.entries(RETURN_REASONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </label>
                  <label>Açıklama<textarea name="description" rows={3} /></label>
                  <button type="submit" className="danger">Talep gönder</button>
                </form>
              </details>
            )}

            <details>
              <summary>Sipariş geçmişi</summary>
              <ul className="small">
                {[...so.order_events].sort((a, b) => a.created_at.localeCompare(b.created_at)).map((e) => (
                  <li key={e.id}>{new Date(e.created_at).toLocaleString("tr-TR")} — {ORDER_STATUS[e.status] ?? e.status}{e.note ? ` (${e.note})` : ""}</li>
                ))}
              </ul>
            </details>
          </div>
        );
      })}
    </section>
  );
}
