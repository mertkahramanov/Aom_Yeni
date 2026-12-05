import { fullName, priceInfo, type Product } from "@/data/magaza";
import { REGION_LINE } from "@/lib/seo";

// Ürün sayfası arama sonucu başlığı ve açıklaması (05-12-2026).
// Search Console (Haziran–Aralık 2026): en çok gösterim alan 1.000 aramanın 657'si ürün kodu, ama bu aramalar
// ~%1,6 tıklanıyor. Amaç: kodu en başta göstermek ve tıklatan somut bilgiyi (fiyat, stok adedi, teslim) eklemek.
// Yalnızca üründe gerçekten olan bilgi yazılır; uydurma vaat ("1 saatte teklif" vb.) yok.
// Not: kök layout başlığa " | AOM" ekler (title.template).

const TITLE_MAX = 58; // " | AOM" ile birlikte Google'ın ~60-65 karakterlik sınırına sığsın

const shortCategory = (c: string) => c.replace(/^2\. El · /, "");

function stockText(p: Product): string | null {
  if (p.used?.qty) return `Stokta ${p.used.qty} adet`;
  if (p.leadTime?.startsWith("Stokta")) return "Stokta";
  return null;
}

export function productTitle(p: Product): string {
  const name = fullName(p).trim() || p.name || p.category;
  if (p.used) {
    // ör. "EMAS E251518 Buton – 2. El, Stokta 8 Adet"
    const base = `${name} ${shortCategory(p.category).split(/[ ,]/)[0]}`.trim();
    const tail = p.used.qty ? ` – 2. El, Stokta ${p.used.qty} Adet` : " – 2. El";
    return (base + tail).length <= TITLE_MAX ? base + tail : `${name}${tail}`;
  }
  const t = p.seoTitle?.trim() || (p.name && !name.includes(p.name) ? `${name} ${p.name}` : name);
  // Kısa başlıklara arama niyeti kelimesi ekle (insanlar kodu "fiyat" kelimesiyle arıyor).
  const suffix = p.price ? " Fiyatı" : " Fiyat Teklifi";
  return t.length + suffix.length <= TITLE_MAX ? t + suffix : t;
}

export function productDescription(p: Product): string {
  const pr = priceInfo(p);
  const name = fullName(p).trim() || p.name || p.category;
  // Ürün adı kodu zaten içeriyorsa tekrar etme (ör. "EMAS E251518 kontak bloğu").
  const label = p.name && p.name.toLocaleUpperCase("tr-TR").includes(name.toLocaleUpperCase("tr-TR")) ? p.name : `${name}${p.name ? ` ${p.name}` : ""}`;
  // Google ~155 karakterden sonrasını keser: tıklatan somut bilgi (fiyat, stok, durum) en başta.
  const facts: string[] = [];
  if (pr) facts.push(`${pr.net} + KDV`);
  if (p.used) facts.push("2. el");
  const stock = stockText(p);
  if (stock) facts.push(stock);
  else if (p.leadTime) facts.push(`teslim ${p.leadTime}`);
  if (p.used?.condition) facts.push(p.used.condition.toLocaleLowerCase("tr-TR"));
  const head = `${label}${facts.length ? ` – ${facts.join(", ")}` : ""}.`;
  const cta = pr ? " Sipariş ve teklif için hemen yazın." : " Fiyat ve teslim için hemen teklif isteyin.";
  const extra = p.metaDescription && !p.metaDescription.startsWith(label) ? ` ${p.metaDescription}` : "";
  return `${head}${cta}${extra} ${REGION_LINE}`.replace(/\s+/g, " ").replace(/\.\./g, ".").trim();
}
