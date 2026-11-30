import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import "./globals.css";
import CategoryBar from "@/components/CategoryBar";
import { getViewer } from "@/lib/auth";
import { signOut } from "./giris/actions";
import { readCart } from "@/lib/cart";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

const DESCRIPTION =
  "PLC, servo, inverter, sensör ve yedek parçada ikinci el ürünler. Onaylı satıcılar, kartla güvenli ödeme, sipariş takibi.";

export const metadata: Metadata = {
  metadataBase: new URL("https://otomasyonborsasi.com"),
  title: { default: "Otomasyon Borsası – İkinci el endüstriyel otomasyon ürünleri", template: "%s · Otomasyon Borsası" },
  description: DESCRIPTION,
  // Favicon ve apple-touch-icon: src/app/icon.png ve src/app/apple-icon.png (Next.js otomatik bağlar)
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: "Otomasyon Borsası",
    description: DESCRIPTION,
    images: [{ url: "/logo/otomasyon-borsasi-og.png", width: 1200, height: 630, alt: "Otomasyon Borsası" }],
  },
  twitter: { card: "summary_large_image", images: ["/logo/otomasyon-borsasi-og.png"] },
};

/* Logo bir görseldir (vektör değil), zemini çok açık gri: yalnız açık zeminde kullanılmalı. */
function Logo({ priority = false }: { priority?: boolean }) {
  // Yükseklik CSS'te: üst menüde 46 px (mobilde 34 px), alt bilgide 34 px
  return (
    <Image
      src="/logo/otomasyon-borsasi-logo.webp"
      alt="Otomasyon Borsası"
      width={1200}
      height={346}
      unoptimized
      priority={priority}
    />
  );
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const viewer = await getViewer();
  const cartCount = (await readCart()).reduce((s, l) => s + l.qty, 0);
  let testMode = false;
  if (supabaseConfigured) {
    const { data } = await (await createClient()).rpc("payment_mode");
    testMode = data === "test";
  }
  return (
    <html lang="tr">
      <body>
        {testMode && <div className="test-banner">Test modu: gerçek ödeme alınmaz, siparişler deneme amaçlıdır.</div>}
        <header className="site-header">
          <div className="wrap header-row">
            <Link href="/" className="logo" aria-label="Otomasyon Borsası ana sayfa">
              <Logo priority />
            </Link>
            <form action="/ara" className="header-search">
              <input name="q" placeholder="Model kodu veya ürün ara (ör. 6ES7 214, SGDV)" aria-label="Ara" />
              <button type="submit">Ara</button>
            </form>
            <nav className="header-nav">
              {viewer?.role === "admin" && <Link href="/admin">Admin</Link>}
              {viewer?.role === "seller" ? <Link href="/satici/ilanlar">Satıcı paneli</Link> : <Link href="/satici-ol">Satıcı ol</Link>}
              <Link href="/sepet">Sepet{cartCount > 0 ? ` (${cartCount})` : ""}</Link>
              {viewer && <Link href="/hesap/siparisler">Siparişlerim</Link>}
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
        <CategoryBar />
        <main className="wrap">{children}</main>
        <footer className="site-footer">
          <div className="wrap">
            <Link href="/" className="footer-logo" aria-label="Otomasyon Borsası ana sayfa"><Logo /></Link>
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
