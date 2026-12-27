// Pirometreler – temassız sıcaklık sensörleri (27-12-2026, Mert talebi: "Evet, hazırla"). Fiyatsız: teklif alınır.
// KAYNAKLAR (uydurma veri yok; kaynakta olmayan değer yazılmadı):
// - Calex PyroCouple: üretici sayfası (aşağıdaki CALEX_URL) ve üretici veri sayfası Issue i, Aralık 2024.
//   Görsel: Calex ürün sayfasındaki üretici fotoğrafı (seri görseli).
//   HT aralığı (0–500 °C) 2:1 optikte listelenmediği için PC21HT eklenmedi.
// - Teknosens: üretici sitesine erişilemedi; veriler iki satıcının yayımladığı tablolardan
//   (teknotherm.com.tr/urun/ts10-serisi, .../teknosens-ts20-serisi-pirometreler, termokupl.com.tr/ts10-k-pirometre).
//   Bunlar rakip satıcı olduğundan sayfada bağlantı verilmez. İki kaynağın çeliştiği akım tüketimi
//   (50 / 100 mA) ve tabloda olmayan modele özel TS10 çıkışı sayfaya yazılmadı. [TEYİT: Teknosens]
//   Orijinal fotoğraf için izin yok; magaza.ts otomatik olarak AOM küre görselini atar.
import type { Product } from "./magaza";

export const PIROMETRE_CATEGORY = "Pirometreler – Temassız Sıcaklık Sensörleri";
const KIND = "Temassız Sıcaklık Sensörü (Pirometre)";
const NAME = "Pirometre";
const KEYWORDS = ["pirometre", "temassız sıcaklık sensörü", "infrared sıcaklık sensörü", "kızılötesi sıcaklık sensörü", "temassız termokupl", "endüstriyel pirometre"];

// ---- Calex PyroCouple ----
const CALEX_URL = "https://www.calex.co.uk/product/temperature-measurement/infrared-temperature-sensors/pyrocouple/";
const OPTICS: Record<string, { text: string; use: string }> = {
  "21": { text: "2:1", use: "2:1 geniş görüş açısı, sensörün hedefe yakın takıldığı ve hedefin büyük olduğu yerler içindir." },
  "151": { text: "15:1", use: "15:1 optik, orta mesafeden ölçüm için genel amaçlı seçenektir." },
  "301": { text: "30:1", use: "30:1 dar görüş açısı, daha uzaktan veya daha küçük hedefte ölçüm içindir." },
  CF: { text: "yakın odak", use: "Yakın odaklı optik 100 mm mesafede 5 mm'lik noktayı ölçer; küçük parçalar içindir." },
};
const RANGES: Record<string, string> = { LT: "-20…100 °C", MT: "0…250 °C", HT: "0…500 °C" };
const OUTPUTS = "-0: 4–20 mA (2 telli), -1: 0–50 mV, -3: J tipi termokupl, -4: K tipi termokupl";

