import Link from "next/link";
import HeroSlider from "@/components/HeroSlider";

const STEPS = [
  ["Onaylı satıcı", "Her satıcının vergi ve kimlik bilgileri yayından önce kontrol edilir."],
  ["Gerçek durum bilgisi", "Her ilanda durum sınıfı, test bilgisi ve gerçek fotoğraf bulunur."],
  ["Güvenli ödeme", "Kartla ödersiniz; para ürün teslim alınana kadar satıcıya geçmez."],
];

export default function Home() {
  return (
    <>
      <HeroSlider />
      <section className="hero">
        <h1>İkinci el endüstriyel otomasyon ürünleri</h1>
        <p>PLC, servo, inverter, sensör, pnömatik ve yedek parça. Model koduyla arayın, sepete ekleyin, kartla ödeyin.</p>
        <form action="/ara" className="hero-search">
          <input name="q" placeholder="Model kodu yazın" aria-label="Model kodu" />
          <button type="submit">Ara</button>
        </form>
      </section>
      <section className="features">
        {STEPS.map(([t, d]) => (
          <div key={t}>
            <h2>{t}</h2>
            <p>{d}</p>
          </div>
        ))}
      </section>
      <section className="cta">
        <h2>Elinizde kullanılmayan otomasyon ürünü mü var?</h2>
        <p>İlan vermek ücretsiz; yalnız satış olunca komisyon alınır.</p>
        <Link href="/satici-ol" className="button btn-green">Satıcı başvurusu yap</Link>
      </section>
    </>
  );
}
