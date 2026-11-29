"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { pastikanIzin } from "@/lib/auth";
import { catatLog } from "@/lib/audit";
import { GalatBisnis, galatUmum, galatZod, nilaiForm, teks, type HasilAksi } from "@/lib/aksi";

const skema = z.object({
  kriteriaId: z.coerce.number().int().positive(),
  keterangan: z.string().min(1, "Keterangan wajib diisi.").max(120),
  nilai: z.coerce.number({ error: "Nilai harus angka." }).int("Nilai harus bilangan bulat.").min(1, "Nilai minimal 1 (SAW tidak menerima 0).").max(100, "Nilai maksimal 100."),
});

export async function simpanSub(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const user = await pastikanIzin("kriteria:kelola");
    const id = Number(fd.get("id")) || null;
    const hasil = skema.safeParse({ kriteriaId: teks(fd, "kriteriaId"), keterangan: teks(fd, "keterangan"), nilai: teks(fd, "nilai") });
    if (!hasil.success) return galatZod(hasil.error, fd);
    const d = hasil.data;

    const k = await db.kriteria.findUnique({ where: { id: d.kriteriaId } });
    if (!k) throw new GalatBisnis("Kriteria tidak ditemukan.");

    const kembarNilai = await db.subKriteria.findFirst({ where: { kriteriaId: d.kriteriaId, nilai: d.nilai, ...(id ? { NOT: { id } } : {}) } });
    if (kembarNilai) return { ok: false, galat: { nilai: `Nilai ${d.nilai} sudah dipakai "${kembarNilai.keterangan}".` }, nilai: nilaiForm(fd) };
    const kembarKet = await db.subKriteria.findFirst({ where: { kriteriaId: d.kriteriaId, keterangan: d.keterangan, ...(id ? { NOT: { id } } : {}) } });
    if (kembarKet) return { ok: false, galat: { keterangan: "Keterangan ini sudah ada." }, nilai: nilaiForm(fd) };

    if (id) {
      const lama = await db.subKriteria.findUnique({ where: { id } });
      if (!lama || lama.kriteriaId !== d.kriteriaId) throw new GalatBisnis("Sub-kriteria tidak ditemukan.");
      await db.subKriteria.update({ where: { id }, data: { keterangan: d.keterangan, nilai: d.nilai } });
      await catatLog({
        userId: user.id,
        kategori: "KRITERIA",
        deskripsi: `mengubah skala ${k.kode} "${lama.keterangan}" (${lama.nilai}) menjadi "${d.keterangan}" (${d.nilai})`,
        entitas: "kriteria",
        entitasId: k.id,
      });
    } else {
      await db.subKriteria.create({ data: { kriteriaId: d.kriteriaId, keterangan: d.keterangan, nilai: d.nilai } });
      await catatLog({ userId: user.id, kategori: "KRITERIA", deskripsi: `menambah skala ${k.kode} "${d.keterangan}" = ${d.nilai}`, entitas: "kriteria", entitasId: k.id });
    }
    revalidatePath("/", "layout");
    return { ok: true, pesan: "Skala tersimpan." };
  } catch (e) {
    return galatUmum(e, fd);
  }
}

export async function hapusSub(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const user = await pastikanIzin("kriteria:kelola");
    const id = Number(fd.get("id"));
    const s = await db.subKriteria.findUnique({ where: { id }, include: { kriteria: true, _count: { select: { penilaian: true } } } });
    if (!s) throw new GalatBisnis("Sub-kriteria tidak ditemukan.");
    if (s._count.penilaian > 0) throw new GalatBisnis(`Skala ini dipakai ${s._count.penilaian} pendaftar dan tidak bisa dihapus.`);
    await db.subKriteria.delete({ where: { id } });
    await catatLog({ userId: user.id, kategori: "KRITERIA", deskripsi: `menghapus skala ${s.kriteria.kode} "${s.keterangan}"`, entitas: "kriteria", entitasId: s.kriteriaId });
    revalidatePath("/", "layout");
    return { ok: true, pesan: "Skala dihapus." };
  } catch (e) {
    return galatUmum(e, fd);
  }
}