const calexProducts: Product[] = (
  [
    ["21", "LT"], ["21", "MT"],
    ["151", "LT"], ["151", "MT"], ["151", "HT"],
    ["301", "LT"], ["301", "MT"], ["301", "HT"],
    ["CF", "LT"], ["CF", "MT"], ["CF", "HT"],
  ] as const
).map(([o, r]) => {
  const model = `PC${o}${r}`;
  const optic = OPTICS[o];
  const range = RANGES[r];
  return {
    slug: `calex-pyrocouple-${model.toLowerCase()}`,
    brand: "Calex",
    model,
    name: NAME,
    category: PIROMETRE_CATEGORY,
    summary: `Calex PyroCouple ${model}: ${range}, ${optic.text} optik, 4–20 mA, mV veya J/K tipi termokupl çıkışlı temassız sıcaklık sensörü.`,
    image: { src: "/magaza/calex-pyrocouple_27-12-2026.jpg", alt: `Calex PyroCouple ${model} pirometre, paslanmaz çelik gövdeli temassız sıcaklık sensörü` },
    imageNote: "Görsel PyroCouple serisine aittir.",
    specs: [
      { label: "Ölçüm aralığı", value: range },
      { label: "Optik", value: o === "CF" ? "Yakın odak: 100 mm mesafede Ø5 mm" : `${optic.text} (mesafe : nokta çapı)` },
      { label: "Sipariş kodları (çıkışa göre)", value: `${model}-0: 4–20 mA (2 telli); ${model}-1: 0–50 mV; ${model}-3: J tipi termokupl; ${model}-4: K tipi termokupl` },
      { label: "Sensör gövde sıcaklığı çıkışı", value: "4–20 mA (-1, -3 ve -4 çıkışlı modellerde)" },
      { label: "Doğruluk", value: "Okumanın ±%1'i veya ±1 °C (büyük olan)" },
      { label: "Tekrarlanabilirlik", value: "Okumanın ±%0,5'i veya ±0,5 °C (büyük olan)" },
      { label: "Emisivite", value: "0,95 sabit" },
      { label: "Tepki süresi (%90)", value: "240 ms" },
      { label: "Spektral aralık", value: "8–14 µm" },
      { label: "Besleme", value: "24 VDC (en fazla 28 VDC)" },
      { label: "Gövde", value: "Paslanmaz çelik 316, Ø18 × 103 mm, M16 × 1 mm diş" },
      { label: "Koruma sınıfı", value: "IP65" },
      { label: "Ortam sıcaklığı", value: "0…70 °C" },
      { label: "Kablo", value: "1 m standart, siparişte 30 m'ye kadar" },
      { label: "Ağırlık", value: "95 g (kablo dahil)" },
      { label: "Aksesuarlar", value: "Hava/su soğutma ceketi, hava üflemeli koruyucu, lazer hedefleme aparatı, sabit ve ayarlı montaj braketi" },
    ],
    source: { label: "Calex ürün sayfası", url: CALEX_URL },
    specNote: "Teknik veriler Calex ürün sayfası ve veri sayfasından alınmıştır.",
    series: "Calex PyroCouple",
    kindLabel: KIND,
    seriesIntro:
      "Calex PyroCouple, parlak olmayan yüzeylerin sıcaklığını dokunmadan ölçen, sabit montajlı kızılötesi sensör serisidir. J veya K tipi termokupl çıkışı sayesinde termokupl girişli mevcut sıcaklık kontrol cihazına bağlanabilir; 4–20 mA ve 0–50 mV çıkışları da vardır.",
    groupTitle: "Calex PyroCouple",
    groupOrder: 1,
    bodySize: range,
    bodyLabel: "Ölçüm aralığı",
    option: optic.text,
    optionLabel: "Optik",
    seoTitle: `Calex ${model} Pirometre ${range.replace("…", "/")}`,
    metaDescription: `${range} temassız sıcaklık sensörü; ${optic.text} optik; 4–20 mA, 0–50 mV, J/K termokupl çıkışı; IP65.`,
    seoText: [
      `Calex ${model}, ${range} aralığında yüzey sıcaklığını temas etmeden ölçer. ${optic.use} Hedefin, ölçüm noktasının en az iki katı büyüklükte olması önerilir.`,
      `Sipariş kodunun sonundaki rakam çıkışı belirler (${OUTPUTS}). Örneğin ${model}-4, K tipi termokupl gibi sinyal verir ve K tipi girişli sıcaklık kontrol cihazına bağlanabilir. Kodun sonuna eklenen WJ, soğutma ceketi anlamına gelir.`,
      "Emisivite 0,95 sabittir: kâğıt, kalın plastik, kauçuk, gıda, asfalt ve boyalı yüzeyler için uygundur. Parlak, boyasız metal için uygun değildir. Vücut ısısı ölçümü için tasarlanmamıştır.",
    ],
    altCodes: ["0", "1", "3", "4"].map((n) => `${model}-${n}`),
    keywords: [`Calex ${model}`, `${model}-0`, `${model}-1`, `${model}-3`, `${model}-4`, "Calex PyroCouple", "termokupl çıkışlı pirometre", ...KEYWORDS],
  };
});

