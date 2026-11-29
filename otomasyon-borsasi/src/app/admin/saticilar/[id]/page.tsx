import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { setSellerStatus, updateSeller } from "../../actions";

const FIELDS: [string, string][] = [
  ["legal_name", "Unvan"], ["display_name", "Vitrin adı"], ["tax_office", "Vergi dairesi"], ["tax_number", "Vergi no / TCKN"],
  ["mersis_no", "MERSİS no"], ["kep_address", "KEP adresi"], ["address", "Adres"], ["city", "Şehir"],
  ["phone", "Telefon"], ["email", "E-posta"], ["iban", "IBAN"],
];
const STATUS: Record<string, string> = { pending: "İnceleniyor", approved: "Onaylı", rejected: "Reddedildi", suspended: "Askıda" };

export default async function AdminSeller({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ hata?: string; kaydedildi?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: s } = await supabase.from("sellers").select("*").eq("id", id).maybeSingle();
  if (!s) notFound();
  const { count } = await supabase.from("listings").select("*", { count: "exact", head: true }).eq("seller_id", id);

  return (
    <section className="narrow">
      <p><Link href="/admin/saticilar">← Satıcılar</Link></p>
      <h1>{s.display_name}</h1>
      <p>Durum: <b>{STATUS[s.status]}</b> · {count ?? 0} ilan · <Link href={`/admin/ilanlar?satici=${id}`}>İlanlarını gör</Link></p>
      {sp.hata && <p className="error">{sp.hata}</p>}
      {sp.kaydedildi && <p className="notice">Kaydedildi.</p>}

      <form action={updateSeller} className="form">
        <input type="hidden" name="id" value={s.id} />
        <fieldset>
          <legend>Tanıtıcı ve ödeme bilgileri</legend>
          {FIELDS.map(([f, label]) => (
            <label key={f}>{label}
              {f === "address" ? <textarea name={f} defaultValue={s[f] ?? ""} rows={3} /> : <input name={f} defaultValue={s[f] ?? ""} />}
            </label>
          ))}
        </fieldset>
        <button type="submit">Bilgileri kaydet</button>
      </form>

      <div className="row-actions">
        {s.status !== "approved" && (
          <form action={setSellerStatus}>
            <input type="hidden" name="id" value={s.id} />
            <input type="hidden" name="status" value="approved" />
            <button type="submit">Onayla</button>
          </form>
        )}
        {s.status !== "rejected" && !s.is_operator && (
          <form action={setSellerStatus} className="inline">
            <input type="hidden" name="id" value={s.id} />
            <input type="hidden" name="status" value="rejected" />
            <input name="reason" placeholder="Red gerekçesi" />
            <button type="submit" className="danger">Reddet</button>
          </form>
        )}
        {s.status === "approved" && (
          <form action={setSellerStatus}>
            <input type="hidden" name="id" value={s.id} />
            <input type="hidden" name="status" value="suspended" />
            <button type="submit" className="danger">Askıya al</button>
          </form>
        )}
      </div>
    </section>
  );
}
