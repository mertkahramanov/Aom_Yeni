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
