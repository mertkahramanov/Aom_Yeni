import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PhotoManager from "@/components/PhotoManager";

export default async function ListingPhotos({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: l } = await supabase.from("listings").select("id, model, title, slug, status").eq("id", id).maybeSingle();
  if (!l) notFound();

  return (
    <section>
      <p><Link href="/admin/ilanlar">← İlanlar</Link>{l.status === "active" && <> · <Link href={`/ilan/${l.slug}`}>İlanı gör</Link></>}</p>
      <h1>{l.model} — fotoğraflar</h1>
      <p className="muted">{l.title}</p>
      <PhotoManager listingId={l.id} back={`/admin/ilanlar/${l.id}/fotograflar`} />
    </section>
  );
}
