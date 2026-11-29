"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const t = (v: FormDataEntryValue | null) => String(v ?? "").trim();

function back(path: string, error?: string) {
  redirect(error ? `${path}?hata=${encodeURIComponent(error)}` : path);
}

export async function payTest(form: FormData) {
  const oid = t(form.get("order_id"));
  const supabase = await createClient();
  const { error } = await supabase.rpc("pay_order_test", { oid });
  revalidatePath(`/hesap/siparisler/${oid}`);
  back(`/hesap/siparisler/${oid}`, error?.message);
}

export async function confirmDelivery(form: FormData) {
  const oid = t(form.get("order_id"));
  const supabase = await createClient();
  const { error } = await supabase.rpc("buyer_confirm_delivery", { soid: t(form.get("seller_order_id")) });
  back(`/hesap/siparisler/${oid}`, error?.message);
}

export async function requestReturn(form: FormData) {
  const oid = t(form.get("order_id"));
  const supabase = await createClient();
  const { error } = await supabase.rpc("buyer_request_return", {
    soid: t(form.get("seller_order_id")),
    reason: t(form.get("reason")),
    description: t(form.get("description")),
  });
  back(`/hesap/siparisler/${oid}`, error?.message);
}

/** Satıcı veya admin: hazırlanıyor / kargoya verildi */
export async function updateSellerOrder(form: FormData) {
  const path = t(form.get("back")) || "/satici/siparisler";
  const supabase = await createClient();
  const { error } = await supabase.rpc("seller_order_update", {
    soid: t(form.get("seller_order_id")),
    new_status: t(form.get("status")),
    cargo: t(form.get("cargo")) || null,
    tracking: t(form.get("tracking")) || null,
  });
  back(path, error?.message);
}

export async function completeSellerOrder(form: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_complete_seller_order", { soid: t(form.get("seller_order_id")) });
  back("/admin/siparisler", error?.message);
}
