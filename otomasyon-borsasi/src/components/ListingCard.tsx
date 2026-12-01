import Link from "next/link";
import { CONDITIONS, formatMoney, formatPrice, grossKurus, type Condition, type Currency } from "@/lib/listing";
import { photoUrl } from "@/lib/photos";
/* eslint-disable @next/next/no-img-element */

export type CardRow = {
  id: string; slug: string; title: string; model: string; condition: Condition; price_kurus: number | null; vat_rate: number;
  stock_qty: number; brand: string | null; category: string; seller: string; city: string | null; photo: string | null; photo_is_stock: boolean | null;
  price_currency: Currency; price_fx_cents: number | null;
};

export const CARD_COLUMNS = "id,slug,title,model,condition,price_kurus,vat_rate,stock_qty,brand,category,seller,city,photo,photo_is_stock,price_currency,price_fx_cents";

/** Arama ve ana sayfadaki ilan kartı. */
export default function ListingCard({ r }: { r: CardRow }) {
  return (
    <li className="card">
      <Link href={`/ilan/${r.slug}`}>
        <span className="card-photo">{r.photo ? <img src={photoUrl(r.photo)!} alt="" loading="lazy" /> : <span className="muted small">Fotoğraf yok</span>}{r.photo_is_stock && <span className="stock-label">Temsili</span>}</span>
        <span className="muted">{r.brand ?? "Marka belirtilmemiş"} · {r.category}</span>
        <strong>{r.model}</strong>
        <span>{r.title}</span>
        <span className="badge">{CONDITIONS[r.condition]}</span>
        <span className="price">{r.price_kurus != null ? <>{formatPrice(grossKurus(r.price_kurus, r.vat_rate))} <span className="muted small">KDV dahil</span></> : r.price_fx_cents != null ? <>{formatMoney(r.price_fx_cents, r.price_currency)} <span className="muted small">+ KDV</span></> : "Teklif isteyin"}</span>
        {r.price_kurus != null && r.price_fx_cents != null && <span className="muted small">{formatMoney(r.price_fx_cents, r.price_currency)} + KDV</span>}
        <span className="muted">{r.seller}{r.city ? ` · ${r.city}` : ""} · {r.stock_qty} adet</span>
      </Link>
    </li>
  );
}
