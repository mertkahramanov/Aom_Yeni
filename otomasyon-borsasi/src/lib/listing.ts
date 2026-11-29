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

export type ListingCard = {
  id: string;
  slug: string;
  title: string;
  model: string;
  brand: string | null;
  category: string;
  condition: Condition;
  price_kurus: number | null;
  stock_qty: number;
  seller: string;
  city: string | null;
  photo: string | null;
};
