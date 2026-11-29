"use client";

import { useState } from "react";
import { photoUrl, type Photo } from "@/lib/photos";

/* eslint-disable @next/next/no-img-element -- Vercel görsel optimizasyonu ücretli; fotoğraflar yüklenirken zaten küçültülüyor. */
export default function Gallery({ photos, alt }: { photos: Photo[]; alt: string }) {
  const [i, setI] = useState(0);
  if (photos.length === 0) {
    return <div className="listing-photo"><span className="muted">Fotoğraf henüz eklenmedi</span></div>;
  }
  const cur = photos[Math.min(i, photos.length - 1)];
  return (
    <div>
      <div className="listing-photo">
        <img src={photoUrl(cur.storage_path)!} alt={alt} />
        {cur.is_stock_image && <span className="stock-label">Temsili görsel — satıştaki ürün 2. eldir</span>}
      </div>
      {photos.length > 1 && (
        <div className="thumbs">
          {photos.map((p, n) => (
            <button key={p.id} type="button" className={n === i ? "active" : ""} onClick={() => setI(n)} aria-label={`Fotoğraf ${n + 1}`}>
              <img src={photoUrl(p.storage_path)!} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
