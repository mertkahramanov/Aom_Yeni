"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { readCart, writeCart } from "@/lib/cart";

export type CheckoutState = { error?: string };
const t = (v: FormDataEntryValue | null) => String(v ?? "").trim();

export async function placeOrder(_: CheckoutState, form: FormData): Promise<CheckoutState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/giris?sonra=/odeme");

  const cart = await readCart();
  if (cart.length === 0) return { error: "Sepetiniz boş." };

  // Kur/fiyat onaydan sonra değiştiyse veritabanı siparişi reddeder
  const expected = Number(t(form.get("expected_total")));
  if (!Number.isInteger(expected) || expected <= 0) return { error: "Sayfayı yenileyip tekrar deneyin." };

  const kurumsal = t(form.get("invoice_type")) === "kurumsal";
  const { data, error } = await supabase.rpc("create_order", {
    items: cart.map((l) => ({ listing_id: l.id, qty: l.qty })),
    invoice_type: kurumsal ? "kurumsal" : "bireysel",
    invoice_name: t(form.get(kurumsal ? "company_name" : "ship_name")),
    invoice_tax_office: kurumsal ? t(form.get("tax_office")) : "",
    invoice_tax_number: kurumsal ? t(form.get("tax_number")).replace(/\D/g, "") : "",
    ship_name: t(form.get("ship_name")),
    ship_phone: t(form.get("ship_phone")),
    ship_address: t(form.get("ship_address")),
    ship_city: t(form.get("ship_city")),
    preinfo_ok: form.get("preinfo") === "on",
    contract_ok: form.get("contract") === "on",
    expected_total_kurus: expected,
  });
  if (error) return { error: error.message };

  await writeCart([]);
  redirect(`/hesap/siparisler/${data}`);
}
