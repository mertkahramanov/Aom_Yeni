import type { Metadata } from "next";
import Link from "next/link";
import TeklifForm from "@/components/TeklifForm";
import { breadcrumbJsonLd, faqJsonLd, hreflangAlternates, serviceJsonLd, SITE } from "@/lib/seo";

// Teşvik danışmanlığı sayfası (30-12-2026, Mert isteği). Yalnızca Türkçe: destekler Türkiye'deki
// işletmelere yönelik. Program bilgileri resmî metinlerden doğrulandı:
// - TÜBİTAK 1707 çağrı sayfası (tubitak.gov.tr)
// - KOSGEB Kapasite Geliştirme Yönergesi (11.09.2026), madde 1, 8, 13
// - KOSGEB KOBİ Teknoyatırım Uygulama Esasları (03.09.2026), madde 1, 30
// - 9903 sayılı Karar, yatırım teşvik sunumu (Şubat 2026)
// - TKDK IPARD III çağrı duyuruları (2026)
// Oran, üst limit ve çağrı tarihi bilerek yazılmadı: her çağrıda değişiyor.
// Onay veya hibe garantisi veren ifade EKLENMEMELİ; kararı ilgili kurum verir.
const url = `${SITE}/tesvik-danismanligi`;
const title = "Teşvik ve Hibe Danışmanlığı: Özel Makine Projeleri";
const description =
  "Özel makinenizi KOSGEB, TÜBİTAK ve yatırım teşviklerine uygun şekilde birlikte tasarlayıp üretelim. Teknik dosya, şartname ve imalat tek ekipten.";

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "teşvik danışmanlığı",
    "makine hibe desteği",
    "kosgeb makine desteği",
    "tübitak 1707",
    "özel makine imalatı",
    "yatırım teşvik belgesi makine",
  ],
  alternates: { canonical: url, languages: hreflangAlternates("/tesvik-danismanligi") },
  openGraph: { type: "website", locale: "tr_TR", url, siteName: "AOM", title, description },
};

const programs = [
  {
    title: "TÜBİTAK 1707: Siparişe dayalı Ar-Ge",
    fit: "Piyasada hazır karşılığı olmayan makine",
    text: "Siz müşteri kuruluş olarak ihtiyacı tanımlarsınız, KOBİ ölçeğindeki tedarikçi makineyi geliştirir. İki taraf iş birliği sözleşmesiyle birlikte başvurur; hibe tedarikçinin Ar-Ge giderine verilir, böylece projenin size düşen maliyeti azalır.",
  },
  {
    title: "KOSGEB Kapasite Geliştirme",
    fit: "Üretimini büyüten küçük ve orta ölçekli işletme",
    text: "Ölçek büyütme ve dijital dönüşüm yatırımlarını destekler. Proje süresinde alınan yeni makine, teçhizat ve kalıp giderleri kapsamdadır. Mikro işletmeler başvuramaz; imalatçılarda sanayi sicil belgesi aranır.",
  },
  {
    title: "KOSGEB KOBİ Teknoyatırım",
    fit: "Kendi teknolojik ürününü seri üretecek KOBİ",
    text: "Ar-Ge sonucu çıkan veya orta-yüksek ve yüksek teknoloji alanındaki ürünlerin üretim yatırımı içindir. Yerli malı belgeli makinelerde geri ödemesiz destek payı artar.",
  },
  {
    title: "Yatırım teşvik belgesi",
    fit: "Yeni tesis veya kapasite artışı",
    text: "Belge kapsamındaki makine ve teçhizatta KDV istisnası, ithal makinede gümrük vergisi muafiyeti gibi unsurlar içerir. Yatırımın konusuna ve bölgesine göre başka destekler eklenir.",
  },
  {
    title: "TKDK IPARD",
    fit: "Tarım ve gıda işleme yatırımı",
    text: "Tarımsal işletmelerin ve ürün işleme tesislerinin yeni makine ve ekipman alımlarına hibe verir. İkinci el makine desteklenmez.",
  },
];

const steps = [
  { title: "Ön görüşme", text: "Ne üretmek istediğinizi, işletme ölçeğinizi ve takviminizi dinleriz." },
  { title: "Program eşleştirme", text: "Projenize uyabilecek destekleri, şartları ve açık çağrılarıyla birlikte değerlendiririz." },
  { title: "Teknik dosya", text: "Makinenin şartnamesini, teknik çizimlerini, iş planını ve bütçe kırılımını hazırlarız." },
  { title: "Başvuru", text: "Başvuruyu işletmeniz yapar; teknik bölümlerde ve hakem sorularında yanınızda oluruz." },
  { title: "Tasarım ve imalat", text: "Makineyi onaylanan kapsama göre kendi atölyemizde üretir, devreye alırız." },
  { title: "Belge ve rapor", text: "Test kayıtlarını ve ödeme aşamasında istenen teknik belgeleri düzenleriz." },
];

