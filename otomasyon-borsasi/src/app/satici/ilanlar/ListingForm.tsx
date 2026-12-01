"use client";

import { useActionState } from "react";
import { CONDITIONS, CURRENCIES } from "@/lib/listing";
import { saveListing, type ListingFormState } from "./actions";

export type ListingValues = {
  id?: string; model?: string; title?: string; category_id?: number; brand_id?: number | null; condition?: string;
  description?: string; test_note?: string | null; warranty_days?: number; price?: string; price_currency?: string; stock_qty?: number; ships_from_city?: string | null;
};
type Opt = { id: number; name: string };

export default function ListingForm({ values, categories, brands }: { values: ListingValues; categories: Opt[]; brands: Opt[] }) {
  const [state, action, pending] = useActionState<ListingFormState, FormData>(saveListing, {});
  return (
    <form action={action} className="form">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <fieldset>
        <legend>Ürün</legend>
        <label>Marka
          <select name="brand_id" defaultValue={values.brand_id ?? ""}>
            <option value="">Markasız / listede yok</option>
            {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <label>Model / üretici kodu<input name="model" required defaultValue={values.model} placeholder="ör. 6ES7 214-1AG40-0XB0" /></label>
        <label>Başlık<input name="title" required defaultValue={values.title} placeholder="ör. Siemens S7-1200 CPU 1214C, DC/DC/DC" /></label>
        <label>Kategori
          <select name="category_id" required defaultValue={values.category_id ?? ""}>
            <option value="" disabled>Seçin</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>Açıklama<textarea name="description" rows={4} defaultValue={values.description} placeholder="Ürünün geçmişi, eksik parça, kozmetik durum, kutu/aksesuar…" /></label>
      </fieldset>
      <fieldset>
        <legend>Durum</legend>
        <label>Durum sınıfı
          <select name="condition" required defaultValue={values.condition ?? ""}>
            <option value="" disabled>Seçin</option>
            {Object.entries(CONDITIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label>Test notu<input name="test_note" defaultValue={values.test_note ?? ""} placeholder="ör. Test edildi, 25.11.2026, I/O'lar çalışıyor" /></label>
        <label>Satıcı garantisi (gün, yoksa 0)<input name="warranty_days" type="number" min={0} defaultValue={values.warranty_days ?? 0} /></label>
      </fieldset>
      <fieldset>
        <legend>Satış</legend>
        <label>Fiyat (KDV hariç)<input name="price" inputMode="decimal" defaultValue={values.price} placeholder="ör. 12.500,00" /></label>
        <label>Para birimi
          <select name="currency" defaultValue={values.price_currency ?? "TRY"}>
            {Object.entries(CURRENCIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <p className="muted small">USD/EUR fiyatlar sitede günlük TCMB döviz satış kuruyla TL olarak gösterilir.</p>
        <label>Stok (adet)<input name="stock" type="number" min={1} required defaultValue={values.stock_qty ?? 1} /></label>
        <label>Gönderim şehri<input name="city" defaultValue={values.ships_from_city ?? ""} placeholder="Boş bırakılırsa satıcı şehri" /></label>
      </fieldset>
      {state.error && <p className="error">{state.error}</p>}
      <div className="row-actions">
        <button type="submit" name="intent" value="draft" disabled={pending}>Taslak kaydet</button>
        <button type="submit" name="intent" value="publish" className="btn-green" disabled={pending}>Kaydet ve yayına gönder</button>
      </div>
      <p className="muted small">İlk 10 ilanınız yayına çıkmadan önce admin tarafından kontrol edilir. Fotoğrafları kaydettikten sonra ekleyebilirsiniz.</p>
    </form>
  );
}
