import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthForms from "./AuthForms";
import { getViewer, safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Giriş" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ sonra?: string; hata?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.sonra);
  if (await getViewer()) redirect(next);
  return (
    <section>
      <h1>Giriş yap veya hesap oluştur</h1>
      {sp.hata && <p className="error">Doğrulama bağlantısı geçersiz veya süresi dolmuş. Tekrar giriş yapmayı deneyin.</p>}
      <AuthForms next={next} />
    </section>
  );
}
