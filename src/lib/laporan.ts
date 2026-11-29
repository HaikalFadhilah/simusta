import type { JenisLaporan, Periode } from "@prisma/client";
import { db } from "./db";
import { ASNAF_LABEL, formatRupiah, formatTanggal, maskNik } from "./format";
import type { SnapshotPerhitungan } from "./seleksi";

export const JENIS_LAPORAN: Record<JenisLaporan, { judul: string; deskripsi: string; berkas: string }> = {
  REKAP: { judul: "Rekap hasil seleksi", deskripsi: "Daftar peringkat lengkap beserta status lolos dan batas kuota.", berkas: "Rekap_Seleksi" },
  PENERIMA: { judul: "Daftar penerima lolos", deskripsi: "Hanya mustahik yang dinyatakan lolos seleksi.", berkas: "Penerima" },
  PERHITUNGAN: { judul: "Detail perhitungan SAW", deskripsi: "Bobot, matriks keputusan, normalisasi, dan nilai preferensi untuk audit.", berkas: "Perhitungan_SAW" },
  PENDAFTAR: { judul: "Data pendaftar", deskripsi: "Identitas, alamat, asnaf, dan nilai kriteria seluruh pendaftar.", berkas: "Data_Pendaftar" },
};

export interface Tabel {
  judul?: string;
  kolom: { label: string; lebar?: number; angka?: boolean; desimal?: number; nowrap?: boolean }[];
  baris: (string | number)[][];
}

export interface IsiLaporan {
  judul: string;
  periode: Periode;
  meta: [string, string][];
  tabel: Tabel[];
  catatan?: string;
}

/** Buang sisa floating point (0.9200000000000002 → 0.92) tanpa mengubah presisi yang berarti. */
const rapi = (n: number) => Math.round(n * 1e10) / 1e10;

export function namaBerkas(jenis: JenisLaporan, periode: Periode, ext: string) {
  return `${JENIS_LAPORAN[jenis].berkas}_${periode.nama.replace(/[^\w]+/g, "")}.${ext}`;
}

