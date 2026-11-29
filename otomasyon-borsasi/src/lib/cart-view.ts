import { readCart } from "@/lib/cart";
import { createClient } from "@/lib/supabase/server";
import { grossKurus, type Condition } from "@/lib/listing";

export type CartItem = {
  id: string; slug: string; model: string; title: string; condition: Condition; brand: string | null;
  seller_id: string; seller: string; stock_qty: number; qty: number; unitGross: number; lineGross: number; vat_rate: number;
};
export type CartGroup = { seller_id: string; seller: string; items: CartItem[]; subtotal: number };

/** Sepeti veritabanındaki güncel fiyat/stokla birleştirir; satıştan kalkmış ürünleri ayrı döndürür. */
export async function loadCart() {
  const lines = await readCart();
  if (lines.length === 0) return { groups: [] as CartGroup[], total: 0, missing: 0, lines };
  const supabase = await createClient();
  const { data } = await supabase
    .from("listings_public_v")
    .select("id,slug,model,title,condition,brand,seller_id,seller,stock_qty,price_kurus,vat_rate")
    .in("id", lines.map((l) => l.id));

  const byId = new Map((data ?? []).map((r) => [r.id as string, r]));
  const items: CartItem[] = [];
  for (const line of lines) {
    const r = byId.get(line.id);
    if (!r || r.price_kurus == null) continue;
    const qty = Math.min(line.qty, r.stock_qty);
    if (qty < 1) continue;
    const unitGross = grossKurus(r.price_kurus, r.vat_rate);
    items.push({ ...r, qty, unitGross, lineGross: unitGross * qty });
  }
  const groups = new Map<string, CartGroup>();
  for (const it of items) {
    const g = groups.get(it.seller_id) ?? { seller_id: it.seller_id, seller: it.seller, items: [], subtotal: 0 };
    g.items.push(it);
    g.subtotal += it.lineGross;
    groups.set(it.seller_id, g);
  }
  const list = [...groups.values()];
  return { groups: list, total: list.reduce((s, g) => s + g.subtotal, 0), missing: lines.length - items.length, lines };
}
