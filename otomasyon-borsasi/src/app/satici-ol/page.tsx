import type { Metadata } from "next";
import Link from "next/link";
import SellerForm from "./SellerForm";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Satıcı ol" };

const STATUS: Record<string, string> = {
  pending: "İnceleniyor",
  approved: "Onaylandı",
  rejected: "Reddedildi",
  suspended: "Askıya alındı",
};

export default async function SellerApplyPage() {
  const viewer = await getViewer();

  let existing: { display_name: string; status: string; reject_reason: string | null } | null = null;
  if (viewer) {
    const supabase = await createClient();
    const { data } = await supabase.from("sellers").select("display_name, status, reject_reason").eq("owner_id", viewer.id).maybeSingle();
    existing = data;
  }

  return (
    <section className="narrow">
      <h1>Satıcı başvurusu</h1>
      <p>
        Otomasyon Borsası’nda yalnız vergi mükellefi işletmeler (şahıs veya şirket) satış yapabilir. Başvurunuz incelendikten
        sonra e-posta ile bilgilendirilirsiniz. İlan vermek ücretsizdir; satış olunca komisyon alınır.
      </p>
      {!viewer && (
        <p className="notice">
          Başvuru için önce <Link href="/giris?sonra=/satici-ol">giriş yapın veya hesap oluşturun</Link>.
        </p>
      )}
      {viewer && existing && (
        <p className="notice">
          <b>{existing.display_name}</b> başvurunuzun durumu: <b>{STATUS[existing.status] ?? existing.status}</b>
          {existing.reject_reason ? ` — ${existing.reject_reason}` : ""}
        </p>
      )}
      {viewer && !existing && <SellerForm email={viewer.email} />}
    </section>
  );
}
