/** Aman di-import dari komponen client (tanpa dependensi server). */

/** Bentuk balikan server action untuk formulir (dipakai dengan useActionState). */
export interface HasilAksi {
  ok?: boolean;
  pesan?: string;
  galat?: Record<string, string>;
  /** Data tambahan sekali pakai (mis. kata sandi sementara). */
  data?: Record<string, string>;
  /**
   * Nilai yang dikirim, dikembalikan saat galat. React 19 mereset form setelah
   * action selesai; field memakai ini sebagai defaultValue supaya isian tidak hilang.
   */
  nilai?: Record<string, string>;
}

export const AWAL: HasilAksi = {};
