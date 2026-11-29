"use server";

import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { pastikanIzin } from "@/lib/auth";
import { catatLog } from "@/lib/audit";
import { GalatBisnis, galatUmum, galatZod, teks, type HasilAksi } from "@/lib/aksi";
import { ROLE_LABEL } from "@/lib/format";

const HURUF = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
function sandiSementara(): string {
  let s = "";
  for (let i = 0; i < 12; i++) s += HURUF[randomInt(HURUF.length)];
  return s;
}

const skema = z.object({
  nama: z.string().min(3, "Nama minimal 3 karakter.").max(100),
  email: z.email("Format email belum benar.").max(150),
  role: z.enum(["ADMIN", "AMIL", "PIMPINAN"], { error: "Pilih peran." }),
});

export async function undangPengguna(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const admin = await pastikanIzin("pengguna:kelola");
    const h = skema.safeParse({ nama: teks(fd, "nama"), email: teks(fd, "email").toLowerCase(), role: teks(fd, "role") });
    if (!h.success) return galatZod(h.error, fd);
    if (await db.user.findUnique({ where: { email: h.data.email } })) {
      return { ok: false, pesan: "Periksa kembali isian yang ditandai.", galat: { email: "Email ini sudah terdaftar." }, nilai: { nama: h.data.nama, email: h.data.email, role: h.data.role } };
    }
    const sandi = sandiSementara();
    const u = await db.user.create({ data: { ...h.data, passwordHash: await bcrypt.hash(sandi, 10) } });
    await catatLog({ userId: admin.id, kategori: "AKUN", deskripsi: `membuat akun ${u.nama} sebagai ${ROLE_LABEL[u.role]}`, entitas: "user", entitasId: u.id });
    revalidatePath("/pengguna");
    return { ok: true, pesan: `Akun ${u.nama} dibuat.`, data: { email: u.email, sandi } };
  } catch (e) {
    return galatUmum(e, fd);
  }
}

async function adminAktifLain(kecuali: number) {
  return db.user.count({ where: { role: "ADMIN", aktif: true, NOT: { id: kecuali } } });
}

export async function ubahPeran(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const admin = await pastikanIzin("pengguna:kelola");
    const id = Number(fd.get("id"));
    const role = teks(fd, "role") as "ADMIN" | "AMIL" | "PIMPINAN";
    if (!["ADMIN", "AMIL", "PIMPINAN"].includes(role)) throw new GalatBisnis("Peran tidak valid.");
    if (id === admin.id) throw new GalatBisnis("Anda tidak bisa mengubah peran akun sendiri.");
    const u = await db.user.findUnique({ where: { id } });
    if (!u) throw new GalatBisnis("Pengguna tidak ditemukan.");
    if (u.role === "ADMIN" && role !== "ADMIN" && (await adminAktifLain(id)) === 0) throw new GalatBisnis("Harus ada minimal satu admin aktif.");
    if (u.role === role) return { ok: true, pesan: "Peran tidak berubah." };
    await db.user.update({ where: { id }, data: { role } });
    await catatLog({ userId: admin.id, kategori: "AKUN", deskripsi: `mengubah peran ${u.nama} dari ${ROLE_LABEL[u.role]} menjadi ${ROLE_LABEL[role]}`, entitas: "user", entitasId: id });
    revalidatePath("/pengguna");
    return { ok: true, pesan: `Peran ${u.nama} sekarang ${ROLE_LABEL[role]}.` };
  } catch (e) {
    return galatUmum(e);
  }
}

export async function resetSandi(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const admin = await pastikanIzin("pengguna:kelola");
    const id = Number(fd.get("id"));
    const u = await db.user.findUnique({ where: { id } });
    if (!u) throw new GalatBisnis("Pengguna tidak ditemukan.");
    if (id === admin.id) throw new GalatBisnis("Ganti kata sandi sendiri lewat menu Ubah kata sandi.");
    const sandi = sandiSementara();
    await db.user.update({ where: { id }, data: { passwordHash: await bcrypt.hash(sandi, 10) } });
    await catatLog({ userId: admin.id, kategori: "AKUN", deskripsi: `mengatur ulang kata sandi ${u.nama}`, entitas: "user", entitasId: id });
    return { ok: true, pesan: `Kata sandi ${u.nama} diatur ulang. Sesi lamanya otomatis berakhir.`, data: { email: u.email, sandi } };
  } catch (e) {
    return galatUmum(e);
  }
}

export async function aturAktif(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const admin = await pastikanIzin("pengguna:kelola");
    const id = Number(fd.get("id"));
    const aktif = fd.get("aktif") === "1";
    if (id === admin.id) throw new GalatBisnis("Anda tidak bisa menonaktifkan akun sendiri.");
    const u = await db.user.findUnique({ where: { id } });
    if (!u) throw new GalatBisnis("Pengguna tidak ditemukan.");
    if (!aktif && u.role === "ADMIN" && (await adminAktifLain(id)) === 0) throw new GalatBisnis("Harus ada minimal satu admin aktif.");
    await db.user.update({ where: { id }, data: { aktif } });
    await catatLog({ userId: admin.id, kategori: "AKUN", deskripsi: `${aktif ? "mengaktifkan" : "menonaktifkan"} akun ${u.nama}`, entitas: "user", entitasId: id });
    revalidatePath("/pengguna");
    return { ok: true, pesan: aktif ? `${u.nama} diaktifkan.` : `${u.nama} dinonaktifkan.` };
  } catch (e) {
    return galatUmum(e);
  }
}
