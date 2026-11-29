import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Supabase ortam değişkenleri tanımlı mı? (Yerel geliştirmede henüz proje açılmamış olabilir.) */
export const supabaseConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/** Sunucu bileşenleri ve server action'lar için, kullanıcının oturumuyla çalışan istemci (RLS geçerli). */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Sunucu bileşeninden çağrıldığında cookie yazılamaz; oturum yenilemesi middleware'de yapılır.
        }
      },
    },
  });
}
