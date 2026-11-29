import Placeholder from "@/components/Placeholder";

export const metadata = { title: "İlan" };

// İlan detay sayfası Faz 1'de: fotoğraflar, durum, teknik özellikler, satıcı kartı (sellers_public_v), sepete ekle.
export default async function ListingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <Placeholder title={`İlan: ${slug}`} />;
}
