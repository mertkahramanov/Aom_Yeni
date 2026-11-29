import Link from "next/link";
import SellerOrders from "@/components/SellerOrders";
import { ORDER_STATUS } from "@/lib/listing";

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ hata?: string; durum?: string }> }) {
  const { hata, durum } = await searchParams;
  return (
    <section>
      <h1>Siparişler</h1>
      {hata && <p className="error">{hata}</p>}
      <p className="filters">
        <Link href="/admin/siparisler">Tümü</Link>
        {["paid", "preparing", "shipped", "delivered", "return_requested", "completed"].map((s) => (
          <Link key={s} href={`/admin/siparisler?durum=${s}`}>{ORDER_STATUS[s]}</Link>
        ))}
      </p>
      <p className="muted">AOM&apos;un (işletmeci) siparişleri de burada yönetilir: kargo bilgisini girip teslimden sonra hakedişi serbest bırakın.</p>
      <SellerOrders admin back="/admin/siparisler" status={durum && durum in ORDER_STATUS ? durum : undefined} />
    </section>
  );
}
