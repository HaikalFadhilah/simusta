"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { pastikanIzin } from "@/lib/auth";
import { catatLog } from "@/lib/audit";
import { GalatBisnis, galatUmum, type HasilAksi } from "@/lib/aksi";
import { pastikanBelumFinal } from "@/lib/seleksi";

const skema = z
  .array(z.object({ pendaftarId: z.number().int().positive(), kriteriaId: z.number().int().positive(), subKriteriaId: z.number().int().positive() }))
  .min(1)
  .max(5000);

export async function simpanPenilaian(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const user = await pastikanIzin("penilaian:kelola");
    let mentah: unknown;
    try {
      mentah = JSON.parse(String(fd.get("perubahan") ?? "[]"));
    } catch {
      return { ok: false, pesan: "Data perubahan rusak. Muat ulang halaman." };
    }
    const hasil = skema.safeParse(mentah);
    if (!hasil.success) return { ok: false, pesan: "Tidak ada perubahan yang valid untuk disimpan." };
    const daftar = hasil.data;

    // Validasi: pendaftar ada & periodenya belum final; sub-kriteria milik kriteria yang benar.
    const pendaftarIds = [...new Set(daftar.map((d) => d.pendaftarId))];
    const pendaftar = await db.pendaftar.findMany({ where: { id: { in: pendaftarIds } }, include: { periode: true } });
    if (pendaftar.length !== pendaftarIds.length) throw new GalatBisnis("Sebagian pendaftar sudah tidak ada. Muat ulang halaman.");
    for (const p of pendaftar) pastikanBelumFinal(p.periode);

    const sub = await db.subKriteria.findMany({ where: { id: { in: [...new Set(daftar.map((d) => d.subKriteriaId))] } } });
    const subMap = new Map(sub.map((s) => [s.id, s]));
    for (const d of daftar) {
      if (subMap.get(d.subKriteriaId)?.kriteriaId !== d.kriteriaId) throw new GalatBisnis("Pilihan skala tidak cocok dengan kriterianya. Muat ulang halaman.");
    }

    await db.$transaction(async (tx) => {
      for (const d of daftar) {
        await tx.penilaian.upsert({
          where: { pendaftarId_kriteriaId: { pendaftarId: d.pendaftarId, kriteriaId: d.kriteriaId } },
          create: { ...d, updatedById: user.id },
          update: { subKriteriaId: d.subKriteriaId, updatedById: user.id },
        });
      }
      const namaMap = new Map(pendaftar.map((p) => [p.id, p.nama]));
      if (pendaftarIds.length === 1) {
        await catatLog(
          { userId: user.id, kategori: "PENILAIAN", deskripsi: `mengisi ${daftar.length} nilai kriteria untuk ${namaMap.get(pendaftarIds[0])}`, entitas: "pendaftar", entitasId: pendaftarIds[0] },
          tx,
        );
      } else {
        await catatLog({ userId: user.id, kategori: "PENILAIAN", deskripsi: `mengisi ${daftar.length} nilai kriteria untuk ${pendaftarIds.length} pendaftar`, detail: { pendaftar: pendaftarIds.map((id) => namaMap.get(id) ?? id) } }, tx);
      }
    });

    revalidatePath("/", "layout");
    return { ok: true, pesan: `${daftar.length} nilai tersimpan.` };
  } catch (e) {
    return galatUmum(e);
  }
}
