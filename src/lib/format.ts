import type { Asnaf, JenisDokumen, Role, StatusDokumen } from "@prisma/client";

const rupiah = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

export function formatRupiah(n: number): string {
  return `Rp ${rupiah.format(n)}`;
}

export function formatAngka(n: number): string {
  return rupiah.format(n);
}

/** 0,8650 */
export function formatSkor(n: number, digit = 4): string {
  return n.toLocaleString("id-ID", { minimumFractionDigits: digit, maximumFractionDigits: digit });
}

export function formatPersen(n: number, digit = 0): string {
  return `${n.toLocaleString("id-ID", { minimumFractionDigits: 0, maximumFractionDigits: digit })}%`;
}

/** Untuk kolom @db.Date (disimpan sebagai tengah malam UTC). */
export function formatTanggal(d: Date): string {
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** Untuk timestamp (createdAt dll.), ditampilkan dalam WIB. */
export function formatWaktu(d: Date): string {
  const tgl = d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
  const jam = d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
  return `${tgl}, ${jam.replace(".", ":")}`;
}

export function formatJam(d: Date): string {
  return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).replace(".", ":");
}

/** Kunci hari (YYYY-MM-DD) dalam WIB. */
export function hariWib(d: Date): string {
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

export function formatRentang(a: Date, b: Date): string {
  const opt = { timeZone: "UTC" } as const;
  const sameYear = a.getUTCFullYear() === b.getUTCFullYear();
  const kiri = a.toLocaleDateString("id-ID", { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }), ...opt });
  return `${kiri} – ${formatTanggal(b)}`;
}

/** 3674 0512 •••• 0012 */
export function maskNik(nik: string): string {
  if (nik.length < 12) return nik;
  return `${nik.slice(0, 4)} ${nik.slice(4, 8)} •••• ${nik.slice(-4)}`;
}

export function grupNik(nik: string): string {
  return nik.replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function inisial(nama: string): string {
  const kata = nama.replace(/^(H\.|Hj\.)\s*/i, "").trim().split(/\s+/).filter(Boolean);
  return ((kata[0]?.[0] ?? "") + (kata[1]?.[0] ?? kata[0]?.[1] ?? "")).toUpperCase();
}

export const ASNAF_LABEL: Record<Asnaf, string> = {
  FAKIR: "Fakir",
  MISKIN: "Miskin",
  AMIL: "Amil",
  MUALAF: "Mualaf",
  RIQAB: "Riqab",
  GHARIMIN: "Gharimin",
  FISABILILLAH: "Fisabilillah",
  IBNU_SABIL: "Ibnu sabil",
};

export const ASNAF_DESKRIPSI: Record<Asnaf, string> = {
  FAKIR: "Tidak punya penghasilan",
  MISKIN: "Penghasilan kurang mencukupi",
  AMIL: "Pengelola zakat",
  MUALAF: "Baru memeluk Islam",
  RIQAB: "Memerdekakan budak",
  GHARIMIN: "Terlilit utang",
  FISABILILLAH: "Di jalan Allah",
  IBNU_SABIL: "Musafir kehabisan bekal",
};

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Admin",
  AMIL: "Amil",
  PIMPINAN: "Pimpinan",
};

export const DOKUMEN_LABEL: Record<JenisDokumen, string> = {
  KTP: "KTP",
  KK: "Kartu Keluarga",
  SKTM: "Surat Keterangan Tidak Mampu",
};

export const STATUS_DOKUMEN_LABEL: Record<StatusDokumen, string> = {
  MENUNGGU: "Menunggu",
  TERVERIFIKASI: "Terverifikasi",
  PERLU_DICEK: "Perlu dicek",
};

export function formatUkuran(byte: number): string {
  if (byte < 1024 * 1024) return `${Math.max(1, Math.round(byte / 1024))} KB`;
  return `${(byte / (1024 * 1024)).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB`;
}

/** Tanggal input `YYYY-MM-DD` → Date tengah malam UTC (untuk kolom @db.Date). */
export function parseTanggalInput(s: string): Date {
  return new Date(`${s}T00:00:00.000Z`);
}

export function keTanggalInput(d: Date): string {
  return d.toISOString().slice(0, 10);
}