// ---- Teknosens TS10 ve TS20 ----
const TEKNOSENS_NOTE =
  "Teknik veriler Teknosens ürünleri için yayımlanmış satıcı tablolarından derlenmiştir; çıkış tipi ve tam sipariş kodu teklif aşamasında teyit edilir.";
const COMMON = [
  { label: "Sıcaklık çözünürlüğü", value: "0,1 °C" },
  { label: "Depolama sıcaklığı", value: "-20…80 °C" },
  { label: "Bağıl nem", value: "%10–95, yoğuşmasız" },
];

type T10 = { model: string; acc: string; rep: string; em: string; signal: boolean; ip: string; amb: string; weight: string; use: string; alias: string[] };
const TS10: T10[] = [
  { model: "TS10V", acc: "±%1 veya ±1,5 °C", rep: "±(%0,3 + 1 °C)", em: "0,1–1,0 ayarlanabilir", signal: true, ip: "IP65 (NEMA-4)", amb: "0…70 °C", weight: "150 g (2 m kablolu)", use: "Emisivitesi ayarlanabildiği için farklı yüzey malzemelerinde kullanılabilir.", alias: ["TS10-V"] },
  { model: "TS10K", acc: "±%1 veya ±1,5 °C", rep: "±(%0,3 + 1 °C)", em: "0,1–1,0 ayarlanabilir", signal: true, ip: "IP65 (NEMA-4)", amb: "0…70 °C", weight: "150 g (2 m kablolu)", use: "Emisivitesi ayarlanabildiği için farklı yüzey malzemelerinde kullanılabilir.", alias: ["TS10-K"] },
  { model: "TS10 MINI", acc: "±%1,5 veya ±1,5 °C", rep: "±(%0,3 + 1 °C)", em: "0,95 sabit", signal: false, ip: "IP66", amb: "0…70 °C", weight: "210 g", use: "Kompakt gövdesiyle dar alanlar için tasarlanmıştır; emisivitesi 0,95 sabittir.", alias: ["TS10 Mini", "TS10MİNİ"] },
  { model: "TS10LT", acc: "±%1,5 veya ±1,5 °C", rep: "±(%0,5 + 1 °C)", em: "0,1–1,0 ayarlanabilir", signal: true, ip: "IP66", amb: "-10…70 °C", weight: "170 g (2 m kablolu)", use: "Çalışma ortamı -10 °C'ye kadar inebilir ve gövdesi IP66 korumalıdır.", alias: ["TS10-LT"] },
];
const ts10Products: Product[] = TS10.map((t) => ({
  slug: `teknosens-${t.model.toLowerCase().replace(/ /g, "-")}`,
  brand: "Teknosens",
  model: t.model,
  name: NAME,
  category: PIROMETRE_CATEGORY,
  summary: `Teknosens ${t.model}: 0…500 °C, 15:1 optik, 150 ms tepki süreli temassız sıcaklık sensörü.`,
  specs: [
    { label: "Ölçüm aralığı", value: "0…500 °C" },
    { label: "Optik çözünürlük", value: "15:1" },
    { label: "Spektral aralık", value: "8–14 µm" },
    { label: "Doğruluk", value: t.acc },
    { label: "Tekrarlanabilirlik", value: t.rep },
    { label: "Tepki süresi (%95)", value: "150 ms" },
    { label: "Emisivite", value: t.em },
    ...(t.signal ? [{ label: "Sinyal işleme", value: "Maksimum, minimum, ortalama" }] : []),
    { label: "TS10 serisi çıkış seçenekleri", value: "0–5 V, 4–20 mA, K tipi termokupl; RS485 (Modbus RTU)" },
    { label: "Koruma sınıfı", value: t.ip },
    { label: "Ortam sıcaklığı", value: t.amb },
    ...COMMON,
    { label: "Ağırlık", value: t.weight },
  ],
  specNote: TEKNOSENS_NOTE,
  series: "Teknosens TS10",
  kindLabel: KIND,
  seriesIntro:
    "Teknosens TS10, 0–500 °C aralığında temassız ölçüm yapan sabit montajlı pirometre serisidir. Seride 0–5 V, 4–20 mA ve K tipi termokupl çıkış seçenekleri ile RS485 haberleşme bulunur.",
  groupTitle: "Teknosens TS10",
  groupOrder: 2,
  bodySize: "0…500 °C",
  bodyLabel: "Ölçüm aralığı",
  option: t.em,
  optionLabel: "Emisivite",
  seoTitle: `Teknosens ${t.model} Pirometre 0/500 °C`,
  metaDescription: "0–500 °C temassız sıcaklık sensörü; 15:1 optik; 150 ms tepki süresi; 8–14 µm.",
  seoText: [
    `Teknosens ${t.model}, 0–500 °C aralığında yüzey sıcaklığını temas etmeden ölçen sabit montajlı bir pirometredir. ${t.use}`,
    "TS10 serisinde 0–5 V, 4–20 mA ve K tipi termokupl çıkış seçenekleri vardır. Kontrol cihazınızın veya PLC'nizin giriş tipini yazın, uygun çıkışlı modeli birlikte belirleyelim.",
  ],
  altCodes: t.alias,
  keywords: [`Teknosens ${t.model}`, ...t.alias, "Teknosens pirometre", "Teknosens TS10", ...KEYWORDS],
}));

