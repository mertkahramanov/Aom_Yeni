"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isUuid, readCart, writeCart } from "@/lib/cart";
import { canOrder } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Sepete eklenebilir stok: fiyatı olmayan ("Teklif isteyin") ilan için 0. */
async function stockOf(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("listings_public_v").select("stock_qty, price_kurus").eq("id", id).maybeSingle();
  return data && data.price_kurus != null ? data.stock_qty : 0;
}

export async function addToCart(form: FormData) {
  const id = String(form.get("id") ?? "");
  const qty = Math.max(1, Number(form.get("qty")) || 1);
  if (!isUuid(id)) return;
  if (!(await canOrder())) redirect(`/sepet?hata=${encodeURIComponent("Online ödeme henüz açık değil. Ürün sayfasından satıcıya ulaşabilirsiniz.")}`);
  const stock = await stockOf(id);
  if (stock < 1) redirect(`/sepet?hata=${encodeURIComponent("Bu ürün sepete eklenemez: satışta değil ya da fiyatı için teklif isteniyor.")}`);
  const cart = await readCart();
  const line = cart.find((l) => l.id === id);
  if (line) line.qty = Math.min(stock, line.qty + qty);
  else cart.push({ id, qty: Math.min(stock, qty) });
  await writeCart(cart);
  redirect("/sepet");
}

export async function updateCartLine(form: FormData) {
  const id = String(form.get("id") ?? "");
  const qty = Number(form.get("qty"));
  if (!isUuid(id)) return;
  let cart = await readCart();
  if (!Number.isInteger(qty) || qty <= 0) cart = cart.filter((l) => l.id !== id);
  else {
    const stock = await stockOf(id);
    cart = cart.map((l) => (l.id === id ? { ...l, qty: Math.min(stock, qty) } : l)).filter((l) => l.qty > 0);
  }
  await writeCart(cart);
  revalidatePath("/sepet");
}

export async function removeCartLine(form: FormData) {
  const id = String(form.get("id") ?? "");
  await writeCart((await readCart()).filter((l) => l.id !== id));
  revalidatePath("/sepet");
}
