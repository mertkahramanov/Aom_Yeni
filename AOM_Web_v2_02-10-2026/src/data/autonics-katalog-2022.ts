import raw from "./autonics-katalog-2022_04-12-2026.json";

// Autonics tamamlayıcı kod kataloğu (04-12-2026, Mert onayı: "Evet, fiyatsız ekle").
// Kaynak: Autonics Türkiye'nin 2022 fiyat listesi (AN_2021, 03-01-2022; 26.030 kalem). Sitede başka bir
// Autonics kod tablosunda geçmeyen 4.441 kod buraya alındı; ürün kodunun harf öneki (ör. PTE, TPS, ARIO)
// seri olarak kullanıldı, 3'ten az kodu olan önekler "Diğer" sayfasında toplandı.
// Fiyat GÖSTERİLMEZ: 2022 fiyatları güncel değil, her kod "Teklif isteyin" ile listelenir.
// Bazı modeller 2022'den sonra üretimden kalkmış olabilir; sayfalarda bu not açıkça yazılır.
// Kategori adı uydurulmadı: seri sayfaları yalnızca kodu ve fiyat listesindeki kısa açıklamayı gösterir.

export type AutonicsKatalogSeries = {
  key: string; // kod öneki (ör. "PTE") ya da "Diğer"
  slug: string; // URL parçası (ör. "pte")
  codes: [string, string][]; // [sipariş kodu, fiyat listesindeki açıklama (gerilim, ölçü vb.)]
};

const data = raw as unknown as { series: AutonicsKatalogSeries[] };

export const AUTONICS_KATALOG_SERIES: AutonicsKatalogSeries[] = data.series;
export const AUTONICS_KATALOG_TOTAL = AUTONICS_KATALOG_SERIES.reduce((n, s) => n + s.codes.length, 0);
export const autonicsKatalogSeries = (slug: string) => AUTONICS_KATALOG_SERIES.find((s) => s.slug === slug);

// Tablo satırının id'si / arama sonucundaki #çapa. Boşluk geçerli bir id karakteri olmadığından alt çizgiye çevrilir.
export const codeAnchor = (code: string) => code.replace(/\s+/g, "_");

export const seriesLabel = (s: AutonicsKatalogSeries) => (s.slug === "diger" ? "Diğer Autonics kodları" : `Autonics ${s.key} serisi`);

export const KATALOG_PATH = "/magaza/autonics-kodlari";