const TS20 = [
  { model: "TS20N", range: "100…600 °C", spectral: "2,3 µm", optic: "60:1", alias: "TS20-N" },
  { model: "TS20G", range: "300…1300 °C", spectral: "1,6 µm", optic: "150:1", alias: "TS20-G" },
  { model: "TS20S", range: "600…1600 °C", spectral: "1 µm", optic: "150:1", alias: "TS20-S" },
];
const ts20Products: Product[] = TS20.map((t) => ({
  slug: `teknosens-${t.model.toLowerCase()}`,
  brand: "Teknosens",
  model: t.model,
  name: NAME,
  category: PIROMETRE_CATEGORY,
  summary: `Teknosens ${t.model}: ${t.range}, ${t.optic} optik, 5 ms tepki süreli, 4–20 mA ve RS485 çıkışlı pirometre.`,
  specs: [
    { label: "Ölçüm aralığı", value: t.range },
    { label: "Optik çözünürlük", value: t.optic },
    { label: "Spektral aralık", value: t.spectral },
    { label: "Doğruluk", value: "±(okumanın %0,5'i + 2 °C)" },
    { label: "Tekrarlanabilirlik", value: "±(okumanın %0,3'ü + 1 °C)" },
    { label: "Tepki süresi (%95)", value: "5 ms" },
    { label: "Emisivite", value: "0,1–1,0 (PC yazılımıyla ayarlanır)" },
    { label: "Sinyal işleme", value: "Maksimum, minimum, ortalama" },
    { label: "Analog çıkış", value: "4–20 mA" },
    { label: "Dijital çıkış", value: "RS485 (2 telli)" },
    { label: "Besleme", value: "24 VDC" },
    { label: "Koruma sınıfı", value: "IP65 (NEMA-4)" },
    { label: "Ortam sıcaklığı", value: "0…70 °C" },
    ...COMMON,
    { label: "Kablo", value: "2 m standart; 5 m ve 10 m seçenekli" },
    { label: "Ağırlık", value: "280 g" },
  ],
  specNote: TEKNOSENS_NOTE,
  series: "Teknosens TS20",
  kindLabel: KIND,
  seriesIntro:
    "Teknosens TS20, 100–1600 °C arasını üç modelle kapsayan, 5 ms tepki süreli yüksek sıcaklık pirometre serisidir. Çıkışlar 4–20 mA ve RS485'tir.",
  groupTitle: "Teknosens TS20",
  groupOrder: 3,
  bodySize: t.range,
  bodyLabel: "Ölçüm aralığı",
  option: t.optic,
  optionLabel: "Optik",
  seoTitle: `Teknosens ${t.model} Pirometre ${t.range.replace("…", "/")}`,
  metaDescription: `${t.range} temassız sıcaklık sensörü; ${t.optic} optik; 5 ms; 4–20 mA ve RS485 çıkış.`,
  seoText: [
    `Teknosens ${t.model}, ${t.range} aralığında çalışan sabit montajlı bir pirometredir. ${t.spectral} dalga boyunda ölçer ve 5 ms tepki süresiyle hareketli, hızlı ısınan parçaları izleyebilir.`,
    "4–20 mA çıkışı PLC'ye veya 4–20 mA girişli sıcaklık kontrol cihazına bağlanır. Emisivite yüzey malzemesine göre PC yazılımıyla ayarlanır.",
  ],
  altCodes: [t.alias],
  keywords: [`Teknosens ${t.model}`, t.alias, "Teknosens pirometre", "Teknosens TS20", "yüksek sıcaklık pirometresi", ...KEYWORDS],
}));

