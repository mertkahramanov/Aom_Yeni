export const PHOTO_BUCKET = "listing-photos";

/** listing_photos.storage_path → görüntülenecek adres. Tam adres (AOM üretici görselleri) olduğu gibi kullanılır. */
export function photoUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`;
}

export type Photo = { id: string; storage_path: string; is_stock_image: boolean; sort: number };
