import type { Metadata } from "next";
import type { JenisLaporan } from "@prisma/client";
import { wajibIzin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatUkuran, formatWaktu } from "@/lib/format";
import { JENIS_LAPORAN, susunLaporan } from "@/lib/laporan";
import { periodeDipilih } from "@/lib/seleksi";
import { DokumenLaporan } from "@/components/dokumen-laporan";
import { Kartu, KepalaHalaman, Kosong } from "@/components/ui";
import { FormLaporan } from "./form-laporan";

export const metadata: Metadata = { title: "Laporan" };

export default async function HalamanLaporan({ searchParams }: { searchParams: Promise<{ jenis?: string; periode?: string }> }) {
  await wajibIzin("laporan:buat");
  const sp = await searchParams;
  const jenis: JenisLaporan = sp.jenis && sp.jenis in JENIS_LAPORAN ? (sp.jenis as JenisLaporan) : "REKAP";
  const periode = await periodeDipilih(sp.periode);
  const [daftarPeriode, riwayat] = await Promise.all([
    db.periode.findMany({ orderBy: { tanggalMulai: "desc" }, select: { id: true, nama: true, status: true } }),
    db.riwayatLaporan.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { periode: { select: { nama: true } }, user: { select: { nama: true } } } }),
  ]);

  if (!periode) {
    return (
      <>
        <KepalaHalaman judul="Laporan" />
        <Kosong judul="Belum ada periode" />
      </>
    );
  }
  const isi = await susunLaporan(jenis, periode);

  return (
    <>
      <KepalaHalaman judul="Laporan" meta="Dokumen hasil seleksi untuk arsip dan tanda tangan pimpinan." />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[22rem_minmax(0,1fr)]">
        <Kartu id="buat" judul="Buat laporan" className="self-start">
          <FormLaporan
            jenis={jenis}
            periodeId={periode.id}
            daftarJenis={(Object.keys(JENIS_LAPORAN) as JenisLaporan[]).map((k) => ({ kode: k, judul: JENIS_LAPORAN[k].judul, deskripsi: JENIS_LAPORAN[k].deskripsi }))}
            daftarPeriode={daftarPeriode.map((p) => ({ id: p.id, nama: `${p.nama}${p.status === "AKTIF" ? " (aktif)" : ""}` }))}
          />
        </Kartu>

        <Kartu id="pratinjau" judul="Pratinjau" deskripsi="Enam baris pertama." className="min-w-0" rapat>
          <div className="bg-canvas p-3 sm:p-8">
            <div className="mx-auto w-full max-w-[640px] bg-surface p-5 shadow-xs ring-1 ring-ink/5 sm:p-10">
              <DokumenLaporan isi={isi} batasBaris={6} ttd dicetak={formatWaktu(new Date())} />
            </div>
          </div>
        </Kartu>
      </div>

      {riwayat.length === 0 ? (
        <Kartu id="riwayat" judul="Riwayat">
          <p className="text-sm text-ink-3">Belum ada laporan yang dibuat.</p>
        </Kartu>
      ) : (
        <Kartu id="riwayat" judul="Riwayat" rapat>
          <table className="tabel">
            <thead>
              <tr>
                <th scope="col">Berkas</th>
                <th scope="col" className="hidden md:table-cell">Periode</th>
                <th scope="col" className="hidden sm:table-cell">Oleh</th>
                <th scope="col">Waktu</th>
                <th scope="col" className="hidden text-right md:table-cell">Ukuran</th>
              </tr>
            </thead>
            <tbody>
              {riwayat.map((r) => (
                <tr key={r.id}>
                  <td>
                    <a
                      href={r.format === "XLSX" ? `/api/laporan?jenis=${r.jenis}&periode=${r.periodeId}` : `/cetak?jenis=${r.jenis}&periode=${r.periodeId}&ttd=1`}
                      target={r.format === "PDF" ? "_blank" : undefined}
                      className="font-medium hover:underline"
                    >
                      {r.namaFile}
                    </a>
                    <span className="block text-ink-3">
                      {JENIS_LAPORAN[r.jenis].judul} · {r.format === "XLSX" ? "Excel" : "Cetak"}
                    </span>
                  </td>
                  <td className="hidden text-ink-2 md:table-cell">{r.periode.nama}</td>
                  <td className="hidden text-ink-2 sm:table-cell">{r.user?.nama ?? "–"}</td>
                  <td className="whitespace-nowrap text-ink-2 tnum">{formatWaktu(r.createdAt)}</td>
                  <td className="angka hidden text-ink-3 md:table-cell">{r.ukuran ? formatUkuran(r.ukuran) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Kartu>
      )}
    </>
  );
}
