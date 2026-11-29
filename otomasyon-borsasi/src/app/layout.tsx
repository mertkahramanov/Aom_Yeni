import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { getViewer } from "@/lib/auth";
import { signOut } from "./giris/actions";

export const metadata: Metadata = {
  title: { default: "Otomasyon Borsası – İkinci el endüstriyel otomasyon ürünleri", template: "%s · Otomasyon Borsası" },
  description:
    "PLC, servo, inverter, sensör ve yedek parçada ikinci el ürünler. Onaylı satıcılar, kartla güvenli ödeme, sipariş takibi.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const viewer = await getViewer();
  return (
    <html lang="tr">
      <body>
        <header className="site-header">
          <div className="wrap header-row">
            <Link href="/" className="logo">
              Otomasyon <b>Borsası</b>
            </Link>
            <form action="/ara" className="header-search">
              <input name="q" placeholder="Model kodu veya ürün ara (ör. 6ES7 214, SGDV)" aria-label="Ara" />
              <button type="submit">Ara</button>
            </form>
            <nav className="header-nav">
              {viewer?.role === "admin" && <Link href="/admin">Admin</Link>}
              <Link href="/satici-ol">Satıcı ol</Link>
              <Link href="/sepet">Sepet</Link>
              {viewer ? (
                <form action={signOut}>
                  <button type="submit" className="link-button" title={viewer.email}>Çıkış</button>
                </form>
              ) : (
                <Link href="/giris">Giriş</Link>
              )}
            </nav>
          </div>
        </header>
        <main className="wrap">{children}</main>
        <footer className="site-footer">
          <div className="wrap">
            <p>Otomasyon Borsası bir elektronik ticaret aracı hizmet sağlayıcıdır; ürünler ilan sayfasında bilgileri yazan satıcılar tarafından satılır.</p>
            <p>
              <Link href="/kurallar">Kullanım koşulları</Link> · <Link href="/kvkk">KVKK aydınlatma metni</Link> ·{" "}
              <Link href="/iade">İade ve itiraz</Link> · <Link href="/bildir">İlan bildir</Link>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
