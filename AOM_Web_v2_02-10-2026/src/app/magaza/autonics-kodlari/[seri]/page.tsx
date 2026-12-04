import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CodeFilter from "@/components/CodeFilter";
import {
  AUTONICS_KATALOG_SERIES,
  KATALOG_PATH,
  autonicsKatalogSeries,
  codeAnchor,
  seriesLabel,
} from "@/data/autonics-katalog-2022";
import { breadcrumbJsonLd, faqJsonLd, hreflangAlternates, ORG, REGION_LINE, SITE } from "@/lib/seo";

// Autonics tamamlayıcı kod kataloğu, seri sayfası (04-12-2026). Bkz. src/data/autonics-katalog-2022.ts.
const WA = ORG.telephone.replace(/\D/g, "");

export function generateStaticParams() {
  return AUTONICS_KATALOG_SERIES.map((s) => ({ seri: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ seri: string }> }): Promise<Metadata> {
  const s = autonicsKatalogSeries((await params).seri);
  if (!s) return {};
  const url = `${KATALOG_PATH}/${s.slug}`;
  const label = seriesLabel(s);
  const first = s.codes[0][0];
  const last = s.codes[s.codes.length - 1][0];
  const title = `${label} Sipariş Kodları (${s.codes.length} Model) | Teklif | Ankara`;
  const description = `${label}: ${s.codes.length} sipariş kodu (${first} … ${last}). Her kod için AOM'dan teklif ve tedarik. ${REGION_LINE}`;
  return {
    title,
    description,
    keywords: [label, `Autonics ${s.key}`, `${s.key} fiyat`, ...s.codes.slice(0, 15).map((c) => c[0])],
    alternates: { canonical: url, languages: hreflangAlternates(url) },
    openGraph: { type: "website", locale: "tr_TR", url, siteName: "AOM", title, description },
  };
}

export default async function AutonicsKatalogSeriPage({ params }: { params: Promise<{ seri: string }> }) {
  const s = autonicsKatalogSeries((await params).seri);
  if (!s) notFound();
  const label = seriesLabel(s);
  const url = `${KATALOG_PATH}/${s.slug}`;
  const tableId = `kodlar-${s.slug}`;
  const faq = [
    {
      q: `${label} ürünlerini AOM'dan alabilir miyim?`,
      a: `Evet. Bu sayfadaki ${s.codes.length} sipariş kodunun her biri için AOM'dan teklif isteyebilirsiniz. Kodun yanındaki e-posta veya WhatsApp bağlantısıyla talebinizi iletin; fiyat ve teslim süresini size bildirelim.`,
    },
    {
      q: `${label} fiyatı neden sayfada yazmıyor?`,
      a: "Bu kodlar Autonics'in 2022 fiyat listesine dayanır ve o fiyatlar güncel değildir. Güncel fiyat ve stok durumu için teklif isteyin.",
    },
    {
      q: "Listedeki her model hâlâ üretiliyor mu?",
      a: "Bazı modeller 2022'den sonra üretimden kalkmış olabilir. Teklif talebinizde bunu kontrol eder, gerekirse güncel muadilini öneririz.",
    },
  ];
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${label} sipariş kodları`,
      url: `${SITE}${url}`,
      inLanguage: "tr-TR",
      isPartOf: { "@id": `${SITE}/#org` },
      about: { "@type": "Brand", name: "Autonics" },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: s.codes.length,
        itemListElement: s.codes.slice(0, 200).map(([code, desc], i) => ({
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": "Product",
            name: `Autonics ${code}`,
            mpn: code,
            sku: code,
            brand: { "@type": "Brand", name: "Autonics" },
            description: desc || undefined,
            url: `${SITE}${url}#${codeAnchor(code)}`,
          },
        })),
      },
    },
    faqJsonLd(faq),
    breadcrumbJsonLd([
      { name: "Ana sayfa", path: "/" },
      { name: "Mağaza", path: "/magaza" },
      { name: "Autonics sipariş kodları", path: KATALOG_PATH },
      { name: label, path: url },
    ]),
  ];
  const idx = AUTONICS_KATALOG_SERIES.findIndex((x) => x.slug === s.slug);
  const near = AUTONICS_KATALOG_SERIES.slice(Math.max(0, idx - 6), idx + 7).filter((x) => x.slug !== s.slug);
  return (
    <section className="container section" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav aria-label="Konum" className="store-crumbs">
        <Link href="/">Ana sayfa</Link> <span aria-hidden="true">/</span> <Link href="/magaza">Mağaza</Link> <span aria-hidden="true">/</span>{" "}
        <Link href={KATALOG_PATH}>Autonics sipariş kodları</Link> <span aria-hidden="true">/</span> <span>{s.slug === "diger" ? "Diğer" : s.key}</span>
      </nav>
      <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 820 }}>
        <div className="eyebrow">Autonics</div>
        <h1 style={{ fontWeight: 800, fontSize: 36, lineHeight: 1.08 }}>{label} sipariş kodları</h1>
        <p style={{ margin: 0, color: "var(--ink-muted)" }}>
          Bu sayfada {label.toLocaleLowerCase("tr-TR")} için {s.codes.length} sipariş kodu listelenir. Aradığınız kodu aşağıdaki listede bulup yanındaki
          bağlantıdan e-posta veya WhatsApp ile teklif isteyebilirsiniz. AOM, Autonics ürünlerini Ankara&apos;dan Türkiye geneline tedarik eder.
        </p>
        <p style={{ margin: 0, color: "var(--ink-muted)" }}>{REGION_LINE}</p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h2 className="h2" style={{ fontSize: 24 }}>
          {s.codes.length} sipariş kodu
        </h2>
        {s.codes.length > 20 && <CodeFilter tableId={tableId} total={s.codes.length} />}
        <div style={{ overflowX: "auto" }}>
          <table id={tableId} className="spec-table series-table dpu-table enc-table">
            <thead>
              <tr>
                <th scope="col">Sipariş kodu</th>
                <th scope="col">Açıklama</th>
                <th scope="col">Fiyat</th>
                <th scope="col">Teklif</th>
              </tr>
            </thead>
            <tbody>
              {s.codes.map(([code, desc]) => {
                const subject = encodeURIComponent(`Teklif talebi: Autonics ${code}`);
                const wa = encodeURIComponent(`Merhaba, Autonics ${code} için teklif almak istiyorum.`);
                return (
                  <tr key={code} id={codeAnchor(code)}>
                    <th scope="row">{code}</th>
                    <td>{desc}</td>
                    <td>Teklif isteyin</td>
                    <td className="dpu-actions">
                      <a href={`mailto:${ORG.email}?subject=${subject}`}>E-posta</a> ·{" "}
                      <a href={`https://wa.me/${WA}?text=${wa}`} target="_blank" rel="noopener noreferrer">
                        WhatsApp
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="caption" style={{ margin: 0 }}>
          Kodlar ve kısa açıklamalar Autonics&apos;in 2022 Türkiye fiyat listesinden alınmıştır. Fiyatlar güncel olmadığı için gösterilmez; bazı modeller
          üretimden kalkmış olabilir. Güncel fiyat, stok ve muadil bilgisi için teklif isteyin.
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 820 }}>
        <h2 className="h2" style={{ fontSize: 24 }}>Sık sorulan sorular</h2>
        {faq.map((f) => (
          <div key={f.q}>
            <h3 style={{ fontSize: 17, fontWeight: 700, margin: "0 0 4px" }}>{f.q}</h3>
            <p style={{ margin: 0, color: "var(--ink-muted)" }}>{f.a}</p>
          </div>
        ))}
      </div>

      {near.length > 0 && (
        <nav aria-label="Diğer Autonics serileri" className="store-nav">
          <span className="store-nav-cat" style={{ minWidth: 0 }}>Diğer seriler:</span>
          {near.map((o) => (
            <Link key={o.slug} href={`${KATALOG_PATH}/${o.slug}`} className="store-chip">
              {o.slug === "diger" ? "Diğer" : o.key} <span>{o.codes.length}</span>
            </Link>
          ))}
          <Link href={KATALOG_PATH} className="store-chip">
            Tümü
          </Link>
        </nav>
      )}
    </section>
  );
}
