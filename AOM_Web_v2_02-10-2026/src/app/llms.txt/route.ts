import { ORG, SITE } from "@/lib/seo";
import { AUTONICS_KATALOG_SERIES, AUTONICS_KATALOG_TOTAL } from "@/data/autonics-katalog-2022";

// llms.txt (04-12-2026): yapay zekâ asistanları (ChatGPT, Perplexity, Gemini, Claude vb.) için sitenin
// kısa, düz metin özeti ve en önemli sayfaların listesi (https://llmstxt.org biçimi).
export const dynamic = "force-static";

export function GET() {
  const lines = [
    "# AOM – Angora Endüstriyel Makine",
    "",
    `> ${ORG.legalName.replace(/\.$/, "")}. Ankara merkezli endüstriyel otomasyon firması: makine otomasyonu, PLC/SCADA, robotik kaynak, pres güvenliği, CNC tezgâh retrofit, tristörlü güç kontrol ve endüstriyel otomasyon ürünleri tedariki. Türkiye geneline satış ve teklif.`,
    "",
    `İletişim: ${ORG.telephone}, ${ORG.email}. Adres: ${ORG.street}, ${ORG.district}/${ORG.city}.`,
    "Ürün sayfalarındaki her sipariş kodu için e-posta veya WhatsApp ile teklif istenebilir. Fiyatlar KDV hariçtir; fiyatı yazmayan ürünler için teklif istenir.",
    "",
    "## Hizmetler",
    `- [Otomasyon](${SITE}/otomasyon): makine ve tesis otomasyonu`,
    `- [PLC ve SCADA](${SITE}/plc-scada)`,
    `- [Robotik kaynak](${SITE}/robotik-kaynak)`,
    `- [Pres güvenliği](${SITE}/pres-guvenligi)`,
    `- [CNC tezgâh](${SITE}/cnc-tezgah)`,
    `- [Tristörlü güç kontrol](${SITE}/tristorlu-guc-kontrol)`,
    `- [Teşvik ve hibe danışmanlığı](${SITE}/tesvik-danismanligi): özel makine projelerinin KOSGEB, TÜBİTAK, yatırım teşvik ve TKDK programlarına uygun hazırlanması ve imalatı`,
    "",
    "## Mağaza ve sipariş kodu listeleri",
    `- [Mağaza](${SITE}/magaza): kategori, marka ve seri bazında ürünler`,
    `- [Autonics sipariş kodları](${SITE}/magaza/autonics-kodlari): diğer listelerde olmayan ${AUTONICS_KATALOG_TOTAL} Autonics kodu, ${AUTONICS_KATALOG_SERIES.length} seri`,
    `- [Autonics DPU güç kontrol kodları](${SITE}/magaza/dpu-kodlari)`,
    `- [Autonics enkoder kodları](${SITE}/magaza/enkoder-kodlari)`,
    `- [Autonics kontrol cihazı kodları](${SITE}/magaza/kontrol-kodlari)`,
    `- [Autonics yakınlık sensörü kodları](${SITE}/magaza/yakinlik-sensoru-kodlari)`,
    `- [Autonics fotoelektrik sensör kodları](${SITE}/magaza/fotoelektrik-sensor-kodlari)`,
    `- [Autonics basınç sensörü kodları](${SITE}/magaza/basinc-sensoru-kodlari)`,
    `- [Autonics step motor kodları](${SITE}/magaza/step-motor-kodlari)`,
    `- [Pirometreler, temassız sıcaklık sensörleri](${SITE}/magaza/kategori/pirometreler-temassiz-sicaklik-sensorleri): Calex PyroCouple, Teknosens TS10 ve TS20; 4–20 mA, RS485 ve termokupl çıkışlı`,
    `- [Yaskawa AC sürücü kodları](${SITE}/magaza/ac-surucu-genel-kodlari)`,
    `- [Yaskawa Sigma-7 servo motor kodları](${SITE}/magaza/servo-sigma7-motor-kodlari)`,
    `- [Yaskawa marka sayfası](${SITE}/magaza/marka/yaskawa)`,
    "",
    "## Diğer diller",
    `- [English](${SITE}/en), [Русский](${SITE}/ru), [العربية](${SITE}/ar)`,
    "",
    "## Optional",
    `- [Site haritası](${SITE}/sitemap.xml)`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
