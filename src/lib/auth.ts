import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Role, User } from "@prisma/client";
import { db } from "./db";
import { boleh, type Izin } from "./rbac";

export const SESSION_COOKIE = "spk_sesi";
const MAX_AGE_DETIK = 60 * 60 * 8; // 8 jam

export type PenggunaSesi = Pick<User, "id" | "nama" | "email" | "role">;

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    throw new Error("SESSION_SECRET belum diset (minimal 32 karakter) di .env");
  }
  return s;
}

/** Sidik jari hash kata sandi: sesi lama otomatis tidak berlaku setelah kata sandi diganti. */
function sidikSandi(passwordHash: string): string {
  return createHash("sha256").update(passwordHash).digest("base64url").slice(0, 16);
}

function tandatangani(data: string): string {
  return createHmac("sha256", secret()).update(data).digest("base64url");
}

interface Payload {
  uid: number;
  pv: string;
  exp: number;
}

export function buatToken(user: Pick<User, "id" | "passwordHash">, sekarang = Date.now()): string {
  const payload: Payload = { uid: user.id, pv: sidikSandi(user.passwordHash), exp: sekarang + MAX_AGE_DETIK * 1000 };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${data}.${tandatangani(data)}`;
}

export function bacaToken(token: string | undefined, sekarang = Date.now()): Payload | null {
  if (!token) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const diharapkan = Buffer.from(tandatangani(data));
  const diterima = Buffer.from(sig);
  if (diharapkan.length !== diterima.length || !timingSafeEqual(diharapkan, diterima)) return null;
  try {
    const p = JSON.parse(Buffer.from(data, "base64url").toString()) as Payload;
    if (typeof p.uid !== "number" || typeof p.exp !== "number" || p.exp < sekarang) return null;
    return p;
  } catch {
    return null;
  }
}

export async function mulaiSesi(user: Pick<User, "id" | "passwordHash">) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, buatToken(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_DETIK,
  });
}

export async function akhiriSesi() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

/** Pengguna yang sedang masuk, atau null. Dicache per request. */
export const penggunaSaatIni = cache(async (): Promise<PenggunaSesi | null> => {
  const jar = await cookies();
  const p = bacaToken(jar.get(SESSION_COOKIE)?.value);
  if (!p) return null;
  const user = await db.user.findUnique({ where: { id: p.uid } });
  if (!user || !user.aktif || sidikSandi(user.passwordHash) !== p.pv) return null;
  return { id: user.id, nama: user.nama, email: user.email, role: user.role };
});

/** Untuk halaman: alihkan ke login bila belum masuk. */
export async function wajibMasuk(): Promise<PenggunaSesi> {
  const user = await penggunaSaatIni();
  if (!user) redirect("/login");
  return user;
}

/** Untuk halaman yang butuh izin tertentu. */
export async function wajibIzin(izin: Izin): Promise<PenggunaSesi> {
  const user = await wajibMasuk();
  if (!boleh(user.role, izin)) redirect("/dashboard?pesan=akses-ditolak");
  return user;
}

export class AksesDitolak extends Error {
  constructor(message = "Anda tidak punya akses untuk tindakan ini.") {
    super(message);
    this.name = "AksesDitolak";
  }
}

/** Untuk server action: lempar error, jangan redirect diam-diam. */
export async function pastikanIzin(izin: Izin): Promise<PenggunaSesi> {
  const user = await penggunaSaatIni();
  if (!user) throw new AksesDitolak("Sesi berakhir. Silakan masuk lagi.");
  if (!boleh(user.role, izin)) throw new AksesDitolak();
  return user;
}

export async function pastikanMasuk(): Promise<PenggunaSesi> {
  const user = await penggunaSaatIni();
  if (!user) throw new AksesDitolak("Sesi berakhir. Silakan masuk lagi.");
  return user;
}

export function punyaIzin(role: Role, izin: Izin) {
  return boleh(role, izin);
}

// ── Pembatas percobaan login (di memori; cukup untuk satu server) ──
const percobaan = new Map<string, { gagal: number; sampai: number }>();
const BATAS_GAGAL = 5;
const JEDA_MS = 15 * 60 * 1000;

export function cekBatasLogin(kunci: string): { diblokir: boolean; menit: number } {
  const e = percobaan.get(kunci);
  if (!e || e.sampai < Date.now()) return { diblokir: false, menit: 0 };
  return { diblokir: e.gagal >= BATAS_GAGAL, menit: Math.ceil((e.sampai - Date.now()) / 60000) };
}

export function catatGagalLogin(kunci: string) {
  const e = percobaan.get(kunci);
  if (!e || e.sampai < Date.now()) {
    percobaan.set(kunci, { gagal: 1, sampai: Date.now() + JEDA_MS });
  } else {
    e.gagal += 1;
  }
}

export function resetGagalLogin(kunci: string) {
  percobaan.delete(kunci);
}
