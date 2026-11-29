"use client";

import { useActionState, useState } from "react";
import { signIn, signUp, type AuthState } from "./actions";

export default function AuthForms({ next }: { next: string }) {
  const [mode, setMode] = useState<"giris" | "kayit">("giris");
  const [inState, inAction, inPending] = useActionState<AuthState, FormData>(signIn, {});
  const [upState, upAction, upPending] = useActionState<AuthState, FormData>(signUp, {});

  return (
    <div className="narrow">
      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={mode === "giris"} className={mode === "giris" ? "active" : ""} onClick={() => setMode("giris")}>Giriş yap</button>
        <button type="button" role="tab" aria-selected={mode === "kayit"} className={mode === "kayit" ? "active" : ""} onClick={() => setMode("kayit")}>Hesap oluştur</button>
      </div>

      {mode === "giris" ? (
        <form action={inAction} className="form">
          <input type="hidden" name="sonra" value={next} />
          <fieldset>
            <label>E-posta<input name="email" type="email" autoComplete="email" required /></label>
            <label>Şifre<input name="password" type="password" autoComplete="current-password" required /></label>
          </fieldset>
          {inState.error && <p className="error">{inState.error}</p>}
          <button type="submit" disabled={inPending}>{inPending ? "Giriş yapılıyor…" : "Giriş yap"}</button>
        </form>
      ) : (
        <form action={upAction} className="form">
          <input type="hidden" name="sonra" value={next} />
          <fieldset>
            <label>Ad soyad<input name="full_name" autoComplete="name" required /></label>
            <label>E-posta<input name="email" type="email" autoComplete="email" required /></label>
            <label>Şifre (en az 8 karakter)<input name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
            <label className="check"><input type="checkbox" name="kvkk" required /> <span><a href="/kvkk" target="_blank">KVKK aydınlatma metnini</a> okudum.</span></label>
          </fieldset>
          {upState.error && <p className="error">{upState.error}</p>}
          {upState.info && <p className="notice">{upState.info}</p>}
          <button type="submit" disabled={upPending}>{upPending ? "Oluşturuluyor…" : "Hesap oluştur"}</button>
        </form>
      )}
    </div>
  );
}
