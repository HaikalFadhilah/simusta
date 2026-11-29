import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "./db";

export const ASNAF = ["FAKIR", "MISKIN", "AMIL", "MUALAF", "RIQAB", "GHARIMIN", "FISABILILLAH", "IBNU_SABIL"] as const;
export const JENIS_DOKUMEN = ["KTP", "KK", "SKTM"] as const;

const hariIni = () => new Date().toISOString().slice(0, 10);

export const skemaPendaftar = z.object({
  nik: z.string().regex(/^\d{16}$/, "NIK harus 16 digit angka."),
  noKk: z.string().regex(/^\d{16}$/, "No. KK harus 16 digit angka."),
  nama: z
    .string()
    .min(3, "Nama minimal 3 karakter.")
    .max(100)
    .regex(/^[\p{L} .,'-]+$/u, "Nama hanya boleh berisi huruf, spasi, titik, koma, apostrof, atau tanda hubung."),
  tempatLahir: z.string().min(2, "Tempat lahir wajib diisi.").max(60),
  tanggalLahir: z.iso
    .date("Tanggal lahir wajib diisi.")
    .refine((d) => d >= "1900-01-01", "Tanggal lahir tidak valid.")
    .refine((d) => d <= hariIni(), "Tanggal lahir tidak boleh di masa depan."),
  jenisKelamin: z.enum(["L", "P"], { error: "Pilih jenis kelamin." }),
  noHp: z
    .string()
    .regex(/^8\d{8,12}$/, "No. HP diawali 8, 9–13 digit (tanpa 0 atau +62).")
    .optional(),
  alamat: z.string().min(5, "Alamat minimal 5 karakter.").max(500),
  kelurahan: z.string().min(2, "Kelurahan wajib diisi.").max(60),
  kecamatan: z.string().min(2, "Kecamatan wajib diisi.").max(60),
  kota: z.string().min(2, "Kota wajib diisi.").max(60),
  asnaf: z.enum(ASNAF, { error: "Pilih kategori asnaf." }),
  jumlahTanggungan: z.coerce.number({ error: "Jumlah tanggungan harus angka." }).int().min(0, "Minimal 0.").max(30, "Maksimal 30."),
  penghasilan: z.coerce.number({ error: "Penghasilan harus angka." }).int().min(0, "Tidak boleh negatif.").max(1_000_000_000, "Terlalu besar."),
});

export type DataPendaftar = z.infer<typeof skemaPendaftar>;

/** Normalisasi input HP: buang spasi/strip, awalan 0 atau 62. */
export function normalisasiHp(s: string): string | undefined {
  const d = s.replace(/\D/g, "").replace(/^62/, "").replace(/^0/, "");
  return d || undefined;
}

export const KECAMATAN_TANGSEL = ["Ciputat", "Ciputat Timur", "Pamulang", "Pondok Aren", "Serpong", "Serpong Utara", "Setu"];

/** ID pendaftar dengan nilai lengkap di suatu periode. */
export async function idNilaiLengkap(periodeId: number): Promise<number[]> {
  const jumlahKriteria = await db.kriteria.count();
  if (jumlahKriteria === 0) return [];
  const g = await db.penilaian.groupBy({
    by: ["pendaftarId"],
    where: { pendaftar: { periodeId } },
    _count: { _all: true },
  });
  return g.filter((x) => x._count._all >= jumlahKriteria).map((x) => x.pendaftarId);
}

export const DOKUMEN_KURANG: Prisma.PendaftarWhereInput = {
  OR: JENIS_DOKUMEN.map((jenis) => ({ dokumen: { none: { jenis } } })),
};

/** Urutan kolom template impor Excel. */
export const KOLOM_IMPOR = ["NIK", "No KK", "Nama", "Tempat lahir", "Tanggal lahir (YYYY-MM-DD)", "Jenis kelamin (L/P)", "No HP", "Alamat", "Kelurahan", "Kecamatan", "Kota", "Asnaf", "Jumlah tanggungan", "Penghasilan per bulan"];

/** Saran kecamatan untuk isian form (daftar baku + yang sudah dipakai). */
export async function daftarKecamatan(): Promise<string[]> {
  const dipakai = await db.pendaftar.findMany({ distinct: ["kecamatan"], select: { kecamatan: true } });
  return [...new Set([...KECAMATAN_TANGSEL, ...dipakai.map((d) => d.kecamatan)])].sort();
}
