"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { PHOTO_BUCKET } from "@/lib/photos";

const MAX_SIDE = 1600;   // px — telefon fotoğrafları bu boyuta küçültülür
const QUALITY = 0.82;

/** Fotoğrafı tarayıcıda küçültüp JPEG'e çevirir (5–10 MB'lık telefon fotoğrafı ~300 KB olur). */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Görsel işlenemedi"))), "image/jpeg", QUALITY),
  );
}

export default function PhotoUploader({ listingId, nextSort, remaining }: { listingId: string; nextSort: number; remaining: number }) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [status, setStatus] = useState<string>("");
  const [busy, setBusy] = useState(false);

  async function upload(files: FileList | null) {
    if (!files || files.length === 0) return;
    const list = [...files].slice(0, remaining);
    if (files.length > remaining) setStatus(`En fazla ${remaining} fotoğraf daha eklenebilir; ilk ${remaining} tanesi yükleniyor.`);
    setBusy(true);
    const supabase = createClient();
    let sort = nextSort;
    let ok = 0;
    for (const [i, file] of list.entries()) {
      try {
        if (!file.type.startsWith("image/")) throw new Error("Görsel dosyası değil");
        setStatus(`${i + 1}/${list.length} yükleniyor…`);
        const blob = await shrink(file);
        const path = `${listingId}/${crypto.randomUUID()}.jpg`;
        const up = await supabase.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: false });
        if (up.error) throw up.error;
        const ins = await supabase.from("listing_photos").insert({ listing_id: listingId, storage_path: path, is_stock_image: false, sort: sort++ });
        if (ins.error) {
          await supabase.storage.from(PHOTO_BUCKET).remove([path]);
          throw ins.error;
        }
        ok++;
      } catch (e) {
        setStatus(`"${file.name}" yüklenemedi: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    setBusy(false);
    if (ok > 0) setStatus(`${ok} fotoğraf yüklendi.`);
    if (input.current) input.current.value = "";
    router.refresh();
  }

  return (
    <div className="uploader">
      <input ref={input} type="file" accept="image/*" multiple disabled={busy || remaining <= 0} onChange={(e) => upload(e.target.files)} />
      <p className="muted small">
        {remaining > 0 ? `En fazla ${remaining} fotoğraf daha ekleyebilirsiniz. Telefondan doğrudan çekebilirsiniz; fotoğraflar otomatik küçültülür.` : "Fotoğraf sınırına (12) ulaşıldı."}
      </p>
      {status && <p className="notice">{status}</p>}
    </div>
  );
}
