import type { Metadata } from "next";
import Link from "next/link";
import { canOrder, requireViewer } from "@/lib/auth";
import { loadCart } from "@/lib/cart-view";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/listing";
import { contractText, preinfoText } from "@/lib/contracts";
import CheckoutForm from "./CheckoutForm";

export const metadata: Metadata = { title: "Siparişi tamamla" };

export default async function CheckoutPage() {
  await requireViewer("/odeme");
  const { groups, total } = await loadCart();
  const supabase = await createClient();
  const { data: mode } = await supabase.rpc("payment_mode");

  if (groups.length === 0) {
    return <section><h1>Siparişi tamamla</h1><p>Sepetiniz boş. <Link href="/ara">İlanlara göz atın</Link>.</p></section>;
  }
  if (!(await canOrder())) {
    return (
      <section className="narrow">
        <h1>Siparişi tamamla</h1>
        <p className="notice">Online ödeme çok yakında açılacak. Şimdilik sipariş oluşturulamıyor.</p>
      </section>
    );
  }

  const { data: sellerRows } = await supabase
    .from("sellers_public_v")
    .select("id, legal_name, address, city, phone, email, mersis_no")
    .in("id", groups.map((g) => g.seller_id));
  const sellers = new Map((sellerRows ?? []).map((s) => [s.id as string, s]));

  return (
    <section className="narrow">
      <h1>Siparişi tamamla</h1>
      {mode === "test" && <p className="notice"><b>Test modu:</b> gerçek ödeme alınmaz. Sipariş oluşturulduktan sonra “Test ödemesi” ile ödenmiş sayılır.</p>}
      <ul className="summary">
        {groups.flatMap((g) => g.items).map((i) => <li key={i.id}>{i.model} × {i.qty} — {formatPrice(i.lineGross)}</li>)}
      </ul>
      <p>Toplam (KDV dahil): <b>{formatPrice(total)}</b></p>
      <CheckoutForm preinfo={preinfoText(groups, sellers, total)} contract={contractText(groups, sellers, total)} totalText={formatPrice(total)} total={total} />
    </section>
  );
}
