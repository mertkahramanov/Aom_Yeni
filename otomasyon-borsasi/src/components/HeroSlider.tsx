"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

// Fotoğraflar Unsplash'ten (ücretsiz Unsplash lisansı, ticari kullanım serbest). Unsplash CDN'inden boyutlandırılarak gösterilir.
// Kalıcı kullanımda AOM'un kendi depo/ürün fotoğraflarıyla değiştirilmesi önerilir.
const img = (base: string, w: number) => `${base}?auto=format&fit=crop&w=${w}&h=${Math.round(w / 3)}&q=70`;

type Slide = {
  base: string; alt: string; credit: string; creditUrl: string;
  title: string; text: string; cta: string; href: string; green?: boolean;
};

const SLIDES: Slide[] = [
  {
    base: "https://images.unsplash.com/photo-1716191299980-a6e8827ba10b",
    alt: "Fabrikada mavi endüstriyel robot kol",
    credit: "Homa Appliances", creditUrl: "https://unsplash.com/photos/blue-industrial-robot-arm-in-factory-sz1CHL7Pky0",
    title: "İkinci el endüstriyel otomasyon pazarı",
    text: "Onaylı satıcılardan PLC, servo, inverter, sensör ve yedek parça.",
    cta: "İlanlara göz at", href: "/ara",
  },
  {
    base: "https://images.unsplash.com/photo-1717386255773-a456c611dc4e",
    alt: "Endüstriyel makinede dokunmatik kontrol paneli",
    credit: "Homa Appliances", creditUrl: "https://unsplash.com/photos/industrial-manufacturing-machine-control-panel-_XDK4naBbgw",
    title: "Model koduyla saniyeler içinde bulun",
    text: "Aradığınız parçayı üretici koduyla arayın, stokta olanı hemen görün.",
    cta: "Parça ara", href: "/ara",
  },
  {
    base: "https://images.unsplash.com/photo-1780034766312-73825064806c",
    alt: "Kabloları ve modülleriyle açık endüstriyel elektrik panosu",
    credit: "Raymond Sime", creditUrl: "https://unsplash.com/photos/open-industrial-electrical-control-panel-with-wires-and-modules-NAchd3UmxXo",
    title: "Durumu belli, bilgisi açık",
    text: "Her ilanda durum sınıfı, test bilgisi ve satıcının yasal bilgileri yer alır.",
    cta: "Test edilmiş ürünler", href: "/ara?durum=tested_working",
  },
  {
    base: "https://images.unsplash.com/photo-1647427060118-4911c9821b82",
    alt: "Üretim hattında turuncu endüstriyel robotlar",
    credit: "Simon Kadula", creditUrl: "https://unsplash.com/photos/a-factory-filled-with-lots-of-orange-machines-8gr6bObQLOI",
    title: "Kartla güvenli ödeme",
    text: "Ödemeniz, ürün elinize ulaşana kadar satıcıya aktarılmaz.",
    cta: "Nasıl çalışır?", href: "/iade",
  },
  {
    base: "https://images.unsplash.com/photo-1496247749665-49cf5b1022e9",
    alt: "Büyük endüstriyel fabrika içi",
    credit: "Ant Rozetsky", creditUrl: "https://unsplash.com/photos/interior-of-large-industrial-factory-SLIFI67jv5k",
    title: "Atıl stoğunuzu nakde çevirin",
    text: "İlan vermek ücretsiz; yalnız satış olunca komisyon alınır.",
    cta: "Satıcı ol", href: "/satici-ol", green: true,
  },
];

const INTERVAL = 6000;

export default function HeroSlider() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const n = SLIDES.length;
  const go = useCallback((k: number) => setI(((k % n) + n) % n), [n]);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => go(i + 1), INTERVAL);
    return () => clearTimeout(t);
  }, [i, paused, go]);

  return (
    <section
      className="hero-slider"
      aria-roledescription="carousel"
      aria-label="Öne çıkanlar"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") go(i - 1); if (e.key === "ArrowRight") go(i + 1); }}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
        touchX.current = null;
      }}
    >
      {SLIDES.map((s, k) => (
        <div
          key={s.base}
          className={`slide${k === i ? " active" : ""}`}
          role="group"
          aria-roledescription="slide"
          aria-label={`${k + 1} / ${n}`}
          aria-hidden={k !== i}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- Unsplash CDN boyutlandırıyor; Vercel görsel işleme ücreti olmasın */}
          <img
            src={img(s.base, 1600)}
            srcSet={`${img(s.base, 800)} 800w, ${img(s.base, 1600)} 1600w, ${img(s.base, 2400)} 2400w`}
            sizes="100vw"
            alt={s.alt}
            loading={k === 0 ? "eager" : "lazy"}
            fetchPriority={k === 0 ? "high" : "auto"}
          />
          <div className="slide-text wrap">
            <h2>{s.title}</h2>
            <p>{s.text}</p>
            <Link href={s.href} className={`button${s.green ? " btn-green" : ""}`} tabIndex={k === i ? 0 : -1}>{s.cta}</Link>
          </div>
          <a className="slide-credit" href={`${s.creditUrl}?utm_source=otomasyon_borsasi&utm_medium=referral`} target="_blank" rel="noopener noreferrer" tabIndex={k === i ? 0 : -1}>
            Fotoğraf: {s.credit} / Unsplash
          </a>
        </div>
      ))}

      <button type="button" className="slide-nav prev" onClick={() => go(i - 1)} aria-label="Önceki">‹</button>
      <button type="button" className="slide-nav next" onClick={() => go(i + 1)} aria-label="Sonraki">›</button>
      <div className="slide-dots">
        {SLIDES.map((s, k) => (
          <button key={s.base} type="button" className={k === i ? "active" : ""} onClick={() => go(k)} aria-label={`${k + 1}. görsel`} aria-current={k === i} />
        ))}
      </div>
    </section>
  );
}
