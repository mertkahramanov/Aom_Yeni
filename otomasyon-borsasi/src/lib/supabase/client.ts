"use client";

import { createBrowserClient } from "@supabase/ssr";

/** Tarayıcı tarafı istemci (oturum çerezini paylaşır). Yalnız dosya yükleme gibi doğrudan Supabase'e giden işler için. */
export function createClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}
