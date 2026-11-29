"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { tombol } from "@/components/ui";

export function FormLaporan({
  jenis,
  periodeId,
  daftarJenis,
  daftarPeriode,
}: {
  jenis: string;
  periodeId: number;
  daftarJenis: { kode: string; judul: string; deskripsi: string }[];
  daftarPeriode: { id: number; nama: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [, mulai] = useTransition();
  const [format, setFormat] = useState<"PDF" | "XLSX">("PDF");
  const [ttd, setTtd] = useState(true);

  const perbarui = (j: string, p: number) => mulai(() => router.replace(`${pathname}?jenis=${j}&periode=${p}`, { scroll: false }));
  const buat = () => {
    if (format === "XLSX") window.location.href = `/api/laporan?jenis=${jenis}&periode=${periodeId}`;
    else window.open(`/cetak?jenis=${jenis}&periode=${periodeId}${ttd ? "&ttd=1" : ""}`, "_blank", "noopener");
    setTimeout(() => router.refresh(), 1500);
  };

  return (
    <div className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-sm font-medium">Jenis laporan</legend>
        {daftarJenis.map((j) => (
          <label key={j.kode} className="flex cursor-pointer items-start gap-3 text-sm">
            <input type="radio" name="jenis" value={j.kode} checked={jenis === j.kode} onChange={() => perbarui(j.kode, periodeId)} className="mt-0.5 size-4 shrink-0 accent-brand" />
            <span>
              <span className="block font-medium">{j.judul}</span>
              <span className="block text-ink-3">{j.deskripsi}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor="periode-laporan" className="text-sm font-medium">Periode</label>
        <select id="periode-laporan" value={periodeId} onChange={(e) => perbarui(jenis, Number(e.target.value))} className="kontrol">
          {daftarPeriode.map((p) => (
            <option key={p.id} value={p.id}>{p.nama}</option>
          ))}
        </select>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-sm font-medium">Format</legend>
        <div className="flex gap-6">
          {(
            [
              ["PDF", "Cetak / PDF"],
              ["XLSX", "Excel"],
            ] as const
          ).map(([v, l]) => (
            <label key={v} className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="radio" name="format" value={v} checked={format === v} onChange={() => setFormat(v)} className="size-4 accent-brand" />
              {l}
            </label>
          ))}
        </div>
        {format === "PDF" && (
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={ttd} onChange={(e) => setTtd(e.target.checked)} className="size-4 accent-brand" />
            Sertakan kolom tanda tangan pimpinan
          </label>
        )}
      </fieldset>

      <div className="flex flex-col gap-2">
        <button type="button" onClick={buat} className={tombol("primary", "md", "w-full sm:w-auto sm:self-start")}>
          {format === "PDF" ? "Buka untuk dicetak" : "Unduh Excel"}
        </button>
        {format === "PDF" && <p className="text-sm text-ink-3">Terbuka di tab baru. Pilih “Simpan sebagai PDF” di dialog cetak untuk mendapatkan berkas PDF.</p>}
      </div>
    </div>
  );
}
