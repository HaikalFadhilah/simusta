"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { pastikanIzin } from "@/lib/auth";
import { catatLog } from "@/lib/audit";
import { GalatBisnis, galatUmum, galatZod, teks, type HasilAksi } from "@/lib/aksi";
import { parseTanggalInput } from "@/lib/format";

const skema = z
  .object({
    nama: z.string().min(3, "Nama periode minimal 3 karakter.").max(100),
    tanggalMulai: z.iso.date("Tanggal mulai wajib diisi."),
    tanggalSelesai: z.iso.date("Tanggal selesai wajib diisi."),
    kuota: z.coerce.number({ error: "Kuota harus angka." }).int("Kuota harus bilangan bulat.").min(1, "Kuota minimal 1 orang.").max(100000),
    catatan: z.string().max(1000).optional(),
  })
  .refine((d) => d.tanggalSelesai >= d.tanggalMulai, { path: ["tanggalSelesai"], message: "Tanggal selesai tidak boleh sebelum tanggal mulai." });

export async function simpanPeriode(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const user = await pastikanIzin("periode:kelola");
    const id = Number(fd.get("id")) || null;
    const hasil = skema.safeParse({
      nama: teks(fd, "nama"),
      tanggalMulai: teks(fd, "tanggalMulai"),
      tanggalSelesai: teks(fd, "tanggalSelesai"),
      kuota: teks(fd, "kuota"),
      catatan: teks(fd, "catatan") || undefined,
    });
    if (!hasil.success) return galatZod(hasil.error, fd);
    const d = hasil.data;
    const jadikanAktif = fd.get("aktif") === "on";

    const data = {
      nama: d.nama,
      tanggalMulai: parseTanggalInput(d.tanggalMulai),
      tanggalSelesai: parseTanggalInput(d.tanggalSelesai),
      kuota: d.kuota,
      catatan: d.catatan ?? null,
    };

    await db.$transaction(async (tx) => {
      if (id) {
        const lama = await tx.periode.findUnique({ where: { id } });
        if (!lama) throw new GalatBisnis("Periode tidak ditemukan.");
        if (lama.finalizedAt && lama.kuota !== d.kuota) throw new GalatBisnis("Kuota periode yang sudah difinalisasi tidak bisa diubah.");
        await tx.periode.update({ where: { id }, data });
        await catatLog({ userId: user.id, kategori: "PERIODE", deskripsi: `mengubah periode ${d.nama}`, entitas: "periode", entitasId: id }, tx);
      } else {
        const baru = await tx.periode.create({ data: { ...data, status: "DRAFT" } });
        await catatLog({ userId: user.id, kategori: "PERIODE", deskripsi: `membuat periode ${d.nama}`, entitas: "periode", entitasId: baru.id }, tx);
        if (jadikanAktif) await aktifkan(tx, baru.id, user.id);
      }
    });

    revalidatePath("/", "layout");
    return { ok: true, pesan: "Periode tersimpan." };
  } catch (e) {
    return galatUmum(e, fd);
  }
}

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

async function aktifkan(tx: Tx, id: number, userId: number) {
  const p = await tx.periode.findUnique({ where: { id } });
  if (!p) throw new GalatBisnis("Periode tidak ditemukan.");
  if (p.status === "SELESAI") throw new GalatBisnis("Periode yang sudah ditutup tidak bisa diaktifkan lagi.");
  // Hanya satu periode aktif: periode aktif lain dikembalikan ke draft.
  await tx.periode.updateMany({ where: { status: "AKTIF", NOT: { id } }, data: { status: "DRAFT" } });
  await tx.periode.update({ where: { id }, data: { status: "AKTIF" } });
  await catatLog({ userId, kategori: "PERIODE", deskripsi: `mengaktifkan periode ${p.nama}`, entitas: "periode", entitasId: id }, tx);
}

export async function aktifkanPeriode(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const user = await pastikanIzin("periode:kelola");
    await db.$transaction((tx) => aktifkan(tx, Number(fd.get("id")), user.id));
    revalidatePath("/", "layout");
    return { ok: true, pesan: "Periode diaktifkan." };
  } catch (e) {
    return galatUmum(e, fd);
  }
}

export async function tutupPeriode(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const user = await pastikanIzin("periode:kelola");
    const id = Number(fd.get("id"));
    const p = await db.periode.findUnique({ where: { id } });
    if (!p) throw new GalatBisnis("Periode tidak ditemukan.");
    if (!p.finalizedAt) throw new GalatBisnis("Hasil seleksi belum difinalisasi pimpinan. Finalisasi dulu sebelum menutup periode.");
    await db.periode.update({ where: { id }, data: { status: "SELESAI" } });
    await catatLog({ userId: user.id, kategori: "PERIODE", deskripsi: `menutup periode ${p.nama}`, entitas: "periode", entitasId: id });
    revalidatePath("/", "layout");
    return { ok: true, pesan: "Periode ditutup." };
  } catch (e) {
    return galatUmum(e, fd);
  }
}

export async function hapusPeriode(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const user = await pastikanIzin("periode:kelola");
    const id = Number(fd.get("id"));
    const p = await db.periode.findUnique({ where: { id }, include: { _count: { select: { pendaftar: true } } } });
    if (!p) throw new GalatBisnis("Periode tidak ditemukan.");
    if (p._count.pendaftar > 0) throw new GalatBisnis("Periode yang sudah punya pendaftar tidak bisa dihapus.");
    await db.periode.delete({ where: { id } });
    await catatLog({ userId: user.id, kategori: "PERIODE", deskripsi: `menghapus periode ${p.nama}` });
    revalidatePath("/", "layout");
    return { ok: true, pesan: "Periode dihapus." };
  } catch (e) {
    return galatUmum(e, fd);
  }
}