export async function susunLaporan(jenis: JenisLaporan, periode: Periode, ids?: number[]): Promise<IsiLaporan> {
  const perhitungan = await db.perhitungan.findFirst({ where: { periodeId: periode.id }, orderBy: { createdAt: "desc" } });
  const meta: [string, string][] = [
    ["Periode", periode.nama],
    ["Rentang", `${formatTanggal(periode.tanggalMulai)} – ${formatTanggal(periode.tanggalSelesai)}`],
    ["Kuota", `${periode.kuota} penerima`],
    ["Status hasil", periode.finalizedAt ? `Final (${formatTanggal(periode.finalizedAt)})` : "Draft — belum difinalisasi"],
  ];

  if (jenis === "PENDAFTAR") {
    const kriteria = await db.kriteria.findMany({ orderBy: [{ urutan: "asc" }, { kode: "asc" }] });
    const pendaftar = await db.pendaftar.findMany({
      where: { periodeId: periode.id, ...(ids?.length ? { id: { in: ids } } : {}) },
      orderBy: { nama: "asc" },
      include: { penilaian: { include: { subKriteria: true } }, dokumen: { select: { jenis: true } } },
    });
    return {
      judul: JENIS_LAPORAN.PENDAFTAR.judul,
      periode,
      meta: [...meta.slice(0, 2), ["Jumlah", `${pendaftar.length} pendaftar`]],
      tabel: [
        {
          kolom: [
            { label: "No", lebar: 5, angka: true },
            { label: "Nama", lebar: 26 },
            { label: "NIK", lebar: 22, nowrap: true },
            { label: "Asnaf", lebar: 12 },
            { label: "Alamat", lebar: 40 },
            { label: "Tanggungan", lebar: 11, angka: true },
            { label: "Penghasilan", lebar: 16, angka: true },
            ...kriteria.map((k) => ({ label: k.kode, lebar: 6, angka: true })),
            { label: "Dokumen", lebar: 14 },
          ],
          baris: pendaftar.map((p, i) => [
            i + 1,
            p.nama,
            maskNik(p.nik),
            ASNAF_LABEL[p.asnaf],
            `${p.alamat}, ${p.kelurahan}, ${p.kecamatan}`,
            p.jumlahTanggungan,
            formatRupiah(p.penghasilan),
            ...kriteria.map((k) => p.penilaian.find((n) => n.kriteriaId === k.id)?.subKriteria.nilai ?? "–"),
            `${p.dokumen.length}/3`,
          ]),
        },
      ],
    };
  }

  if (!perhitungan) {
    return { judul: JENIS_LAPORAN[jenis].judul, periode, meta, tabel: [], catatan: "Belum ada perhitungan SAW untuk periode ini." };
  }
  meta.push(["Dihitung", formatTanggal(perhitungan.createdAt)]);

  if (jenis === "PERHITUNGAN") {
    const s = perhitungan.snapshot as unknown as SnapshotPerhitungan;
    const kodeKolom = s.kriteria.map((k) => ({ label: k.kode, lebar: 9, angka: true }));
    const urutId = [...s.alternatif].sort((a, b) => a.id - b.id);
    return {
      judul: JENIS_LAPORAN.PERHITUNGAN.judul,
      periode,
      meta: [...meta, ["Alternatif", `${s.alternatif.length} (dikecualikan ${s.dikecualikan.length})`]],
      tabel: [
        {
          judul: "Kriteria dan bobot",
          kolom: [{ label: "Kode", lebar: 8 }, { label: "Kriteria", lebar: 32 }, { label: "Jenis", lebar: 10 }, { label: "Bobot (%)", lebar: 10, angka: true }, { label: "w", lebar: 8, angka: true, desimal: 3 }, { label: "Min", lebar: 6, angka: true }, { label: "Max", lebar: 6, angka: true }],
          baris: s.kriteria.map((k) => [k.kode, k.nama, k.jenis === "BENEFIT" ? "Benefit" : "Cost", k.bobot, rapi(k.w), k.min, k.max]),
        },
        {
          judul: "Matriks keputusan (X)",
          kolom: [{ label: "Alternatif", lebar: 28 }, ...kodeKolom],
          baris: urutId.map((a) => [a.nama, ...a.x]),
        },
        {
          judul: "Matriks ternormalisasi (R)",
          kolom: [{ label: "Alternatif", lebar: 28 }, ...kodeKolom.map((k) => ({ ...k, desimal: 3 }))],
          baris: urutId.map((a) => [a.nama, ...a.r.map(rapi)]),
        },
        {
          judul: "Nilai preferensi (V = Σ w·r) dan peringkat",
          kolom: [{ label: "Peringkat", lebar: 10, angka: true }, { label: "Alternatif", lebar: 28 }, ...s.kriteria.map((k) => ({ label: `w·r ${k.kode}`, lebar: 10, angka: true, desimal: 3 })), { label: "V", lebar: 10, angka: true, desimal: 4 }],
          baris: s.alternatif.map((a) => [a.peringkat, a.nama, ...a.wr.map(rapi), rapi(a.v)]),
        },
      ],
    };
  }

  const hasil = await db.hasilSeleksi.findMany({
    where: { perhitunganId: perhitungan.id, ...(jenis === "PENERIMA" ? { status: "LOLOS" } : {}) },
    orderBy: { peringkat: "asc" },
    include: { pendaftar: true },
  });
  const lolos = jenis === "PENERIMA" ? hasil.length : hasil.filter((h) => h.status === "LOLOS").length;
  const ada = hasil.some((h) => h.override);
  return {
    judul: JENIS_LAPORAN[jenis].judul,
    periode,
    meta: [...meta, ["Lolos", `${lolos} dari ${perhitungan.jumlahAlternatif} alternatif`]],
    tabel: [
      {
        kolom: [
          { label: "No", lebar: 6, angka: true },
          { label: "Nama", lebar: 26 },
          { label: "NIK", lebar: 22, nowrap: true },
          { label: "Asnaf", lebar: 12 },
          { label: "Kelurahan", lebar: 18 },
          { label: "Skor V", lebar: 10, angka: true, desimal: 4 },
          ...(jenis === "REKAP" ? [{ label: "Status", lebar: 12 }] : []),
          ...(ada ? [{ label: "Catatan", lebar: 40 }] : []),
        ],
        baris: hasil.map((h) => [
          h.peringkat,
          h.pendaftar.nama,
          maskNik(h.pendaftar.nik),
          ASNAF_LABEL[h.pendaftar.asnaf],
          h.pendaftar.kelurahan,
          rapi(h.skor),
          ...(jenis === "REKAP" ? [h.status === "LOLOS" ? "Lolos" : "Tidak lolos"] : []),
          ...(ada ? [h.override ? `Diubah manual: ${h.alasanOverride ?? ""}` : ""] : []),
        ]),
      },
    ],
    catatan: ada ? "Baris dengan catatan “Diubah manual” statusnya ditetapkan pimpinan/admin, bukan otomatis dari kuota." : undefined,
  };
}
