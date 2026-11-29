import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

const STATUS: Record<string, string> = { pending: "İnceleniyor", approved: "Onaylı", rejected: "Reddedildi", suspended: "Askıda" };

export default async function AdminSellers({ searchParams }: { searchParams: Promise<{ durum?: string }> }) {
  const { durum } = await searchParams;
  const supabase = await createClient();
  let q = supabase.from("sellers").select("id, display_name, legal_name, kind, city, status, is_operator, created_at").order("created_at", { ascending: false });
  if (durum && durum in STATUS) q = q.eq("status", durum);
  const { data } = await q;

  return (
    <section>
      <h1>Satıcılar</h1>
      <p className="filters">
        <Link href="/admin/saticilar">Tümü</Link>
        {Object.entries(STATUS).map(([k, v]) => <Link key={k} href={`/admin/saticilar?durum=${k}`}>{v}</Link>)}
      </p>
      <table className="table">
        <thead><tr><th>Vitrin adı</th><th>Unvan</th><th>Tür</th><th>Şehir</th><th>Durum</th><th>Başvuru</th></tr></thead>
        <tbody>
          {(data ?? []).map((s) => (
            <tr key={s.id}>
              <td><Link href={`/admin/saticilar/${s.id}`}>{s.display_name}</Link>{s.is_operator && <span className="badge">İşletmeci</span>}</td>
              <td>{s.legal_name}</td>
              <td>{s.kind === "sirket" ? "Şirket" : "Şahıs"}</td>
              <td>{s.city}</td>
              <td>{STATUS[s.status] ?? s.status}</td>
              <td>{new Date(s.created_at).toLocaleDateString("tr-TR")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
