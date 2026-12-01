"use client";

import { useActionState, useState } from "react";
import { placeOrder, type CheckoutState } from "./actions";

export default function CheckoutForm({ preinfo, contract, totalText, total }: { total: number; preinfo: string; contract: string; totalText: string }) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrder, {});
  const [kurumsal, setKurumsal] = useState(false);

  return (
    <form action={action} className="form">
      <input type="hidden" name="expected_total" value={total} />
      <fieldset>
        <legend>Teslimat</legend>
        <label>Ad soyad<input name="ship_name" autoComplete="name" required /></label>
        <label>Telefon<input name="ship_phone" type="tel" autoComplete="tel" required /></label>
        <label>Adres<textarea name="ship_address" rows={3} autoComplete="street-address" required /></label>
        <label>Şehir<input name="ship_city" autoComplete="address-level1" required /></label>
      </fieldset>

      <fieldset>
        <legend>Fatura</legend>
        <label className="check"><input type="radio" name="invoice_type" value="bireysel" checked={!kurumsal} onChange={() => setKurumsal(false)} /> Bireysel (teslimat adına)</label>
        <label className="check"><input type="radio" name="invoice_type" value="kurumsal" checked={kurumsal} onChange={() => setKurumsal(true)} /> Kurumsal (firma adına)</label>
        {kurumsal && (
          <>
            <label>Firma unvanı<input name="company_name" required /></label>
            <label>Vergi dairesi<input name="tax_office" required /></label>
            <label>Vergi no<input name="tax_number" inputMode="numeric" required /></label>
          </>
        )}
      </fieldset>

      <fieldset>
        <legend>Sözleşmeler</legend>
        <details><summary>Ön bilgilendirme formu</summary><pre className="contract">{preinfo}</pre></details>
        <details><summary>Mesafeli satış sözleşmesi</summary><pre className="contract">{contract}</pre></details>
        <label className="check"><input type="checkbox" name="preinfo" required /> Ön bilgilendirme formunu okudum.</label>
        <label className="check"><input type="checkbox" name="contract" required /> Mesafeli satış sözleşmesini onaylıyorum.</label>
      </fieldset>

      {state.error && <p className="error">{state.error}</p>}
      <button type="submit" className="btn-green" disabled={pending}>{pending ? "Sipariş oluşturuluyor…" : `Siparişi onayla – ${totalText}`}</button>
    </form>
  );
}
