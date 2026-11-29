import Link from "next/link";

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin">
      <nav className="admin-nav">
        <Link href="/satici/ilanlar">İlanlarım</Link>
        <Link href="/satici/ilanlar/yeni">Yeni ilan</Link>
        <Link href="/satici/siparisler">Siparişler</Link>
      </nav>
      {children}
    </div>
  );
}
