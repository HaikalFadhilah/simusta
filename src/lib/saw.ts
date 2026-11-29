/**
 * Simple Additive Weighting (SAW).
 *
 * Langkah:
 *  1. Matriks keputusan X (nilai sub-kriteria tiap alternatif).
 *  2. Normalisasi R:
 *       benefit  r_ij = x_ij / max_i(x_ij)
 *       cost     r_ij = min_i(x_ij) / x_ij
 *  3. Nilai preferensi V_i = Σ_j w_j · r_ij, dengan w_j = bobot_j / Σ bobot.
 *  4. Peringkat dari V terbesar.
 *
 * Modul ini murni (tanpa database) supaya bisa diuji dan dicocokkan
 * dengan perhitungan manual.
 */

export type JenisKriteria = "BENEFIT" | "COST";

export interface SawKriteria {
  id: number;
  kode: string;
  nama: string;
  /** Bobot mentah (mis. persen). Dinormalisasi otomatis menjadi total 1. */
  bobot: number;
  jenis: JenisKriteria;
}

export interface SawAlternatif {
  id: number;
  nama: string;
  /** Nilai per kriteria, dikunci dengan id kriteria. */
  nilai: Record<number, number>;
}

export interface SawKriteriaHasil extends SawKriteria {
  /** Bobot ternormalisasi (Σ w = 1). */
  w: number;
  max: number;
  min: number;
}

export interface SawAlternatifHasil {
  id: number;
  nama: string;
  /** Nilai mentah sesuai urutan kriteria. */
  x: number[];
  /** Nilai ternormalisasi. */
  r: number[];
  /** w × r per kriteria. */
  wr: number[];
  /** Nilai preferensi. */
  v: number;
  peringkat: number;
}

export interface SawHasil {
  kriteria: SawKriteriaHasil[];
  /** Diurutkan berdasarkan peringkat (1 = terbaik). */
  alternatif: SawAlternatifHasil[];
}

export class SawError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SawError";
  }
}

const EPS = 1e-12;

export function hitungSaw(kriteria: SawKriteria[], alternatif: SawAlternatif[]): SawHasil {
  if (kriteria.length === 0) throw new SawError("Belum ada kriteria.");
  if (alternatif.length === 0) throw new SawError("Belum ada alternatif yang bisa dihitung.");

  const totalBobot = kriteria.reduce((s, k) => s + k.bobot, 0);
  if (!(totalBobot > 0)) throw new SawError("Total bobot kriteria harus lebih dari 0.");
  for (const k of kriteria) {
    if (!Number.isFinite(k.bobot) || k.bobot < 0) {
      throw new SawError(`Bobot ${k.kode} tidak valid.`);
    }
  }

  // Matriks X
  const x: number[][] = alternatif.map((a) =>
    kriteria.map((k) => {
      const v = a.nilai[k.id];
      if (v === undefined || v === null) {
        throw new SawError(`Nilai ${k.kode} untuk ${a.nama} belum diisi.`);
      }
      if (!Number.isFinite(v) || v <= 0) {
        throw new SawError(`Nilai ${k.kode} untuk ${a.nama} harus lebih dari 0.`);
      }
      return v;
    }),
  );

  const hasilKriteria: SawKriteriaHasil[] = kriteria.map((k, j) => {
    const kolom = x.map((baris) => baris[j]);
    return {
      ...k,
      w: k.bobot / totalBobot,
      max: Math.max(...kolom),
      min: Math.min(...kolom),
    };
  });

  const baris = alternatif.map((a, i) => {
    const r = x[i].map((nilai, j) => {
      const k = hasilKriteria[j];
      return k.jenis === "BENEFIT" ? nilai / k.max : k.min / nilai;
    });
    const wr = r.map((rij, j) => hasilKriteria[j].w * rij);
    const v = wr.reduce((s, n) => s + n, 0);
    return { id: a.id, nama: a.nama, x: x[i], r, wr, v, peringkat: 0 };
  });

  // Urutan pemecah seri: kontribusi kriteria berbobot terbesar lebih dulu.
  const urutanPrioritas = hasilKriteria
    .map((k, j) => ({ j, w: k.w }))
    .sort((a, b) => b.w - a.w || a.j - b.j)
    .map((p) => p.j);

  const terurut = [...baris].sort((a, b) => {
    if (Math.abs(b.v - a.v) > EPS) return b.v - a.v;
    for (const j of urutanPrioritas) {
      if (Math.abs(b.wr[j] - a.wr[j]) > EPS) return b.wr[j] - a.wr[j];
    }
    return a.nama.localeCompare(b.nama, "id") || a.id - b.id;
  });

  terurut.forEach((alt, i) => {
    alt.peringkat = i + 1;
  });

  return { kriteria: hasilKriteria, alternatif: terurut };
}

/** Peringkat 1..kuota dinyatakan lolos. */
export function statusOtomatis(peringkat: number, kuota: number): "LOLOS" | "TIDAK_LOLOS" {
  return peringkat <= kuota ? "LOLOS" : "TIDAK_LOLOS";
}

/** Toleransi pembulatan saat memeriksa total bobot = 100%. */
export function totalBobotValid(bobot: number[]): boolean {
  const total = bobot.reduce((s, b) => s + b, 0);
  return Math.abs(total - 100) < 0.01;
}
