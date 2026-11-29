"use server";

import { createClient } from "@/lib/supabase/server";

export type ApplyState = { error?: string; ok?: boolean };

const digits = (v: FormDataEntryValue | null) => String(v ?? "").replace(/\D/g, "");
const text = (v: FormDataEntryValue | null) => String(v ?? "").trim();

function slugify(s: string) {
  return s.toLocaleLowerCase("tr-TR")
    .replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
}

/** TR IBAN: 26 karakter, mod-97 kontrolü. */
function validIban(raw: string) {
  const iban = raw.replace(/\s/g, "").toUpperCase();
  if (!/^TR\d{24}$/.test(iban)) return false;
  const moved = iban.slice(4) + iban.slice(0, 4);
  const numeric = moved.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let rem = 0;
  for (const ch of numeric) rem = (rem * 10 + Number(ch)) % 97;
  return rem === 1;
}

export async function applySeller(_: ApplyState, form: FormData): Promise<ApplyState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Başvuru için önce giriş yapın." };

  const kind = text(form.get("kind"));
  const taxNumber = digits(form.get("tax_number"));
  const iban = text(form.get("iban")).replace(/\s/g, "").toUpperCase();

  if (kind !== "sirket" && kind !== "sahis") return { error: "İşletme türünü seçin." };
  if (kind === "sirket" && taxNumber.length !== 10) return { error: "Şirketler için vergi numarası 10 haneli olmalı." };
  if (kind === "sahis" && taxNumber.length !== 10 && taxNumber.length !== 11) return { error: "Vergi no (10 hane) veya TCKN (11 hane) girin." };
  if (!validIban(iban)) return { error: "IBAN geçerli görünmüyor (TR ile başlayan 26 karakter)." };
  if (!form.get("etbis") || !form.get("terms")) return { error: "ETBİS beyanını ve satıcı sözleşmesini onaylayın." };

  const displayName = text(form.get("display_name"));
  const { error } = await supabase.from("sellers").insert({
    owner_id: user.id,
    slug: `${slugify(displayName) || "satici"}-${taxNumber.slice(-4)}`,
    kind,
    legal_name: text(form.get("legal_name")),
    display_name: displayName,
    tax_office: text(form.get("tax_office")),
    tax_number: taxNumber,
    mersis_no: digits(form.get("mersis_no")) || null,
    kep_address: text(form.get("kep_address")) || null,
    address: text(form.get("address")),
    city: text(form.get("city")),
    phone: text(form.get("phone")),
    email: text(form.get("email")),
    iban,
    etbis_declared: true,
    status: "pending",
  });

  if (error) {
    if (error.code === "23505") return { error: "Bu vergi numarasıyla zaten bir başvuru var." };
    return { error: "Başvuru kaydedilemedi. Lütfen tekrar deneyin." };
  }
  // Belge yükleme (vergi levhası, imza sirküleri) depolama alanı açılınca eklenecek.
  return { ok: true };
}
