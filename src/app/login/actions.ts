"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { akhiriSesi, catatGagalLogin, cekBatasLogin, mulaiSesi, resetGagalLogin } from "@/lib/auth";
import { catatLog } from "@/lib/audit";
import type { HasilAksi } from "@/lib/aksi";

const skema = z.object({
  email: z.email("Format email belum benar.").max(150),
  sandi: z.string().min(1, "Kata sandi wajib diisi.").max(200),
});

// Hash palsu supaya waktu respons sama walau email tidak terdaftar.
const HASH_PALSU = bcrypt.hashSync("bukan-kata-sandi-siapa-pun", 10);

export async function masuk(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  const data = skema.safeParse({ email: String(fd.get("email") ?? "").trim().toLowerCase(), sandi: fd.get("sandi") });
  if (!data.success) {
    const galat: Record<string, string> = {};
    for (const i of data.error.issues) galat[String(i.path[0])] ??= i.message;
    return { ok: false, galat, nilai: { email: String(fd.get("email") ?? "") } };
  }

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "lokal";
  const kunci = `${data.data.email}|${ip}`;
  const batas = cekBatasLogin(kunci);
  if (batas.diblokir) {
    return { ok: false, pesan: `Terlalu banyak percobaan gagal. Coba lagi dalam ${batas.menit} menit.`, nilai: { email: data.data.email } };
  }

  const user = await db.user.findUnique({ where: { email: data.data.email } });
  const cocok = await bcrypt.compare(data.data.sandi, user?.passwordHash ?? HASH_PALSU);
  if (!user || !cocok) {
    catatGagalLogin(kunci);
    return { ok: false, pesan: "Email atau kata sandi salah. Coba lagi atau hubungi admin.", nilai: { email: data.data.email } };
  }
  if (!user.aktif) {
    return { ok: false, pesan: "Akun Anda dinonaktifkan. Hubungi admin.", nilai: { email: data.data.email } };
  }

  resetGagalLogin(kunci);
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await catatLog({ userId: user.id, kategori: "AKUN", deskripsi: "masuk ke sistem", entitas: "user", entitasId: user.id });
  await mulaiSesi(user);
  redirect("/dashboard");
}

export async function keluar() {
  await akhiriSesi();
  redirect("/login");
}
