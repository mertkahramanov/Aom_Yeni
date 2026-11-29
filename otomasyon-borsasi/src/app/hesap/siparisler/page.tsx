import type { Metadata } from "next";
import Link from "next/link";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatPrice, ORDER_STATUS } from "@/lib/listing";

export const metadata: Metadata = { title: "Siparişlerim" };

export default async function MyOrders() {
  const viewer = await requireViewer("/hesap/siparisler");
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("id, number, total_kurus, created_at, paid_at, seller_orders(status)")
    .eq("buyer_id", viewer.id)
    .order("created_at", { ascending: false });

  return (
    <section>
      <h1>Siparişlerim</h1>
      {(data ?? []).length === 0 ? <p>Henüz siparişiniz yok.</p> : (
        <table className="table">
          <thead><tr><th>Sipariş no</th><th>Tarih</th><th>Tutar</th><th>Durum</th></tr></thead>
          <tbody>
            {(data ?? []).map((o) => (
              <tr key={o.id}>
                <td><Link href={`/hesap/siparisler/${o.id}`}>{o.number}</Link></td>
                <td>{new Date(o.created_at).toLocaleDateString("tr-TR")}</td>
                <td>{formatPrice(o.total_kurus)}</td>
                <td>{[...new Set((o.seller_orders as { status: string }[]).map((s) => ORDER_STATUS[s.status] ?? s.status))].join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