const faqs = [
  {
    q: "Desteğin çıkacağını garanti ediyor musunuz?",
    a: "Hayır. Kararı her zaman ilgili kurum verir. Biz projenin program şartlarına uygun kurgulanmasını, teknik dosyanın eksiksiz olmasını ve makinenin onaylanan kapsama göre üretilmesini sağlarız.",
  },
  {
    q: "Makineyi sipariş ettikten sonra başvurabilir miyim?",
    a: "Çoğu programda proje süresi dışında kalan giderler desteklenmez. Bu yüzden sipariş vermeden ve ödeme yapmadan önce bizimle görüşmenizi öneririz.",
  },
  {
    q: "Hibe ile geri ödemeli destek arasındaki fark nedir?",
    a: "Hibe (geri ödemesiz destek) şartlar yerine getirildiğinde geri istenmez. Geri ödemeli destek ise belirli bir süre sonra kuruma iade edilir. Bazı programlar ikisini birlikte verir; bütçenizi buna göre planlarız.",
  },
  {
    q: "Hangi makineler için uygun?",
    a: "Katalogda karşılığı olmayan özel makineler, robotlu hücreler, dolum ve montaj hatları, test düzenekleri ve mevcut hattın otomasyonu gibi işler için birlikte değerlendirme yaparız.",
  },
  {
    q: "Destek tutarının tamamı peşin mi ödenir?",
    a: "Genellikle hayır. Programların çoğunda ödeme, gider yapılıp belgelendikten sonra gelir. Nakit akışınızı bu takvime göre baştan kurmak gerekir.",
  },
];

export default function TesvikDanismanligiPage() {
  const jsonLd = [
    serviceJsonLd({
      name: "AOM Teşvik ve Hibe Danışmanlığı",
      url,
      serviceType: "Özel makine projeleri için teşvik ve hibe danışmanlığı",
      description,
    }),
    breadcrumbJsonLd([
      { name: "Ana sayfa", path: "/" },
      { name: "Çözümler", path: "/#cozumler" },
      { name: "Teşvik danışmanlığı", path: "/tesvik-danismanligi" },
    ]),
    faqJsonLd(faqs),
  ];

  return (
    <section className="container hizmet-section" style={{ display: "flex", flexDirection: "column", gap: 56 }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav aria-label="Konum" className="store-crumbs">
        <Link href="/">Ana sayfa</Link> <span aria-hidden="true">/</span>{" "}
        <Link href="/#cozumler">Çözümler</Link> <span aria-hidden="true">/</span> <span>Teşvik danışmanlığı</span>
      </nav>

      <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 860 }}>
        <div className="eyebrow">Teşvik ve hibe danışmanlığı</div>
        <h1 style={{ fontWeight: 800, fontSize: 40, lineHeight: 1.08 }}>
          Makinenizi teşviklere uygun, birlikte üretelim
        </h1>
        <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: 16 }}>
          Özel ve niş işler için hazır makine bulunmaz; sıfırdan geliştirmek de ciddi bir yatırımdır. Projenizi
          uygun teşvik ve hibe programına göre birlikte kurgular, teknik dosyasını hazırlar ve makineyi kendi
          atölyemizde üretiriz. Böylece yatırımın yükünü yalnızca öz sermayenizle taşımazsınız.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <a href="#basvuru" className="btn btn-primary">Ön değerlendirme isteyin</a>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 860 }}>
          <h2 className="h2" style={{ fontSize: 26 }}>Hangi destek kime uygun?</h2>
          <p style={{ margin: 0, color: "var(--ink-muted)" }}>
            Oranlar, üst limitler ve başvuru tarihleri her çağrıda değişir. Güncel şartları ön görüşmede birlikte
            kontrol ederiz.
          </p>
        </div>
        <div className="grid-auto" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))" }}>
          {programs.map((p) => (
            <div key={p.title} className="card" style={{ padding: 22, display: "flex", flexDirection: "column", gap: 8 }}>
              <h3 style={{ fontSize: 18, fontWeight: 700 }}>{p.title}</h3>
              <strong style={{ fontSize: 14.5 }}>{p.fit}</strong>
              <p style={{ margin: 0, fontSize: 14.5, color: "var(--ink-muted)" }}>{p.text}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="process" style={{ borderRadius: 16, padding: "40px 32px", display: "flex", flexDirection: "column", gap: 32 }}>
        <h2 className="h2" style={{ fontSize: 26 }}>Fikirden çalışan makineye</h2>
        <ol className="steps">
          {steps.map((s, i) => (
            <li key={s.title}>
              <span className="num">{String(i + 1).padStart(2, "0")}</span>
              <strong style={{ fontSize: 16 }}>{s.title}</strong>
              <p style={{ margin: 0, fontSize: 14 }}>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 860 }}>
        <h2 className="h2" style={{ fontSize: 26 }}>Sıkça sorulan sorular</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {faqs.map((f) => (
            <div key={f.q} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <strong style={{ fontFamily: "var(--font-display)", fontSize: 16 }}>{f.q}</strong>
              <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: 15 }}>{f.a}</p>
            </div>
          ))}
        </div>
      </div>

      <div id="basvuru" className="card contact-card" style={{ maxWidth: 520, display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 20 }}>Projenizi birlikte değerlendirelim</div>
        <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: 15 }}>
          Üretmek istediğiniz makineyi, sektörünüzü ve yaklaşık çalışan sayınızı yazın; uygun olabilecek destekleri
          birlikte belirleyelim.
        </p>
        <a className="big" href="mailto:info@aomtechnology.tr">info@aomtechnology.tr</a>
        <a className="big" href="tel:+905466247514">+90 546 624 75 14</a>
        <TeklifForm formName="tesvik_page_form" itemName="Teşvik ve hibe danışmanlığı" embedded />
      </div>

      <p style={{ margin: 0, fontSize: 13, color: "var(--ink-muted)", maxWidth: 860 }}>
        Bu sayfa bilgilendirme amaçlıdır. Destek kararını ve tutarını ilgili kurum belirler. AOM; KOSGEB, TÜBİTAK, TKDK
        veya Sanayi ve Teknoloji Bakanlığı adına işlem yapmaz.
      </p>
    </section>
  );
}
