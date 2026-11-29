import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type MySeller = { id: string; display_name: string; status: string; city: string };

/** Giriş yapmış kullanıcının satıcı kaydı (yoksa null). */
export async function getMySeller(next: string): Promise<MySeller | null> {
  const viewer = await requireViewer(next);
  const supabase = await createClient();
  const { data } = await supabase.from("sellers").select("id, display_name, status, city").eq("owner_id", viewer.id).maybeSingle();
  return data as MySeller | null;
}

export const LISTING_STATUS: Record<string, string> = {
  draft: "Taslak",
  review: "Admin onayında",
  active: "Yayında",
  sold_out: "Tükendi",
  removed: "Kaldırıldı",
};
