"use client";

// 3D simülasyonlu slider kartları (27-12-2026). Kartta döngülü sessiz video oynar; tıklanınca
// etkileşimli three.js sahnesi tam ekran pencerede (iframe) açılır. Sahneler ve videolar
// public/simulasyon/ altındadır, dışarıdan hiçbir kaynak yüklemez.
// Kullanım: HeroSlider.tsx ve LocaleHeroSlider.tsx.

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n/locales";

export type SimulasyonAdi = "otomasyon" | "kaynak" | "pres" | "yazilim" | "scada" | "tristor" | "cnc" | "laboratuvar" | "gaz" | "steril" | "biyo" | "makine" | "dolum";

const SIMULASYON: Record<SimulasyonAdi, { klasor: string; konum: string }> = {
  otomasyon: { klasor: "/simulasyon/endustriyel-otomasyon", konum: "50% 50%" },
  kaynak: { klasor: "/simulasyon/robotik-kaynak", konum: "50% 50%" },
  pres: { klasor: "/simulasyon/pres-hatti", konum: "50% 50%" },
  yazilim: { klasor: "/simulasyon/yazilim", konum: "50% 50%" },
  scada: { klasor: "/simulasyon/scada", konum: "50% 50%" },
  tristor: { klasor: "/simulasyon/guc-kontrol-panosu", konum: "50% 50%" },
  cnc: { klasor: "/simulasyon/cnc-isleme-merkezi", konum: "50% 50%" },
  laboratuvar: { klasor: "/simulasyon/laboratuvar-cihazlari", konum: "50% 50%" },
  gaz: { klasor: "/simulasyon/gaz-jeneratorleri", konum: "50% 50%" },
  steril: { klasor: "/simulasyon/sterilizasyon-kabinleri", konum: "50% 50%" },
  biyo: { klasor: "/simulasyon/biyoguvenlik-kabinleri", konum: "50% 50%" },
  makine: { klasor: "/simulasyon/makine-otomasyonu", konum: "50% 50%" },
  dolum: { klasor: "/simulasyon/dolum-kolileme-hatti", konum: "50% 50%" },
};

const METIN: Record<"tr" | Locale, { ac: string; kapat: string }> = {
  tr: { ac: "3D inceleyin", kapat: "Kapat" },
  en: { ac: "Explore in 3D", kapat: "Close" },
  ru: { ac: "Смотреть в 3D", kapat: "Закрыть" },
  ar: { ac: "استكشف بتقنية 3D", kapat: "إغلاق" },
};

/** Konumlandırılmış (position: relative) bir görsel alanını doldurur. */
export function SimulasyonKart({
  ad,
  alt,
  baslik,
  sizes,
  dil = "tr",
  duraklat,
  onAc,
}: {
  ad: SimulasyonAdi;
  alt: string;
  baslik: string;
  sizes: string;
  dil?: "tr" | Locale;
  duraklat: boolean;
  onAc: () => void;
}) {
  const { klasor, konum } = SIMULASYON[ad];
  const video = useRef<HTMLVideoElement>(null);
  const [videoVar, setVideoVar] = useState(false);
  const [oynuyor, setOynuyor] = useState(false);

  // Video, sayfanın kendi yüklemesini yavaşlatmasın diye "load" olayından sonra istenir.
  // Hareketi azalt veya veri tasarrufu açıksa yalnızca kapak görseli kalır.
  useEffect(() => {
    const baglanti = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || baglanti?.saveData) return;
    const baslat = () => setVideoVar(true);
    if (document.readyState === "complete") {
      baslat();
      return;
    }
    window.addEventListener("load", baslat, { once: true });
    return () => window.removeEventListener("load", baslat);
  }, []);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (duraklat) v.pause();
    else v.play().catch(() => {}); // tarayıcı otomatik oynatmayı engellerse kapak görünür kalır
  }, [duraklat, videoVar]);

  return (
    <>
      <Image src={`${klasor}/kapak_27-12-2026.jpg`} alt={alt} fill sizes={sizes} style={{ objectFit: "cover", objectPosition: konum }} />
      {videoVar && (
        <video
          ref={video}
          className="sim-video"
          src={`${klasor}/kart_27-12-2026.mp4`}
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          onPlaying={() => setOynuyor(true)}
          style={{ objectPosition: konum, opacity: oynuyor ? 1 : 0 }}
        />
      )}
      <button type="button" className="sim-ac" onClick={onAc} aria-haspopup="dialog" aria-label={`${baslik}: ${METIN[dil].ac}`}>
        <span className="sim-ac-etiket">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 2l9 5v10l-9 5-9-5V7l9-5zM3 7l9 5 9-5M12 12v10" />
          </svg>
          {METIN[dil].ac}
        </span>
      </button>
    </>
  );
}

/** Etkileşimli sahnenin penceresi. Yalnızca açıkken render edilir; kapanınca sahne bellekten çıkar. */
export function SimulasyonPencere({ ad, baslik, dil = "tr", onKapat }: { ad: SimulasyonAdi; baslik: string; dil?: "tr" | Locale; onKapat: () => void }) {
  const pencere = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = pencere.current;
    if (!d) return;
    const oncekiOdak = document.activeElement as HTMLElement | null;
    d.showModal();
    const kaydirma = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = kaydirma;
      d.close();
      oncekiOdak?.focus();
    };
  }, []);

  // Sahnelerin arayüzü Türkçe: diğer dillerde "#kart" ile düğme ve etiketler gizlenir,
  // sahne yine sürüklenerek döndürülebilir.
  const adres = `${SIMULASYON[ad].klasor}/sahne_27-12-2026.html${dil === "tr" ? "" : "#kart"}`;

  return (
    <dialog
      ref={pencere}
      className="sim-pencere"
      aria-label={baslik}
      onCancel={(e) => {
        e.preventDefault();
        onKapat();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onKapat();
      }}
    >
      <div className="sim-pencere-ic">
        <div className="sim-pencere-ust">
          <strong>{baslik}</strong>
          <button type="button" onClick={onKapat}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
            {METIN[dil].kapat}
          </button>
        </div>
        <iframe
          src={adres}
          title={baslik}
          // Odak sahnenin içindeyken de Esc pencereyi kapatsın (aynı alan adı)
          onLoad={(e) =>
            e.currentTarget.contentWindow?.addEventListener("keydown", (k) => {
              if (k.key === "Escape") onKapat();
            })
          }
        />
      </div>
    </dialog>
  );
}
