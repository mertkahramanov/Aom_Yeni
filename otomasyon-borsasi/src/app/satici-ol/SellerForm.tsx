"use client";

import { useActionState } from "react";
import { applySeller, type ApplyState } from "./actions";

export default function SellerForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState<ApplyState, FormData>(applySeller, {});

  if (state.ok) {
    return <p className="notice">Başvurunuz alındı. İnceleme sonucunu e-posta ile bildireceğiz.</p>;
  }

  return (
    <form action={action} className="form">
      <fieldset>
        <legend>İşletme</legend>
        <label>İşletme türü
          <select name="kind" required defaultValue="">
            <option value="" disabled>Seçin</option>
            <option value="sirket">Şirket (Ltd., A.Ş.)</option>
            <option value="sahis">Şahıs işletmesi</option>
          </select>
        </label>
        <label>Unvan<input name="legal_name" required /></label>
        <label>Vitrinde görünecek ad<input name="display_name" required /></label>
        <label>Vergi dairesi<input name="tax_office" required /></label>
        <label>Vergi no / TCKN<input name="tax_number" required inputMode="numeric" /></label>
        <label>MERSİS no (şirketler)<input name="mersis_no" inputMode="numeric" /></label>
        <label>KEP adresi<input name="kep_address" type="email" /></label>
      </fieldset>
      <fieldset>
        <legend>İletişim ve ödeme</legend>
        <label>Adres<textarea name="address" required rows={3} /></label>
        <label>Şehir<input name="city" required /></label>
        <label>Telefon<input name="phone" required type="tel" /></label>
        <label>E-posta<input name="email" required type="email" defaultValue={email} /></label>
        <label>IBAN (işletme adına)<input name="iban" required placeholder="TR.." /></label>
      </fieldset>
      <fieldset>
        <legend>Onaylar</legend>
        <p className="muted">Vergi levhası ve imza sirküleri, başvurunuz incelenirken e-posta ile istenecek.</p>
        <label className="check"><input type="checkbox" name="etbis" required /> ETBİS kaydımız var veya yayından önce yapacağız.</label>
        <label className="check"><input type="checkbox" name="terms" required /> Satıcı çerçeve sözleşmesini okudum ve kabul ediyorum.</label>
      </fieldset>
      {state.error && <p className="error">{state.error}</p>}
      <button type="submit" className="btn-green" disabled={pending}>{pending ? "Gönderiliyor…" : "Başvuruyu gönder"}</button>
    </form>
  );
}
