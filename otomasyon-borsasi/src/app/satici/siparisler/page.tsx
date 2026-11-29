import type { Metadata } from "next";
import Link from "next/link";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import SellerOrders from "@/components/SellerOrders";

export const metadata: Metadata = { title: "Satıcı siparişleri" };

export default async function SellerOrdersPage({ searchParams }: { searchParams: Promise<{ hata?: string }> }) {
  const { hata } = await searchParams;
  const viewer = await requireViewer("/satici/siparisler");
  const supabase = await createClient();
  const { data: seller } = await supabase.from("sellers").select("id, display_name, status").eq("owner_id", viewer.id).maybeSingle();

  if (!seller) return <section><h1>Satıcı siparişleri</h1><p>Satıcı hesabınız yok. <Link href="/satici-ol">Başvuru yapın</Link>.</p></section>;
  return (
    <section>
      <h1>{seller.display_name} — siparişler</h1>
      {hata && <p className="error">{hata}</p>}
      <p className="muted">Ödemesi alınan siparişleri hazırlayıp kargo bilgisini girin. Alıcı teslim aldıktan sonra hakediş tarihi başlar.</p>
      <SellerOrders sellerId={seller.id} back="/satici/siparisler" />
    </section>
  );
}
