"use server";

import { redirect } from "next/navigation";
import { pastikanIzin } from "@/lib/auth";
import { galatUmum, type HasilAksi } from "@/lib/aksi";
import { jalankanPerhitungan } from "@/lib/seleksi";

export async function aksiHitung(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const user = await pastikanIzin("perhitungan:jalankan");
    const periodeId = Number(fd.get("periodeId"));
    if (!Number.isInteger(periodeId)) return { ok: false, pesan: "Periode tidak valid." };
    await jalankanPerhitungan(periodeId, user.id);
  } catch (e) {
    return galatUmum(e);
  }
  redirect("/perhitungan?pesan=dihitung");
}
