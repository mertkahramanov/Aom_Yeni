/** Faz 1–2'de doldurulacak sayfalar için geçici içerik. */
export default function Placeholder({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <section>
      <h1>{title}</h1>
      <p className="notice">Bu sayfa hazırlanıyor.</p>
      {children}
    </section>
  );
}
