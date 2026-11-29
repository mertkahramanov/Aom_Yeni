import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Otomasyon Borsası",
    short_name: "Otomasyon Borsası",
    description: "İkinci el endüstriyel otomasyon ürünleri",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0B3A6E",
    icons: [
      { src: "/logo/otomasyon-borsasi-simge-512.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
