import { createClient } from "@/lib/supabase/server";
import { photoUrl, type Photo } from "@/lib/photos";
import PhotoUploader from "@/components/PhotoUploader";
import { deletePhoto, makeCover } from "@/lib/photo-actions";

const MAX = 12;

/** İlan fotoğrafları: yükleme, kapak seçme, silme. Admin ve satıcı sayfalarında ortak. */
export default async function PhotoManager({ listingId, back }: { listingId: string; back: string }) {
  const supabase = await createClient();
  const { data } = await supabase.from("listing_photos").select("id, storage_path, is_stock_image, sort").eq("listing_id", listingId).order("is_stock_image").order("sort");
  const photos = (data ?? []) as Photo[];
  const real = photos.filter((p) => !p.is_stock_image);
  const nextSort = photos.reduce((m, p) => Math.max(m, p.sort), 0) + 1;

  return (
    <div>
      <p className="muted small">
        Alıcı gerçek ürünü görmek ister: önden, arkadan, etiket/model yazısı ve varsa hasar yakından.
        Gerçek fotoğraf eklenince temsili (üretici) görsel arkaya düşer.
      </p>
      <PhotoUploader listingId={listingId} nextSort={nextSort} remaining={MAX - photos.length} />
      {photos.length === 0 ? <p>Henüz fotoğraf yok.</p> : (
        <ul className="photo-grid">
          {photos.map((p, i) => (
            <li key={p.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrl(p.storage_path)!} alt="" loading="lazy" />
              <div className="small">
                {i === 0 && <b>Kapak · </b>}
                {p.is_stock_image ? <span className="badge">Temsili görsel</span> : "Gerçek fotoğraf"}
              </div>
              <div className="photo-actions">
                {i > 0 && !p.is_stock_image && (
                  <form action={makeCover}>
                    <input type="hidden" name="photo_id" value={p.id} />
                    <input type="hidden" name="listing_id" value={listingId} />
                    <input type="hidden" name="back" value={back} />
                    <button type="submit" className="small-btn">Kapak yap</button>
                  </form>
                )}
                <form action={deletePhoto}>
                  <input type="hidden" name="photo_id" value={p.id} />
                  <input type="hidden" name="back" value={back} />
                  <button type="submit" className="small-btn danger">Sil</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="muted small">{real.length} gerçek fotoğraf, {photos.length - real.length} temsili görsel.</p>
    </div>
  );
}
