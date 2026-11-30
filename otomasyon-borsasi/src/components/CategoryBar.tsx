"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { GROUPS } from "@/lib/groups";

const QUOTE = `https://wa.me/905446247514?text=${encodeURIComponent("Merhaba, Otomasyon Borsası üzerinden teklif almak istiyorum. Ürün / model: ")}`;

/** Üst menünün altındaki kategori çubuğu. */
export default function CategoryBar() {
  const menu = useRef<HTMLDetailsElement>(null);
  const close = () => { if (menu.current) menu.current.open = false; };

  useEffect(() => {
    const outside = (e: MouseEvent) => { if (!menu.current?.contains(e.target as Node)) close(); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("click", outside);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", outside); document.removeEventListener("keydown", esc); };
  }, []);

  return (
    <nav className="cat-bar" aria-label="Kategoriler">
      <div className="wrap cat-bar-row">
        <details ref={menu}>
          <summary>☰ Tüm kategoriler</summary>
          <div className="cat-menu">
            {GROUPS.map((g) => (
              <div key={g.slug}>
                <Link href={`/ara?grup=${g.slug}`} onClick={close}><b>{g.name}</b></Link>
                {g.categories.length > 1 && g.categories.map(([slug, name]) => (
                  <Link key={slug} href={`/ara?kategori=${slug}`} onClick={close}>{name}</Link>
                ))}
              </div>
            ))}
          </div>
        </details>
        <div className="cat-links">
          {GROUPS.map((g) => <Link key={g.slug} href={`/ara?grup=${g.slug}`}>{g.name}</Link>)}
        </div>
        <a className="button btn-green cat-quote" href={QUOTE} target="_blank" rel="noopener noreferrer">Teklif al</a>
      </div>
    </nav>
  );
}
