import { HAS_PRICE } from "@/lib/listing";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

async function count(table: string, filter?: (q: any) => any) { // eslint-disable-line @typescript-eslint/no-explicit-any
  const supabase = await createClient();
  let q = supabase.from(table).select("*", { count: "exact", head: true });
  if (filter) q = filter(q);
  const { count } = await q;
  return count ?? 0;
}

export default async function AdminHome() {
  const [pendingSellers, approvedSellers, drafts, priced, active, reports] = await Promise.all([
    count("sellers", (q) => q.eq("status", "pending")),
    count("sellers", (q) => q.eq("status", "approved")),
    count("listings", (q) => q.eq("status", "draft")),
    count("listings", (q) => q.eq("status", "draft").or(HAS_PRICE)),
    count("listings", (q) => q.eq("status", "active")),
    count("reports", (q) => q.eq("status", "open")),
  ]);

  const tiles: [string, number, string][] = [
    ["Onay bekleyen satıcı", pendingSellers, "/admin/saticilar?durum=pending"],
    ["Onaylı satıcı", approvedSellers, "/admin/saticilar?durum=approved"],
    ["Taslak ilan", drafts, "/admin/ilanlar?durum=draft"],
    ["Fiyatı girilmiş taslak", priced, "/admin/ilanlar?durum=draft&fiyat=var"],
    ["Yayındaki ilan", active, "/admin/ilanlar?durum=active"],
    ["Açık ihlal bildirimi", reports, "/admin"],
  ];

  return (
    <section>
      <h1>Admin paneli</h1>
      <div className="tiles">
        {tiles.map(([label, n, href]) => (
          <Link key={label} href={href} className="tile">
            <span className="tile-n">{n.toLocaleString("tr-TR")}</span>
            <span>{label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
