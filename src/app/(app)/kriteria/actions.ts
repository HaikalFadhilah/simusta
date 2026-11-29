"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { pastikanIzin } from "@/lib/auth";
import { catatLog } from "@/lib/audit";
import { GalatBisnis, galatUmum, galatZod, nilaiForm, teks, type HasilAksi } from "@/lib/aksi";
import { totalBobotValid } from "@/lib/saw";

const skemaKriteria = z.object({
  kode: z
    .string()
    .min(1, "Kode wajib diisi.")
    .max(10)
    .regex(/^[A-Z][A-Z0-9]*$/, "Kode diawali huruf kapital, tanpa spasi (mis. C6)."),
  nama: z.string().min(3, "Nama minimal 3 karakter.").max(100),
  jenis: z.enum(["BENEFIT", "COST"], { error: "Pilih jenis kriteria." }),
  keterangan: z.string().max(255).optional(),
});

export async function simpanKriteria(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const user = await pastikanIzin("kriteria:kelola");
    const id = Number(fd.get("id")) || null;
    const hasil = skemaKriteria.safeParse({
      kode: teks(fd, "kode").toUpperCase(),
      nama: teks(fd, "nama"),
      jenis: teks(fd, "jenis"),
      keterangan: teks(fd, "keterangan") || undefined,
    });
    if (!hasil.success) return galatZod(hasil.error, fd);
    const d = hasil.data;

    const kembar = await db.kriteria.findFirst({ where: { kode: d.kode, ...(id ? { NOT: { id } } : {}) } });
    if (kembar) return { ok: false, galat: { kode: `Kode ${d.kode} sudah dipakai.` }, pesan: "Periksa kembali isian yang ditandai.", nilai: nilaiForm(fd) };

    if (id) {
      const lama = await db.kriteria.findUnique({ where: { id } });
      if (!lama) throw new GalatBisnis("Kriteria tidak ditemukan.");
      await db.kriteria.update({ where: { id }, data: { ...d, keterangan: d.keterangan ?? null } });
      await catatLog({
        userId: user.id,
        kategori: "KRITERIA",
        deskripsi: `mengubah kriteria ${d.kode} ${d.nama}`,
        entitas: "kriteria",
        entitasId: id,
        detail: lama.jenis !== d.jenis ? { jenis: { dari: lama.jenis, menjadi: d.jenis } } : undefined,
      });
    } else {
      const urutan = (await db.kriteria.aggregate({ _max: { urutan: true } }))._max.urutan ?? 0;
      const baru = await db.kriteria.create({ data: { ...d, keterangan: d.keterangan ?? null, bobot: 0, urutan: urutan + 1 } });
      await catatLog({ userId: user.id, kategori: "KRITERIA", deskripsi: `menambah kriteria ${d.kode} ${d.nama} (bobot 0%, atur bobotnya)`, entitas: "kriteria", entitasId: baru.id });
    }
    revalidatePath("/", "layout");
    return { ok: true, pesan: id ? "Kriteria diperbarui." : "Kriteria ditambahkan. Jangan lupa atur bobot dan sub-kriterianya." };
  } catch (e) {
    return galatUmum(e, fd);
  }
}

export async function simpanBobot(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const user = await pastikanIzin("kriteria:kelola");
    const semua = await db.kriteria.findMany();
    const baru = new Map<number, number>();
    for (const k of semua) {
      const raw = teks(fd, `bobot_${k.id}`).replace(",", ".");
      const n = Number(raw);
      if (raw === "" || !Number.isFinite(n) || n < 0 || n > 100) {
        return { ok: false, pesan: `Bobot ${k.kode} harus angka 0–100.` };
      }
      baru.set(k.id, Math.round(n * 100) / 100);
    }
    if (!totalBobotValid([...baru.values()])) {
      const total = [...baru.values()].reduce((s, n) => s + n, 0);
      return { ok: false, pesan: `Total bobot ${total.toLocaleString("id-ID")}%. Harus tepat 100%.` };
    }

    const berubah = semua.filter((k) => k.bobot !== baru.get(k.id));
    if (berubah.length === 0) return { ok: true, pesan: "Tidak ada perubahan bobot." };

    await db.$transaction(async (tx) => {
      for (const k of berubah) await tx.kriteria.update({ where: { id: k.id }, data: { bobot: baru.get(k.id)! } });
      await catatLog(
        {
          userId: user.id,
          kategori: "KRITERIA",
          deskripsi:
            berubah.length === 1
              ? `mengubah bobot ${berubah[0].kode} ${berubah[0].nama} dari ${berubah[0].bobot}% menjadi ${baru.get(berubah[0].id)}%`
              : `mengubah bobot ${berubah.length} kriteria`,
          detail: Object.fromEntries(berubah.map((k) => [k.kode, { dari: k.bobot, menjadi: baru.get(k.id)! }])),
        },
        tx,
      );
    });
    revalidatePath("/", "layout");
    return { ok: true, pesan: "Bobot tersimpan. Jalankan ulang perhitungan agar hasil memakai bobot baru." };
  } catch (e) {
    return galatUmum(e, fd);
  }
}

export async function hapusKriteria(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const user = await pastikanIzin("kriteria:kelola");
    const id = Number(fd.get("id"));
    const k = await db.kriteria.findUnique({ where: { id }, include: { _count: { select: { penilaian: true } } } });
    if (!k) throw new GalatBisnis("Kriteria tidak ditemukan.");
    if (k._count.penilaian > 0) {
      throw new GalatBisnis(`${k.kode} sudah dipakai di ${k._count.penilaian} penilaian dan tidak bisa dihapus.`);
    }
    await db.kriteria.delete({ where: { id } });
    await catatLog({ userId: user.id, kategori: "KRITERIA", deskripsi: `menghapus kriteria ${k.kode} ${k.nama}` });
    revalidatePath("/", "layout");
    return { ok: true, pesan: `${k.kode} dihapus.` };
  } catch (e) {
    return galatUmum(e, fd);
  }
}
