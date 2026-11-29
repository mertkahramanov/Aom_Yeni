"use server";

import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PHOTO_BUCKET } from "@/lib/photos";

// Admin ve satıcı ortak kullanır. Kimin hangi fotoğrafa dokunabileceğini veritabanı kuralları (RLS) belirler:
// listing_photos için ilan sahibi veya admin; storage için can_edit_listing_photo().
const t = (v: FormDataEntryValue | null) => String(v ?? "").trim();
const safeBack = (v: string) => (v.startsWith("/") && !v.startsWith("//") ? v : "/");

export async function deletePhoto(form: FormData) {
  if (!(await getViewer())) return;
  const supabase = await createClient();
  const id = t(form.get("photo_id"));
  const { data: p } = await supabase.from("listing_photos").select("storage_path").eq("id", id).maybeSingle();
  if (!p) return;
  const { error } = await supabase.from("listing_photos").delete().eq("id", id);
  if (!error && !/^https?:\/\//.test(p.storage_path)) {
    await supabase.storage.from(PHOTO_BUCKET).remove([p.storage_path]);
  }
  revalidatePath(safeBack(t(form.get("back"))));
}

/** Seçilen fotoğrafı ilk sıraya alır (kapak). */
export async function makeCover(form: FormData) {
  if (!(await getViewer())) return;
  const supabase = await createClient();
  const id = t(form.get("photo_id"));
  const listingId = t(form.get("listing_id"));
  const { data } = await supabase.from("listing_photos").select("sort").eq("listing_id", listingId).order("sort").limit(1);
  await supabase.from("listing_photos").update({ sort: (data?.[0]?.sort ?? 0) - 1 }).eq("id", id);
  revalidatePath(safeBack(t(form.get("back"))));
}
