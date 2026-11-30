/** Menüdeki ana gruplar. Her grup veritabanındaki kategorilerden (slug) oluşur. */
export type CategoryGroup = { slug: string; name: string; categories: [slug: string, name: string][] };

export const GROUPS: CategoryGroup[] = [
  { slug: "salt", name: "Şalt", categories: [
    ["salt-urunleri", "Şalt ürünleri"], ["sigortalar", "Sigortalar"], ["roleler-ve-role-soketleri", "Röleler ve röle soketleri"],
    ["butonlar-anahtarlar-ve-sinyal-lambalari", "Butonlar, anahtarlar ve sinyal lambaları"] ] },
  { slug: "otomasyon", name: "Otomasyon", categories: [
    ["plc-ve-plc-modulleri", "PLC ve PLC modülleri"], ["operator-panelleri-ekranlar-ve-kontrol-cihazlari", "Operatör panelleri ve kontrol cihazları"],
    ["sensorler-ve-enkoderler", "Sensörler ve enkoderler"], ["endustriyel-haberlesme", "Endüstriyel haberleşme"] ] },
  { slug: "hareket-kontrol", name: "Hareket Kontrol", categories: [
    ["servo-motorlar-ve-suruculer", "Servo motorlar ve sürücüler"], ["hiz-kontrol-cihazlari-inverter", "Hız kontrol cihazları (inverter)"],
    ["motorlar-ve-reduktorler", "Motorlar ve redüktörler"], ["rulmanlar-ve-lineer-hareket", "Rulmanlar ve lineer hareket"],
    ["guc-aktarma-kasnak-ve-disli", "Güç aktarma: kasnak ve dişli"], ["konveyor-ve-mekanik-parcalar", "Konveyör ve mekanik parçalar"] ] },
  { slug: "pnomatik", name: "Pnömatik", categories: [["pnomatik-ve-vakum", "Pnömatik ve vakum"]] },
  { slug: "hidrolik", name: "Hidrolik", categories: [["hidrolik", "Hidrolik"]] },
  { slug: "pano-klemens", name: "Pano ve Klemens", categories: [
    ["terminal-bloklar-ve-klemensler", "Terminal bloklar ve klemensler"], ["guc-kaynaklari-ve-trafolar", "Güç kaynakları ve trafolar"], ["fanlar", "Fanlar"] ] },
];
