import type { Metadata } from "next";
import Link from "next/link";
import SearchBox from "@/components/SearchBox";
import { AUTONICS_KATALOG_SERIES, AUTONICS_KATALOG_TOTAL, KATALOG_PATH } from "@/data/autonics-katalog-2022";
import { breadcrumbJsonLd, faqJsonLd, hreflangAlternates, REGION_LINE, SITE } from "@/lib/seo";

// Autonics tamamlayıcı kod kataloğu, dizin sayfası (04-12-2026). Bkz. src/data/autonics-katalog-2022.ts.

const TITLE = `Autonics Sipariş Kodları: ${AUTONICS_KATALOG_TOTAL.toLocaleString("tr-TR")} Model, ${AUTONICS_KATALOG_SERIES.length} Seri | Teklif | Ankara`;
const DESCRIPTION = `Autonics ürünlerinin ${AUTONICS_KATALOG_TOTAL.toLocaleString("tr-TR")} sipariş kodu, seri seri. Ürün kodunu bulun, AOM'dan teklif isteyin. ${REGION_LINE}`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: ["Autonics sipariş kodu", "Autonics fiyat", "Autonics bayi", "Autonics Ankara", ...AUTONICS_KATALOG_SERIES.slice(0, 20).map((s) => `Autonics ${s.key}`)],
  alternates: { canonical: KATALOG_PATH, languages: hreflangAlternates(KATALOG_PATH) },
  openGraph: { type: "website", locale: "tr_TR", url: KATALOG_PATH, siteName: "AOM", title: TITLE, description: DESCRIPTION },
};

// Sitedeki diğer Autonics kod bölümleri (bu katalog, onlarda olmayan kodları tamamlar).
const OTHER_SECTIONS: { href: string; title: string }[] = [
  { href: "/magaza/dpu-kodlari", title: "DPU tristörlü güç kontrol" },
  { href: "/magaza/enkoder-kodlari", title: "Enkoderler" },
  { href: "/magaza/kontrol-kodlari", title: "Kontrol cihazları" },
  { href: "/magaza/kontrol-sinyal-kodlari", title: "Buton, anahtar, sinyal lambası" },
  { href: "/magaza/sinyal-lambasi-kodlari", title: "Kule ışığı / sinyal lambası" },
  { href: "/magaza/basinc-sensoru-kodlari", title: "Basınç sensörleri" },
  { href: "/magaza/yakinlik-sensoru-kodlari", title: "Yakınlık sensörleri" },
  { href: "/magaza/fotoelektrik-sensor-kodlari", title: "Fotoelektrik sensörler" },
  { href: "/magaza/vision-sensor-kodlari", title: "Vision sensörler" },
  { href: "/magaza/guvenlik-switch-kodlari", title: "Güvenlik switch" },
  { href: "/magaza/step-motor-kodlari", title: "Step motorlar" },
  { href: "/magaza/kapali-cevrim-adim-motor-kodlari", title: "Kapalı çevrim adım motorları" },
  { href: "/magaza/kablo-aksesuar-kodlari", title: "Kablo ve konnektörler" },
  { href: "/magaza/sinyal-donusturucu-kodlari", title: "Sinyal dönüştürücüler" },
];

const FAQ = [
  {
    q: "AOM Autonics ürünü satıyor mu?",
    a: "Evet. AOM, Autonics sensör, kontrol cihazı, sürücü, motor ve aksesuarlarını Ankara'dan Türkiye geneline tedarik eder. Bu sayfadaki ve sitedeki diğer Autonics kod listelerindeki her kod için teklif isteyebilirsiniz.",
  },
  {
    q: "Aradığım Autonics kodunu nasıl bulurum?",
    a: "Sayfanın üstündeki arama kutusuna kodu yazın ya da kodun baş harflerine (ör. PTE, TPS, ARIO) göre seri sayfasını açın. Seri sayfasındaki filtre kutusu uzun listelerde kodu hızlıca bulmanızı sağlar.",
  },
  {
    q: "Fiyatlar neden yazmıyor?",
    a: "Bu kodlar Autonics'in 2022 fiyat listesine dayanır ve o fiyatlar güncel değildir. Güncel fiyat, stok ve teslim süresi için teklif isteyin; üretimden kalkmış bir model için güncel muadilini öneririz.",
  },
];