export const pirometreProducts: Product[] = [...calexProducts, ...ts10Products, ...ts20Products];

export const PIROMETRE_CATEGORY_INFO = {
  seoTitle: "Pirometre – Temassız Sıcaklık Sensörü | Ankara",
  description:
    "Sabit montajlı pirometreler: Calex PyroCouple ve Teknosens TS10, TS20. -20…1600 °C; 4–20 mA, RS485 ve termokupl çıkışlı modeller. Ankara merkezli AOM'dan Türkiye geneline teklif.",
  intro: [
    "Pirometre, yüzeyin yaydığı kızılötesi ışınımdan sıcaklığı temas etmeden ölçer. Hareketli, ulaşılması zor veya dokunulmaması gereken parçalarda termokuplun yerine kullanılır.",
    "Calex PyroCouple -20…500 °C arasında, J/K tipi termokupl çıkışı seçeneğiyle mevcut termokupl girişli kontrol cihazlarına bağlanır. Teknosens TS10 0–500 °C, TS20 ise 100–1600 °C arasını kapsar.",
    "Doğru model için dört bilgi yeterlidir: sıcaklık aralığı, yüzey malzemesi, hedefe mesafe ve hedefin boyutu. Bunları yazın, uygun pirometreyi ve sıcaklık kontrol cihazını birlikte seçelim.",
  ],
  keywords: [...KEYWORDS, "pirometre fiyat", "termokupl çıkışlı pirometre", "4-20 mA pirometre", "Calex PyroCouple", "Teknosens TS10", "Teknosens TS20", "pirometre Ankara"],
  related: [
    { href: "/magaza/kategori/sicaklik-kontrol-cihazlari", label: "Sıcaklık kontrol cihazları" },
    { href: "/magaza/kategori/tristorlu-guc-kontrol", label: "Tristörlü güç kontrol üniteleri" },
  ],
  faq: [
    {
      q: "Temassız termokupl diye bir ürün var mı?",
      a: "Termokupl temasla ölçer; temassız ölçüm yapan cihazın adı pirometredir. \"Temassız termokupl\" denince genellikle termokupl çıkışlı pirometre kastedilir: sıcaklığı uzaktan ölçer, J veya K tipi termokupl sinyali verir.",
    },
    {
      q: "Pirometreyi mevcut sıcaklık kontrol cihazıma bağlayabilir miyim?",
      a: "Evet, çıkış ile cihazın girişi uyuşuyorsa. K tipi girişli cihaza K tipi termokupl çıkışlı pirometre (ör. Calex PC151HT-4), 4–20 mA girişli cihaza veya PLC'ye 4–20 mA çıkışlı pirometre bağlanır.",
    },
    {
      q: "Parlak metal yüzeyde hangi pirometre kullanılır?",
      a: "Parlak metalin emisivitesi düşüktür; 0,95 sabit emisiviteli modeller burada hatalı okur. Emisivitesi ayarlanabilen, kısa dalga boylu modeller (ör. TS20 serisi) tercih edilir; uygunluk malzemeye ve sıcaklığa göre değerlendirilmelidir.",
    },
    {
      q: "15:1 veya 150:1 optik ne demek?",
      a: "Mesafenin ölçülen nokta çapına oranıdır. 15:1 optik 1.500 mm mesafede yaklaşık 100 mm'lik bir alanı ölçer. Hedefin ölçüm noktasından büyük olması gerekir; oran büyüdükçe daha uzaktan veya daha küçük hedefte ölçüm yapılabilir.",
    },
  ],
};
