/** Online sipariş verilemeyen ilanlar (fiyatsız ya da ödeme henüz açık değil) için teklif kutusu: WhatsApp, telefon, e-posta (satıcının ilan sayfasında yayınlanan bilgileri). */
export default function QuoteBox({ model, slug, phone, email, priced = false }: { priced?: boolean; model: string; slug: string; phone: string; email: string }) {
  const url = `https://otomasyonborsasi.com/ilan/${slug}`;
  const msg = `Merhaba, Otomasyon Borsası'ndaki ${model} ilanı için fiyat teklifi rica ediyorum. ${url}`;
  const digits = phone.replace(/\D/g, "");
  const wa = digits.length >= 10 ? `https://wa.me/${digits.startsWith("0") ? "9" + digits : digits}?text=${encodeURIComponent(msg)}` : null;
  const mail = `mailto:${email}?subject=${encodeURIComponent(`Fiyat teklifi: ${model}`)}&body=${encodeURIComponent(msg)}`;

  return (
    <div className="quote-box">
      <p><b>{priced ? "Online ödeme henüz kapalı; sipariş için satıcıyla görüşün." : "Bu ürünün fiyatı için satıcıdan teklif isteyin."}</b> Fiyat ve durum bilgisi genelde aynı gün iletilir.</p>
      <div className="row-actions">
        {wa && <a className="button btn-green" href={wa} target="_blank" rel="noopener noreferrer">WhatsApp ile teklif iste</a>}
        <a className="button" href={mail}>E-posta ile teklif iste</a>
        {digits && <a href={`tel:+${digits.startsWith("0") ? "9" + digits : digits}`}>{phone}</a>}
      </div>
    </div>
  );
}
