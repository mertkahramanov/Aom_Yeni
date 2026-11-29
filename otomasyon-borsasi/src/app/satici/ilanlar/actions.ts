"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMySeller } from "@/lib/seller";
import { CONDITIONS } from "@/lib/listing";

export type ListingFormState = { error?: string };
const t = (v: FormDataEntryValue | null) => String(v ?? "").trim();

function slugify(s: string) {
  return s.toLocaleLowerCase("tr-TR")
    .replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}

function parsePriceTL(raw: string): number | null | "invalid" {
  const s = raw.replace(/\s|TL|₺/gi, "");
  if (!s) return null;
  const n = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s);
  if (!Number.isFinite(n) || n <= 0) return "invalid";
  return Math.round(n * 100);
}

/**
 * Satıcının ilanını oluşturur veya günceller.
 * "Yayına gönder" seçilirse: ilk 10 ilan admin onayına (review) düşer; sonrası doğrudan yayına çıkar.
 * Bu kural veritabanında da (0005_seller_listings.sql) uygulanır; buradaki yalnız kullanıcıya doğru mesaj için.
 */
export async function saveListing(_: ListingFormState, form: FormData): Promise<ListingFormState> {
  const seller = await getMySeller("/satici/ilanlar");
  if (!seller) return { error: "Satıcı hesabınız yok." };
  if (seller.status !== "approved") return { error: "Satıcı başvurunuz onaylanınca ilan ekleyebilirsiniz." };

  const id = t(form.get("id"));
  const model = t(form.get("model"));
  const title = t(form.get("title"));
  const categoryId = Number(t(form.get("category_id")));
  const brandId = Number(t(form.get("brand_id"))) || null;
  const condition = t(form.get("condition"));
  const price = parsePriceTL(t(form.get("price")));
  const stock = Number(t(form.get("stock")));
  const publish = t(form.get("intent")) === "publish";

  if (!model || !title) return { error: "Model kodu ve başlık zorunlu." };
  if (!categoryId) return { error: "Kategori seçin." };
  if (!(condition in CONDITIONS)) return { error: "Durum sınıfı seçin." };
  if (price === "invalid") return { error: "Fiyat geçersiz." };
  if (!Number.isInteger(stock) || stock < 1) return { error: "Stok en az 1 olmalı." };
  if (publish && price === null) return { error: "Yayına göndermek için fiyat girin." };

  const row = {
    seller_id: seller.id,
    model, title, category_id: categoryId, brand_id: brandId, condition,
    description: t(form.get("description")),
    test_note: t(form.get("test_note")) || null,
    warranty_days: Math.max(0, Number(t(form.get("warranty_days"))) || 0),
    price_kurus: price,
    stock_qty: stock,
    ships_from_city: t(form.get("city")) || seller.city,
    status: publish ? "active" : "draft", // veritabanı kuralı gerekirse "review"e çevirir
  };

  const supabase = await createClient();
  let listingId = id;
  if (id) {
    const { error } = await supabase.from("listings").update(row).eq("id", id).eq("seller_id", seller.id);
    if (error) return { error: "Kaydedilemedi: " + error.message };
  } else {
    const slug = `${slugify(model)}-${crypto.randomUUID().slice(0, 6)}`;
    const { data, error } = await supabase.from("listings").insert({ ...row, slug }).select("id").single();
    if (error) return { error: "Kaydedilemedi: " + error.message };
    listingId = data.id;
  }
  revalidatePath("/satici/ilanlar");
  revalidatePath("/ara");
  redirect(`/satici/ilanlar/${listingId}?kaydedildi=1`);
}

export async function setListingStatus(form: FormData) {
  const seller = await getMySeller("/satici/ilanlar");
  if (!seller) return;
  const status = t(form.get("status"));
  if (!["draft", "removed", "active"].includes(status)) return;
  const supabase = await createClient();
  await supabase.from("listings").update({ status }).eq("id", t(form.get("id"))).eq("seller_id", seller.id);
  revalidatePath("/satici/ilanlar");
  revalidatePath("/ara");
}
