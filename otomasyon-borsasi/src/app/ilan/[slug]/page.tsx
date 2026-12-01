import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CONDITIONS, formatMoney, formatPrice, grossKurus, rateText, type Condition, type Currency } from "@/lib/listing";
import { canOrder } from "@/lib/auth";
import { addToCart } from "@/app/sepet/actions";
import type { Photo } from "@/lib/photos";
import Gallery from "@/components/Gallery";
import QuoteBox from "@/components/QuoteBox";

type Listing = {
  id: string; slug: string; title: string; model: string; condition: Condition; price_kurus: number | null; vat_rate: number;
  stock_qty: number; warranty_days: number; brand: string | null; category: string; category_slug: string;
  seller_id: string; city: string | null; description: string; specs: { label: string; value: string }[]; test_note: string | null;
  price_currency: Currency; price_fx_cents: number | null; fx_rate: number | null; fx_date: string | null;
};
type Seller = {
  display_name: string; legal_name: string; kind: string; mersis_no: string | null; kep_address: string | null;
  address: string; city: string; phone: string; email: string; is_operator: boolean;
};

async function load(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("listings_public_v").select("*").eq("slug", slug).maybeSingle();
  if (!data) return null;
  const [{ data: seller }, { data: photos }] = await Promise.all([
    supabase.from("sellers_public_v").select("*").eq("id", data.seller_id).maybeSingle(),
    supabase.from("listing_photos").select("id, storage_path, is_stock_image, sort").eq("listing_id", data.id).order("is_stock_image").order("sort"),
  ]);
  return { listing: data as Listing, seller: seller as Seller | null, photos: (photos ?? []) as Photo[] };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const r = await load((await params).slug);
  if (!r) return { title: "İlan bulunamadı" };
  const l = r.listing;
  return {
    title: `${l.brand ? l.brand + " " : ""}${l.model} – 2. el`,
    description: `${l.title}. Durum: ${CONDITIONS[l.condition]}. ${l.price_kurus != null ? formatPrice(grossKurus(l.price_kurus, l.vat_rate)) + " (KDV dahil)" : l.price_fx_cents != null ? formatMoney(l.price_fx_cents, l.price_currency) + " + KDV" : "Fiyat için teklif isteyin"}.`,
  };
}

export default async function ListingPage({ params }: { params: Promise<{ slug: string }> }) {
  const r = await load((await params).slug);
  if (!r) notFound();
  const { listing: l, seller: s, photos } = r;
  const priced = l.price_kurus != null;
  const gross = priced ? grossKurus(l.price_kurus!, l.vat_rate) : null;
  const orderable = priced && (await canOrder());
  const specs = (l.specs ?? []).filter((x) => x.value);

  return (
    <article className="listing">
      <p className="muted"><Link href="/ara">İlanlar</Link> › <Link href={`/ara?kategori=${l.category_slug}`}>{l.category}</Link></p>
      <div className="listing-grid">
        <Gallery photos={photos} alt={`${l.brand ?? ""} ${l.model}`.trim()} />

        <div>
          <p className="muted">{l.brand ?? "Marka belirtilmemiş"}</p>
          <h1>{l.model}</h1>
          <p>{l.title}</p>
          <p><span className="badge">{CONDITIONS[l.condition]}</span></p>
          {l.test_note && <p className="muted">Test: {l.test_note}</p>}
          {priced ? (
            <>
              <p className="price big">{formatPrice(gross)} <span className="muted small">KDV dahil</span></p>
              <p className="muted small">KDV hariç {formatPrice(l.price_kurus)} · KDV %{l.vat_rate}</p>
              {l.price_fx_cents != null && l.fx_rate != null && l.fx_date && (
                <p className="muted small">İlan fiyatı <b>{formatMoney(l.price_fx_cents, l.price_currency)} + KDV</b> · {rateText(l.fx_rate, l.fx_date)}. TL tutarı kurla değişir, sipariş anında sabitlenir.</p>
              )}
            </>
          ) : l.price_fx_cents != null ? (
            <>
              <p className="price big">{formatMoney(l.price_fx_cents, l.price_currency)} <span className="muted small">+ KDV</span></p>
              <p className="muted small">Güncel kur alınamadığı için TL karşılığı şu an gösterilemiyor.</p>
            </>
          ) : (
            <p className="price big">Teklif isteyin</p>
          )}
          <p>{l.stock_qty > 0 ? `${l.stock_qty} adet stokta` : "Stokta yok"}{l.city ? ` · ${l.city} şehrinden gönderilir` : ""}</p>
          <p>{l.warranty_days > 0 ? `Satıcı garantisi: ${l.warranty_days} gün` : "Satıcı garantisi yok"} · İlandaki durumla uyuşmayan ürün için iade hakkı vardır.</p>

          {!orderable && s && <QuoteBox priced={priced || l.price_fx_cents != null} model={`${l.brand ?? ""} ${l.model}`.trim()} slug={l.slug} phone={s.phone} email={s.email} />}
          {orderable && l.stock_qty > 0 && (
            <form action={addToCart} className="buy">
              <input type="hidden" name="id" value={l.id} />
              <label>Adet <input name="qty" type="number" min={1} max={l.stock_qty} defaultValue={1} /></label>
              <button type="submit" className="btn-green">Sepete ekle</button>
            </form>
          )}
        </div>
      </div>

      {l.description && (
        <section>
          <h2>Açıklama</h2>
          <p className="pre">{l.description}</p>
        </section>
      )}

      {specs.length > 0 && (
        <section>
          <h2>Teknik özellikler</h2>
          <table className="table specs">
            <tbody>{specs.map((x) => <tr key={x.label}><th>{x.label}</th><td>{x.value}</td></tr>)}</tbody>
          </table>
          <p className="muted small">Değerler üretici kod açılımından alınmıştır; satın almadan önce model kodunu kontrol edin.</p>
        </section>
      )}

      {s && (
        <section className="seller-card">
          <h2>Satıcı bilgileri</h2>
          <p><b>{s.display_name}</b>{s.is_operator ? " (platform işletmecisi)" : ""}</p>
          <dl>
            <dt>Unvan</dt><dd>{s.legal_name}</dd>
            {s.mersis_no && (<><dt>MERSİS no</dt><dd>{s.mersis_no}</dd></>)}
            <dt>Adres</dt><dd>{s.address}, {s.city}</dd>
            <dt>Telefon</dt><dd>{s.phone}</dd>
            <dt>E-posta</dt><dd>{s.email}</dd>
            {s.kep_address && (<><dt>KEP</dt><dd>{s.kep_address}</dd></>)}
          </dl>
          <p className="muted small">Ürünü satan bu satıcıdır. Otomasyon Borsası aracı hizmet sağlayıcıdır. <Link href={`/bildir?ilan=${l.slug}`}>Bu ilanı bildir</Link></p>
        </section>
      )}
    </article>
  );
}
