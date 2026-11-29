"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { pastikanIzin } from "@/lib/auth";
import { catatLog } from "@/lib/audit";
import { GalatBisnis, galatUmum, galatZod, teks, type HasilAksi } from "@/lib/aksi";
import { pastikanBelumFinal, perhitunganTerakhir, perluHitungUlang } from "@/lib/seleksi";

const skema = z.object({
  hasilId: z.coerce.number().int().positive(),
  status: z.enum(["LOLOS", "TIDAK_LOLOS"], { error: "Pilih status." }),
  alasan: z.string().max(500, "Maksimal 500 karakter."),
});

export async function ubahStatusManual(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const user = await pastikanIzin("hasil:override");
    const h = skema.safeParse({ hasilId: teks(fd, "hasilId"), status: teks(fd, "status"), alasan: teks(fd, "alasan") });
    if (!h.success) return galatZod(h.error, fd);
    const d = h.data;

    const hasil = await db.hasilSeleksi.findUnique({ where: { id: d.hasilId }, include: { perhitungan: { include: { periode: true } }, pendaftar: true } });
    if (!hasil) throw new GalatBisnis("Data hasil tidak ditemukan.");
    pastikanBelumFinal(hasil.perhitungan.periode);
    const terakhir = await perhitunganTerakhir(hasil.perhitungan.periodeId);
    if (terakhir?.id !== hasil.perhitunganId) throw new GalatBisnis("Ada perhitungan yang lebih baru. Muat ulang halaman.");

    const kembaliOtomatis = d.status === hasil.statusOtomatis;
    if (!kembaliOtomatis && d.alasan.length < 10) {
      return { ok: false, pesan: "Periksa kembali isian yang ditandai.", galat: { alasan: "Tulis alasan minimal 10 karakter." }, nilai: { alasan: d.alasan, status: d.status } };
    }

    await db.$transaction(async (tx) => {
      await tx.hasilSeleksi.update({
        where: { id: hasil.id },
        data: kembaliOtomatis
          ? { status: d.status, override: false, alasanOverride: null, overrideById: null, overrideAt: null }
          : { status: d.status, override: true, alasanOverride: d.alasan, overrideById: user.id, overrideAt: new Date() },
      });
      await catatLog(
        {
          userId: user.id,
          kategori: "HASIL",
          deskripsi: kembaliOtomatis
            ? `mengembalikan status ${hasil.pendaftar.nama} ke hasil otomatis (${d.status === "LOLOS" ? "Lolos" : "Tidak lolos"})`
            : `mengubah status manual ${hasil.pendaftar.nama} menjadi ${d.status === "LOLOS" ? "Lolos" : "Tidak lolos"}`,
          entitas: "pendaftar",
          entitasId: hasil.pendaftarId,
          detail: { dari: hasil.status, menjadi: d.status, peringkat: hasil.peringkat, alasan: kembaliOtomatis ? null : d.alasan },
        },
        tx,
      );
    });
    revalidatePath("/", "layout");
    return { ok: true, pesan: kembaliOtomatis ? "Status dikembalikan ke hasil otomatis." : "Status diubah dan dicatat di log." };
  } catch (e) {
    return galatUmum(e, fd);
  }
}

export async function finalisasi(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const user = await pastikanIzin("hasil:finalisasi");
    const periodeId = Number(fd.get("periodeId"));
    const periode = await db.periode.findUnique({ where: { id: periodeId } });
    if (!periode) throw new GalatBisnis("Periode tidak ditemukan.");
    pastikanBelumFinal(periode);
    const ph = await perhitunganTerakhir(periodeId);
    if (!ph) throw new GalatBisnis("Belum ada perhitungan untuk difinalisasi.");
    if (await perluHitungUlang(periodeId, ph.createdAt)) {
      throw new GalatBisnis("Data berubah setelah perhitungan terakhir. Minta amil menghitung ulang sebelum finalisasi.");
    }
    const lolos = await db.hasilSeleksi.count({ where: { perhitunganId: ph.id, status: "LOLOS" } });
    await db.$transaction(async (tx) => {
      await tx.periode.update({ where: { id: periodeId }, data: { finalizedAt: new Date(), finalizedById: user.id } });
      await catatLog({ userId: user.id, kategori: "HASIL", deskripsi: `memfinalisasi hasil seleksi ${periode.nama} (${lolos} penerima)`, entitas: "periode", entitasId: periodeId, detail: { perhitunganId: ph.id, lolos } }, tx);
    });
    revalidatePath("/", "layout");
    return { ok: true, pesan: `Hasil ${periode.nama} difinalisasi. Data periode ini sekarang terkunci.` };
  } catch (e) {
    return galatUmum(e);
  }
}
