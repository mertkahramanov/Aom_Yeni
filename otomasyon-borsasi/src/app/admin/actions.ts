"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CONDITIONS } from "@/lib/listing";

const text = (v: FormDataEntryValue | null) => String(v ?? "").trim();

/** "12.345,50" veya "12345.50" → kuruş; boş → null */
function parsePriceTL(raw: string): number | null | "invalid" {
  const s = raw.replace(/\s|TL|₺/gi, "");
  if (!s) return null;
  const normalized = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
  const n = Number(normalized);
  if (!Number.isFinite(n) || n <= 0) return "invalid";
  return Math.round(n * 100);
}

// ---------------------------------------------------------------- satıcılar

export async function updateSeller(form: FormData) {
  await requireAdmin();
  const id = text(form.get("id"));
  const supabase = await createClient();
  const fields = ["legal_name", "display_name", "tax_office", "tax_number", "mersis_no", "kep_address", "address", "city", "phone", "email", "iban"] as const;
  const patch: Record<string, string | null> = {};
  for (const f of fields) patch[f] = text(form.get(f)) || (f === "mersis_no" || f === "kep_address" ? null : "");
  const { error } = await supabase.from("sellers").update(patch).eq("id", id);
  redirect(`/admin/saticilar/${id}?${error ? "hata=" + encodeURIComponent(error.message) : "kaydedildi=1"}`);
}

export async function setSellerStatus(form: FormData) {
  await requireAdmin();
  const id = text(form.get("id"));
  const status = text(form.get("status"));
  if (!["approved", "rejected", "suspended", "pending"].includes(status)) return;
  const supabase = await createClient();

  if (status === "approved") {
    // Yasal zorunluluk: tanıtıcı bilgileri eksik satıcı onaylanamaz
    const { data: s } = await supabase.from("sellers").select("*").eq("id", id).single();
    const missing = s && ["legal_name", "tax_office", "tax_number", "address", "phone", "email", "iban"]
      .filter((f) => !s[f] || /GİRİLECEK|GIRILECEK/i.test(String(s[f])));
    if (missing && missing.length) {
      redirect(`/admin/saticilar/${id}?hata=${encodeURIComponent("Onay için eksik bilgiler: " + missing.join(", "))}`);
    }
  }

  const { error } = await supabase.from("sellers").update({
    status,
    reject_reason: status === "rejected" ? text(form.get("reason")) || "Belirtilmedi" : null,
    approved_at: status === "approved" ? new Date().toISOString() : null,
  }).eq("id", id);
  revalidatePath("/admin/saticilar");
  redirect(`/admin/saticilar/${id}?${error ? "hata=" + encodeURIComponent(error.message) : "kaydedildi=1"}`);
}

// ---------------------------------------------------------------- ilanlar

export async function updateListing(form: FormData) {
  await requireAdmin();
  const id = text(form.get("id"));
  const back = text(form.get("back")) || "/admin/ilanlar";
  const price = parsePriceTL(text(form.get("price")));
  const condition = text(form.get("condition"));
  const status = text(form.get("status"));
  const stock = Number(text(form.get("stock")));

  const fail = (m: string) => redirect(`${back}${back.includes("?") ? "&" : "?"}hata=${encodeURIComponent(m)}#i-${id}`);
  if (price === "invalid") fail("Fiyat geçersiz.");
  if (!(condition in CONDITIONS)) fail("Durum geçersiz.");
  if (!Number.isInteger(stock) || stock < 0) fail("Stok geçersiz.");
  if (status === "active" && price === null) fail("Fiyatı olmayan ilan yayına alınamaz.");

  const supabase = await createClient();
  const { error } = await supabase.from("listings").update({
    price_kurus: price,
    condition,
    stock_qty: stock,
    test_note: text(form.get("test_note")) || null,
    warranty_days: Number(text(form.get("warranty_days"))) || 0,
    status,
  }).eq("id", id);
  if (error) fail("Kaydedilemedi: " + error.message);
  revalidatePath("/ara");
  redirect(`${back}#i-${id}`);
}

/** Fiyatı girilmiş tüm taslakları yayına alır (satıcı onaylı değilse vitrinde yine görünmez). */
export async function publishPricedDrafts(form: FormData) {
  await requireAdmin();
  const sellerId = text(form.get("seller_id"));
  const supabase = await createClient();
  let q = supabase.from("listings").update({ status: "active" }).eq("status", "draft").not("price_kurus", "is", null);
  if (sellerId) q = q.eq("seller_id", sellerId);
  const { error } = await q;
  revalidatePath("/ara");
  redirect(`/admin/ilanlar?${error ? "hata=" + encodeURIComponent(error.message) : "yayinlandi=1"}`);
}
