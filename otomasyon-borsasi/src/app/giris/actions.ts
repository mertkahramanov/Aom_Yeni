"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth";

export type AuthState = { error?: string; info?: string };

const MESSAGES: Record<string, string> = {
  "Invalid login credentials": "E-posta veya şifre hatalı.",
  "Email not confirmed": "E-posta adresiniz henüz doğrulanmadı. Gelen kutunuzdaki bağlantıya tıklayın.",
  "User already registered": "Bu e-posta ile zaten bir hesap var. Giriş yapmayı deneyin.",
};
const tr = (m: string) => MESSAGES[m] ?? (m.includes("Password should be") ? "Şifre en az 8 karakter olmalı." : "İşlem yapılamadı: " + m);

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("password") ?? ""),
  });
  if (error) return { error: tr(error.message) };
  redirect(safeNext(form.get("sonra")));
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return { error: "Şifre en az 8 karakter olmalı." };
  if (!form.get("kvkk")) return { error: "Devam etmek için aydınlatma metnini onaylayın." };

  const h = await headers();
  const origin = h.get("origin") ?? `https://${h.get("host")}`;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: String(form.get("email") ?? "").trim(),
    password,
    options: {
      data: { full_name: String(form.get("full_name") ?? "").trim() },
      emailRedirectTo: `${origin}/auth/confirm?sonra=${encodeURIComponent(safeNext(form.get("sonra")))}`,
    },
  });
  if (error) return { error: tr(error.message) };
  if (data.session) redirect(safeNext(form.get("sonra")));
  return { info: "Hesabınız oluşturuldu. E-postanıza gelen doğrulama bağlantısına tıklayın, sonra giriş yapın." };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
