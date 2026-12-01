// İlan alanları için ortak etiketler ve biçimlendirme.

export const CONDITIONS = {
  new_unused: "Kullanılmamış / kutusunda",
  refurbished: "Yenilenmiş",
  tested_working: "Test edildi, çalışır",
  untested: "Test edilmedi",
  for_parts: "Arızalı / parça için",
} as const;

export type Condition = keyof typeof CONDITIONS;

/** Kuruş → "12.345,00 TL" */
export function formatPrice(kurus: number | null | undefined): string {
  if (kurus == null) return "Fiyat girilmedi";
  return (kurus / 100).toLocaleString("tr-TR", { style: "currency", currency: "TRY" });
}

export const CURRENCIES = { TRY: "TL", USD: "USD", EUR: "EUR" } as const;
export type Currency = keyof typeof CURRENCIES;

/** 17000, "USD" → "$170,00" */
export function formatMoney(cents: number, currency: Currency): string {
  return (cents / 100).toLocaleString("tr-TR", { style: "currency", currency });
}

/** Kur bilgisi: "TCMB 01.12.2026 döviz satış kuru: 50,8380 TL" */
export function rateText(rate: number, date: string): string {
  const [y, m, d] = date.split("-");
  return `TCMB ${d}.${m}.${y} döviz satış kuru: ${Number(rate).toLocaleString("tr-TR", { minimumFractionDigits: 4 })} TL`;
}

/** "12.345,50", "12345.50" veya "12.500" → kuruş/sent; boş → null */
export function parsePrice(raw: string): number | null | "invalid" {
  const s = raw.replace(/\s|TL|USD|EUR|[₺$€]/gi, "");
  if (!s) return null;
  const dotsAreThousands = s.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(s);
  const n = Number(dotsAreThousands ? s.replace(/\./g, "").replace(",", ".") : s);
  if (!Number.isFinite(n) || Math.round(n * 100) <= 0) return "invalid";
  return Math.round(n * 100);
}

export type PriceFields = { price_currency: Currency; price_kurus: number | null; price_fx_cents: number | null };

/** Form fiyatı → veritabanı sütunları. Fiyat boşsa ilan "Teklif isteyin" olur (para birimi TRY'ye döner). */
export function priceFields(raw: string, currency: string): PriceFields | "invalid" {
  const amount = parsePrice(raw);
  if (amount === "invalid" || !Object.hasOwn(CURRENCIES, currency)) return "invalid";
  if (amount === null || currency === "TRY") return { price_currency: "TRY", price_kurus: amount, price_fx_cents: null };
  return { price_currency: currency as Currency, price_kurus: null, price_fx_cents: amount };
}

/** Form alanında gösterilecek tutar. */
export function priceInput(p: PriceFields): string {
  const v = p.price_currency === "TRY" ? p.price_kurus : p.price_fx_cents;
  return v != null ? (v / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2 }) : "";
}

export const HAS_PRICE = "price_kurus.not.is.null,price_fx_cents.not.is.null";

/** KDV hariç kuruş → KDV dahil kuruş (veritabanındaki create_order ile aynı yuvarlama). */
export function grossKurus(netKurus: number, vatRate: number): number {
  return Math.round((netKurus * (100 + vatRate)) / 100);
}

export const ORDER_STATUS: Record<string, string> = {
  awaiting_payment: "Ödeme bekleniyor",
  paid: "Ödendi",
  preparing: "Hazırlanıyor",
  shipped: "Kargoda",
  delivered: "Teslim edildi",
  completed: "Tamamlandı",
  return_requested: "İade talebi",
  returned: "İade edildi",
  cancelled: "İptal",
};

export const RETURN_REASONS: Record<string, string> = {
  cayma: "Cayma hakkı (fikrimi değiştirdim)",
  calismiyor: "Ürün çalışmıyor",
  ilanla_uyusmuyor: "İlandaki bilgiyle uyuşmuyor",
  hasarli: "Hasarlı geldi",
  diger: "Diğer",
};
