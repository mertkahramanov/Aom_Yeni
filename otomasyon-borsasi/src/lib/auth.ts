import { redirect } from "next/navigation";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

export type Viewer = { id: string; email: string; fullName: string; role: "buyer" | "seller" | "admin" } | null;

/** Giriş yapmış kullanıcı ve rolü (giriş yoksa null). */
export async function getViewer(): Promise<Viewer> {
  if (!supabaseConfigured) return null;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", user.id).single();
  return { id: user.id, email: user.email ?? "", fullName: profile?.full_name ?? "", role: profile?.role ?? "buyer" };
}

/** Giriş zorunlu sayfalar için; giriş yoksa giriş sayfasına, dönüş adresiyle yönlendirir. */
export async function requireViewer(next: string) {
  const viewer = await getViewer();
  if (!viewer) redirect(`/giris?sonra=${encodeURIComponent(next)}`);
  return viewer;
}

/** Yalnız admin. Admin olmayan kullanıcı ana sayfaya döner. */
export async function requireAdmin() {
  const viewer = await requireViewer("/admin");
  if (viewer.role !== "admin") redirect("/");
  return viewer;
}

/** Yönlendirme için yalnız site içi yolları kabul et (açık yönlendirme açığını önler). */
export function safeNext(next: unknown, fallback = "/") {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

/** Online sipariş verilebilir mi? Test modunda gerçek stok düştüğü için yalnız admin (veritabanında da kontrol edilir). */
export async function canOrder(): Promise<boolean> {
  const { data: mode } = await (await createClient()).rpc("payment_mode");
  if (!mode || mode === "disabled") return false;
  return mode !== "test" || (await getViewer())?.role === "admin";
}
