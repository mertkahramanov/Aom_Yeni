import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Admin" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="admin">
      <nav className="admin-nav">
        <Link href="/admin">Özet</Link>
        <Link href="/admin/saticilar">Satıcılar</Link>
        <Link href="/admin/ilanlar">İlanlar</Link>
        <Link href="/admin/siparisler">Siparişler</Link>
      </nav>
      {children}
    </div>
  );
}