export default function AutonicsKatalogPage() {
  const byLetter = new Map<string, typeof AUTONICS_KATALOG_SERIES>();
  for (const s of AUTONICS_KATALOG_SERIES) {
    const k = s.slug === "diger" ? "Diğer" : s.key[0];
    byLetter.set(k, [...(byLetter.get(k) ?? []), s]);
  }
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Autonics sipariş kodları",
      url: `${SITE}${KATALOG_PATH}`,
      inLanguage: "tr-TR",
      isPartOf: { "@id": `${SITE}/#org` },
      about: { "@type": "Brand", name: "Autonics" },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: AUTONICS_KATALOG_SERIES.length,
        itemListElement: AUTONICS_KATALOG_SERIES.map((s, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: s.slug === "diger" ? "Diğer Autonics kodları" : `Autonics ${s.key} serisi`,
          url: `${SITE}${KATALOG_PATH}/${s.slug}`,
        })),
      },
    },
    faqJsonLd(FAQ),
    breadcrumbJsonLd([
      { name: "Ana sayfa", path: "/" },
      { name: "Mağaza", path: "/magaza" },
      { name: "Autonics sipariş kodları", path: KATALOG_PATH },
    ]),
  ];
  return (
    <section className="container section" style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav aria-label="Konum" className="store-crumbs">
        <Link href="/">Ana sayfa</Link> <span aria-hidden="true">/</span> <Link href="/magaza">Mağaza</Link> <span aria-hidden="true">/</span>{" "}
        <span>Autonics sipariş kodları</span>
      </nav>
      <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 820 }}>
        <div className="eyebrow">Autonics</div>
        <h1 style={{ fontWeight: 800, fontSize: 38, lineHeight: 1.08 }}>Autonics sipariş kodları</h1>
        <p style={{ margin: 0, color: "var(--ink-muted)" }}>
          Bu katalogda, sitemizdeki diğer Autonics listelerinde yer almayan {AUTONICS_KATALOG_TOTAL.toLocaleString("tr-TR")} sipariş kodu{" "}
          {AUTONICS_KATALOG_SERIES.length} seri hâlinde listelenir. Kodu bulun, seri sayfasındaki bağlantıdan e-posta veya WhatsApp ile teklif
          isteyin.
        </p>
        <p style={{ margin: 0, color: "var(--ink-muted)" }}>{REGION_LINE}</p>
        <SearchBox />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <h2 className="h2" style={{ fontSize: 24 }}>Serilere göre</h2>
        {[...byLetter.entries()].map(([letter, list]) => (
          <div key={letter} style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <strong style={{ minWidth: 48 }}>{letter}</strong>
            {list.map((s) => (
              <Link key={s.slug} href={`${KATALOG_PATH}/${s.slug}`} className="store-chip">
                {s.slug === "diger" ? "Diğer" : s.key} <span>{s.codes.length}</span>
              </Link>
            ))}
          </div>
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h2 className="h2" style={{ fontSize: 24 }}>Diğer Autonics kod listeleri</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {OTHER_SECTIONS.map((o) => (
            <Link key={o.href} href={o.href} className="store-chip">
              {o.title}
            </Link>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 820 }}>
        <h2 className="h2" style={{ fontSize: 24 }}>Sık sorulan sorular</h2>
        {FAQ.map((f) => (
          <div key={f.q}>
            <h3 style={{ fontSize: 17, fontWeight: 700, margin: "0 0 4px" }}>{f.q}</h3>
            <p style={{ margin: 0, color: "var(--ink-muted)" }}>{f.a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
