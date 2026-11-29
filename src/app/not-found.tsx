import Link from "next/link";
import { tombol } from "@/components/ui";

export default function TidakDitemukan() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="font-mono text-sm text-ink-4">404</p>
      <h1 className="text-xl font-semibold text-ink">Halaman tidak ditemukan</h1>
      <p className="max-w-sm text-sm text-ink-3">Data yang Anda cari mungkin sudah dihapus atau alamatnya salah.</p>
      <Link href="/dashboard" className={tombol("primary")}>
        Kembali ke dashboard
      </Link>
    </main>
  );
}
