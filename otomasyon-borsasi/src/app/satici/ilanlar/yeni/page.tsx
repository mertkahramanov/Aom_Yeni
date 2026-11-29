import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getMySeller } from "@/lib/seller";
import ListingForm from "../ListingForm";

export const metadata: Metadata = { title: "Yeni ilan" };

export default async function NewListing() {
  const seller = await getMySeller("/satici/ilanlar/yeni");
  if (!seller || seller.status !== "approved") {
    return <section><h1>Yeni ilan</h1><p className="notice">İlan eklemek için onaylı satıcı hesabı gerekir. <Link href="/satici-ol">Satıcı başvurusu</Link></p></section>;
  }
  const supabase = await createClient();
  const [{ data: categories }, { data: brands }] = await Promise.all([
    supabase.from("categories").select("id, name").order("sort"),
    supabase.from("brands").select("id, name").order("name"),
  ]);
  return (
    <section className="narrow">
      <h1>Yeni ilan</h1>
      <ListingForm values={{ ships_from_city: seller.city }} categories={categories ?? []} brands={brands ?? []} />
    </section>
  );
}
