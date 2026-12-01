import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMySeller, LISTING_STATUS } from "@/lib/seller";
import { priceInput } from "@/lib/listing";
import ListingForm from "../ListingForm";
import PhotoManager from "@/components/PhotoManager";

export const metadata: Metadata = { title: "İlanı düzenle" };

export default async function EditListing({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ kaydedildi?: string }> }) {
  const { id } = await params;
  const { kaydedildi } = await searchParams;
  const seller = await getMySeller(`/satici/ilanlar/${id}`);
  if (!seller) notFound();
  const supabase = await createClient();
  const [{ data: l }, { data: categories }, { data: brands }] = await Promise.all([
    supabase.from("listings").select("*").eq("id", id).eq("seller_id", seller.id).maybeSingle(),
    supabase.from("categories").select("id, name").order("sort"),
    supabase.from("brands").select("id, name").order("name"),
  ]);
  if (!l) notFound();

  return (
    <section className="narrow">
      <p><Link href="/satici/ilanlar">← İlanlarım</Link>{l.status === "active" && <> · <Link href={`/ilan/${l.slug}`}>İlanı gör</Link></>}</p>
      <h1>{l.model}</h1>
      <p>Durum: <b>{LISTING_STATUS[l.status] ?? l.status}</b></p>
      {kaydedildi && <p className="notice">Kaydedildi.{l.status === "review" ? " İlanınız admin onayına gönderildi." : ""}</p>}

      <h2>Fotoğraflar</h2>
      <PhotoManager listingId={l.id} back={`/satici/ilanlar/${l.id}`} />

      <h2>Bilgiler</h2>
      <ListingForm
        categories={categories ?? []}
        brands={brands ?? []}
        values={{
          id: l.id, model: l.model, title: l.title, category_id: l.category_id, brand_id: l.brand_id, condition: l.condition,
          description: l.description, test_note: l.test_note, warranty_days: l.warranty_days, stock_qty: l.stock_qty,
          ships_from_city: l.ships_from_city,
          price: priceInput(l), price_currency: l.price_currency,
        }}
      />
    </section>
  );
}
