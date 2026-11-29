import type { Role } from "@prisma/client";

/**
 * Hak akses per peran. Dipakai di UI (menyembunyikan tombol) DAN di server
 * action (menolak permintaan) — UI saja tidak cukup karena action bisa
 * dipanggil langsung.
 */
const IZIN = {
  "periode:kelola": ["ADMIN"],
  "kriteria:kelola": ["ADMIN"],
  "pendaftar:kelola": ["ADMIN", "AMIL"],
  "penilaian:kelola": ["ADMIN", "AMIL"],
  "perhitungan:jalankan": ["ADMIN", "AMIL"],
  "hasil:override": ["ADMIN", "PIMPINAN"],
  "hasil:finalisasi": ["PIMPINAN"],
  "laporan:buat": ["ADMIN", "AMIL", "PIMPINAN"],
  "log:lihat": ["ADMIN", "PIMPINAN"],
  "pengguna:kelola": ["ADMIN"],
} as const satisfies Record<string, readonly Role[]>;

export type Izin = keyof typeof IZIN;

export function boleh(role: Role, izin: Izin): boolean {
  return (IZIN[izin] as readonly Role[]).includes(role);
}
