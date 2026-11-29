"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PHOTO_BUCKET } from "@/lib/photos";

const t = (v: FormDataEntryValue | null) => String(v ?? "").trim();

export async function deletePhoto(form: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const id = t(form.get("photo_id"));
  const listingId = t(form.get("listing_id"));
  const { data: p } = await supabase.from("listing_photos").select("storage_path").eq("id", id).single();
  if (p && !/^https?:\/\//.test(p.storage_path)) {
    await supabase.storage.from(PHOTO_BUCKET).remove([p.storage_path]);
  }
  await supabase.from("listing_photos").delete().eq("id", id);
  revalidatePath(`/admin/ilanlar/${listingId}/fotograflar`);
}

/** Seçilen fotoğrafı ilk sıraya alır (kapak). */
export async function makeCover(form: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const id = t(form.get("photo_id"));
  const listingId = t(form.get("listing_id"));
  const { data } = await supabase.from("listing_photos").select("sort").eq("listing_id", listingId).order("sort").limit(1);
  const min = data?.[0]?.sort ?? 0;
  await supabase.from("listing_photos").update({ sort: min - 1 }).eq("id", id);
  revalidatePath(`/admin/ilanlar/${listingId}/fotograflar`);
}
