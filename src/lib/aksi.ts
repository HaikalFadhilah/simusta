import { Prisma } from "@prisma/client";
import type { ZodError } from "zod";
import { AksesDitolak } from "./auth";
import type { HasilAksi } from "./aksi-tipe";

export type { HasilAksi } from "./aksi-tipe";

const JANGAN_DIKEMBALIKAN = /sandi|password|token/i;

/** Nilai teks dari form untuk dikembalikan saat galat (tanpa file & kata sandi). */
export function nilaiForm(fd?: FormData): Record<string, string> | undefined {
  if (!fd) return undefined;
  const hasil: Record<string, string> = {};
  for (const [k, v] of fd.entries()) {
    if (typeof v === "string" && !k.startsWith("$") && !JANGAN_DIKEMBALIKAN.test(k)) hasil[k] = v;
  }
  return hasil;
}

export function galatZod(err: ZodError, fd?: FormData): HasilAksi {
  const galat: Record<string, string> = {};
  for (const issue of err.issues) {
    const kunci = String(issue.path[0] ?? "_");
    if (!galat[kunci]) galat[kunci] = issue.message;
  }
  return { ok: false, pesan: "Periksa kembali isian yang ditandai.", galat, nilai: nilaiForm(fd) };
}

/** Ubah error tak terduga menjadi pesan yang aman ditampilkan. */
export function galatUmum(e: unknown, fd?: FormData): HasilAksi {
  const nilai = nilaiForm(fd);
  if (e instanceof AksesDitolak) return { ok: false, pesan: e.message, nilai };
  if (e instanceof GalatBisnis) return { ok: false, pesan: e.message, nilai };
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
    return { ok: false, pesan: "Data yang sama sudah ada.", nilai };
  }
  console.error(e);
  return { ok: false, pesan: "Terjadi kesalahan di server. Coba lagi.", nilai };
}

/** Pelanggaran aturan bisnis yang pesannya aman untuk pengguna. */
export class GalatBisnis extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GalatBisnis";
  }
}

export function teks(fd: FormData, kunci: string): string {
  const v = fd.get(kunci);
  return typeof v === "string" ? v.trim() : "";
}
