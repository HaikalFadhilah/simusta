"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { mulaiSesi, pastikanMasuk } from "@/lib/auth";
import { catatLog } from "@/lib/audit";
import { galatUmum, type HasilAksi } from "@/lib/aksi";

const skema = z
  .object({
    sandiLama: z.string().min(1, "Masukkan kata sandi saat ini."),
    sandiBaru: z
      .string()
      .min(8, "Minimal 8 karakter.")
      .max(200)
      .regex(/[A-Za-z]/, "Harus mengandung huruf.")
      .regex(/\d/, "Harus mengandung angka."),
    sandiUlang: z.string(),
  })
  .refine((d) => d.sandiBaru === d.sandiUlang, { path: ["sandiUlang"], message: "Konfirmasi tidak sama." })
  .refine((d) => d.sandiBaru !== d.sandiLama, { path: ["sandiBaru"], message: "Kata sandi baru harus berbeda." });

export async function gantiSandi(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const saya = await pastikanMasuk();
    const h = skema.safeParse({ sandiLama: fd.get("sandiLama"), sandiBaru: fd.get("sandiBaru"), sandiUlang: fd.get("sandiUlang") });
    if (!h.success) {
      const galat: Record<string, string> = {};
      for (const i of h.error.issues) galat[String(i.path[0])] ??= i.message;
      return { ok: false, galat };
    }
    const u = await db.user.findUniqueOrThrow({ where: { id: saya.id } });
    if (!(await bcrypt.compare(h.data.sandiLama, u.passwordHash))) return { ok: false, galat: { sandiLama: "Kata sandi saat ini salah." } };

    const baru = await db.user.update({ where: { id: u.id }, data: { passwordHash: await bcrypt.hash(h.data.sandiBaru, 10) } });
    await catatLog({ userId: u.id, kategori: "AKUN", deskripsi: "mengganti kata sandi sendiri", entitas: "user", entitasId: u.id });
    // Sesi lain otomatis tidak berlaku; perbarui sesi perangkat ini.
    await mulaiSesi(baru);
  } catch (e) {
    return galatUmum(e);
  }
  redirect("/dashboard?pesan=sandi-diganti");
}
