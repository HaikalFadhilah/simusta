/**
 * Template dirender ulang setiap pindah halaman → blok-blok halaman (judul, kartu, tabel)
 * muncul berurutan lewat kelas `.masuk-halaman` (display: contents, jadi jarak antar blok
 * dari layout tetap berlaku).
 */
export default function TemplateAplikasi({ children }: { children: React.ReactNode }) {
  return <div className="masuk-halaman">{children}</div>;
}
