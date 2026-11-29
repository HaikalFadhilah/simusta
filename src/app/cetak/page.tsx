import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { JenisLaporan } from "@prisma/client";
import { wajibIzin } from "@/lib/auth";
import { db } from "@/lib/db";
import { catatLog } from "@/lib/audit";
import { formatWaktu } from "@/lib/format";
import { JENIS_LAPORAN, namaBerkas, susunLaporan } from "@/lib/laporan";
import { DokumenLaporan } from "@/components/dokumen-laporan";
import { TombolCetak } from "./tombol";

export const metadata: Metadata = { title: "Cetak laporan" };

export default async function HalamanCetak({ searchParams }: { searchParams: Promise<{ jenis?: string; periode?: string; ttd?: string }> }) {
  const user = await wajibIzin("laporan:buat");
  const sp = await searchParams;
  if (!sp.jenis || !(sp.jenis in JENIS_LAPORAN)) notFound();
  const jenis = sp.jenis as JenisLaporan;
  const periode = await db.periode.findUnique({ where: { id: Number(sp.periode) || 0 } });
  if (!periode) notFound();

  const isi = await susunLaporan(jenis, periode);
  const penandatangan = periode.finalizedById ? (await db.user.findUnique({ where: { id: periode.finalizedById }, select: { nama: true } }))?.nama : undefined;
  const nama = namaBerkas(jenis, periode, "pdf");

  await db.riwayatLaporan.create({ data: { jenis, format: "PDF", periodeId: periode.id, userId: user.id, namaFile: nama } });
  await catatLog({ userId: user.id, kategori: "LAPORAN", deskripsi: `mencetak ${JENIS_LAPORAN[jenis].judul.toLowerCase()} periode ${periode.nama}` });

  return (
    <div className="min-h-dvh bg-canvas print:bg-white">
      <style>{`@page { size: A4; margin: 14mm; } @media print { html, body { background: #fff; } }`}</style>
      <div className="no-print sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3">
        <p className="min-w-0 truncate text-sm">
          <span className="font-medium">{nama}</span>
          <span className="hidden text-ink-3 sm:inline"> · pilih “Simpan sebagai PDF” di dialog cetak</span>
        </p>
        <TombolCetak />
      </div>
      <main className="mx-auto my-6 w-full max-w-[210mm] bg-surface p-6 shadow-xs ring-1 ring-ink/5 sm:p-[14mm] print:m-0 print:max-w-none print:p-0 print:shadow-none print:ring-0">
        <DokumenLaporan isi={isi} ttd={sp.ttd === "1"} penandatangan={penandatangan} dicetak={formatWaktu(new Date())} />
      </main>
    </div>
  );
}
