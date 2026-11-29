"use client";

import { tombol } from "@/components/ui";

export default function Galat({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-[60dvh] flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-xl font-semibold text-ink">Terjadi kesalahan</h1>
      <p className="max-w-sm text-sm text-ink-3">Halaman gagal dimuat. Coba lagi; kalau masih gagal, periksa koneksi database.</p>
      <button type="button" onClick={reset} className={tombol("primary")}>
        Coba lagi
      </button>
    </main>
  );
}
