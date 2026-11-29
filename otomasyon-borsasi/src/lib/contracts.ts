// Ön bilgilendirme formu ve mesafeli satış sözleşmesi metinleri.
// TASLAK: Hukuki danışman onayından önce yer tutucu niteliğindedir; kesin metin onaydan sonra buraya konacak.
import { formatPrice } from "@/lib/listing";
import type { CartGroup } from "@/lib/cart-view";

type SellerInfo = { id: string; legal_name: string; address: string; city: string; phone: string; email: string; mersis_no: string | null };

function itemsText(groups: CartGroup[], sellers: Map<string, SellerInfo>) {
  return groups.map((g) => {
    const s = sellers.get(g.seller_id);
    const lines = g.items.map((i) => `  - ${i.model} (${i.title}) × ${i.qty} adet: ${formatPrice(i.lineGross)} (KDV dahil)`).join("\n");
    return `SATICI: ${s?.legal_name ?? g.seller}\n  Adres: ${s ? `${s.address}, ${s.city}` : "-"}\n  Telefon: ${s?.phone ?? "-"} · E-posta: ${s?.email ?? "-"}${s?.mersis_no ? ` · MERSİS: ${s.mersis_no}` : ""}\n${lines}\n  Ara toplam: ${formatPrice(g.subtotal)}`;
  }).join("\n\n");
}

export function preinfoText(groups: CartGroup[], sellers: Map<string, SellerInfo>, total: number) {
  return `ÖN BİLGİLENDİRME FORMU (TASLAK)

1. Satıcı bilgileri ve ürünler
${itemsText(groups, sellers)}

2. Toplam bedel: ${formatPrice(total)} (tüm vergiler dahil). Kargo ücreti ilan fiyatına dahildir.
3. Ödeme: Kredi/banka kartı ile, lisanslı ödeme kuruluşu üzerinden. Bedel, ürün teslim alındıktan sonra satıcıya aktarılır.
4. Teslimat: Ürünler satıcı tarafından en geç 30 gün içinde kargoya verilir; kargo takip numarası sipariş sayfanızda görünür.
5. Ürünlerin niteliği: Ürünler ikinci eldir. Her ilanda durum sınıfı (ör. "Test edildi, çalışır", "Test edilmedi") belirtilmiştir.
6. Cayma hakkı: Tüketici sıfatıyla alım yapıyorsanız, teslimden itibaren 14 gün içinde gerekçe göstermeden cayma hakkınız vardır.
   Talebinizi sipariş sayfanızdan iletebilirsiniz. Firma adına (ticari amaçla) yapılan alımlarda cayma hakkı uygulanmaz; satış koşulları geçerlidir.
7. Ayıplı ürün: Ürün ilandaki durumla uyuşmuyorsa iade/itiraz talebi açabilirsiniz; inceleme sonuçlanana kadar ödeme satıcıya aktarılmaz.
8. Şikâyet ve başvuru: Sipariş sayfasından veya platform iletişim kanallarından; uyuşmazlıklarda Tüketici Hakem Heyetleri ve Tüketici Mahkemeleri yetkilidir.
9. Aracı hizmet sağlayıcı: Otomasyon Borsası, satıcılar ile alıcılar arasında aracılık yapar; satış sözleşmesinin tarafı satıcıdır.`;
}

export function contractText(groups: CartGroup[], sellers: Map<string, SellerInfo>, total: number) {
  return `MESAFELİ SATIŞ SÖZLEŞMESİ (TASLAK)

Taraflar: Aşağıda bilgileri yazılı satıcı(lar) ile siparişi veren alıcı.
Konu: Alıcının Otomasyon Borsası üzerinden elektronik ortamda sipariş verdiği, aşağıda nitelikleri ve satış fiyatı belirtilen ikinci el ürünlerin satışı ve teslimi.

${itemsText(groups, sellers)}

Toplam bedel: ${formatPrice(total)} (KDV dahil).

Alıcı, ön bilgilendirme formunu okuduğunu, ürünlerin ikinci el olduğunu ve ilanlardaki durum bilgilerini kabul ettiğini beyan eder.
Satıcı, ürünü ilandaki niteliklere uygun, sağlam ambalajla ve en geç 30 gün içinde teslim etmeyi kabul eder.
Cayma, iade ve ayıplı mal hükümleri ön bilgilendirme formunda yazılı olduğu gibidir.
Bu sözleşme sipariş onayı ile kurulur ve alıcının hesabında saklanır.`;
}
