import { cookies } from "next/headers";

// Sepet tarayıcıda bir çerezde tutulur: yalnız ilan kimliği ve adet. Fiyat ve stok her zaman veritabanından okunur.
export type CartLine = { id: string; qty: number };
const COOKIE = "ob_sepet";
const MAX_LINES = 50;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function readCart(): Promise<CartLine[]> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as CartLine[];
    return parsed
      .filter((l) => typeof l.id === "string" && UUID.test(l.id) && Number.isInteger(l.qty) && l.qty > 0)
      .slice(0, MAX_LINES);
  } catch {
    return [];
  }
}

export async function writeCart(lines: CartLine[]) {
  (await cookies()).set(COOKIE, JSON.stringify(lines.slice(0, MAX_LINES)), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID.test(v);
}
