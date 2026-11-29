import { describe, expect, it } from "vitest";
import { hitungSaw, SawError, statusOtomatis, totalBobotValid, type SawKriteria } from "./saw";

const kriteria: SawKriteria[] = [
  { id: 1, kode: "C1", nama: "Penghasilan", bobot: 30, jenis: "COST" },
  { id: 2, kode: "C2", nama: "Tanggungan", bobot: 25, jenis: "BENEFIT" },
  { id: 3, kode: "C3", nama: "Tempat tinggal", bobot: 20, jenis: "BENEFIT" },
  { id: 4, kode: "C4", nama: "Pekerjaan", bobot: 15, jenis: "BENEFIT" },
  { id: 5, kode: "C5", nama: "Kesehatan", bobot: 10, jenis: "BENEFIT" },
];

const alt = (id: number, nama: string, nilai: number[]) => ({
  id,
  nama,
  nilai: Object.fromEntries(nilai.map((v, j) => [j + 1, v])),
});

describe("hitungSaw — contoh perhitungan manual", () => {
  // Contoh yang sama ditulis di README untuk dicocokkan dengan hitungan tangan.
  //        C1 C2 C3 C4 C5
  // A1      1  4  4  4  5
  // A2      2  5  3  5  4
  // A3      1  5  5  4  4
  const hasil = hitungSaw(kriteria, [
    alt(1, "A1", [1, 4, 4, 4, 5]),
    alt(2, "A2", [2, 5, 3, 5, 4]),
    alt(3, "A3", [1, 5, 5, 4, 4]),
  ]);

  it("menormalisasi bobot menjadi total 1", () => {
    expect(hasil.kriteria.map((k) => k.w)).toEqual([0.3, 0.25, 0.2, 0.15, 0.1]);
  });

  it("mencari max dan min tiap kolom", () => {
    expect(hasil.kriteria.map((k) => [k.min, k.max])).toEqual([
      [1, 2],
      [4, 5],
      [3, 5],
      [4, 5],
      [4, 5],
    ]);
  });

  it("menormalisasi cost dengan min/x dan benefit dengan x/max", () => {
    const a2 = hasil.alternatif.find((a) => a.id === 2)!;
    expect(a2.r).toEqual([0.5, 1, 0.6, 1, 0.8]);
  });

  it("menghitung nilai preferensi V", () => {
    const v = Object.fromEntries(hasil.alternatif.map((a) => [a.nama, a.v]));
    expect(v.A1).toBeCloseTo(0.88, 10);
    expect(v.A2).toBeCloseTo(0.75, 10);
    expect(v.A3).toBeCloseTo(0.95, 10);
  });

  it("mengurutkan peringkat dari V terbesar", () => {
    expect(hasil.alternatif.map((a) => [a.nama, a.peringkat])).toEqual([
      ["A3", 1],
      ["A1", 2],
      ["A2", 3],
    ]);
  });
});

describe("hitungSaw — aturan tambahan", () => {
  it("hasil sama walau bobot tidak ditulis dalam persen", () => {
    const desimal = kriteria.map((k) => ({ ...k, bobot: k.bobot / 100 }));
    const a = hitungSaw(kriteria, [alt(1, "A", [1, 4, 4, 4, 5]), alt(2, "B", [2, 5, 3, 5, 4])]);
    const b = hitungSaw(desimal, [alt(1, "A", [1, 4, 4, 4, 5]), alt(2, "B", [2, 5, 3, 5, 4])]);
    expect(b.alternatif.map((x) => x.v)).toEqual(a.alternatif.map((x) => x.v));
  });

  it("memecah skor seri dengan kontribusi kriteria berbobot terbesar", () => {
    // Dua bobot sama 50:50 → V seri; pemenang ditentukan kriteria pertama (urutan).
    const k2: SawKriteria[] = [
      { id: 1, kode: "C1", nama: "A", bobot: 60, jenis: "BENEFIT" },
      { id: 2, kode: "C2", nama: "B", bobot: 40, jenis: "BENEFIT" },
    ];
    // P: r = [2/3, 1]   → V = 0.4 + 0.4 = 0.8
    // Q: r = [1, 0.5]   → V = 0.6 + 0.2 = 0.8  (seri), tapi C1 Q lebih besar
    const h = hitungSaw(k2, [
      { id: 1, nama: "P", nilai: { 1: 2, 2: 4 } },
      { id: 2, nama: "Q", nilai: { 1: 3, 2: 2 } },
    ]);
    expect(h.alternatif[0].v).toBeCloseTo(h.alternatif[1].v, 12);
    expect(h.alternatif.map((a) => a.nama)).toEqual(["Q", "P"]);
  });

  it("satu alternatif tetap bisa dihitung (r cost = 1, r benefit = 1)", () => {
    const h = hitungSaw(kriteria, [alt(1, "Tunggal", [3, 2, 2, 2, 2])]);
    expect(h.alternatif[0].v).toBeCloseTo(1, 12);
    expect(h.alternatif[0].peringkat).toBe(1);
  });

  it("menolak nilai yang belum diisi", () => {
    expect(() =>
      hitungSaw(kriteria, [{ id: 1, nama: "Kurang", nilai: { 1: 1, 2: 2 } }]),
    ).toThrowError(SawError);
  });

  it("menolak nilai nol atau negatif", () => {
    expect(() => hitungSaw(kriteria, [alt(1, "Nol", [0, 1, 1, 1, 1])])).toThrowError(/lebih dari 0/);
  });

  it("menolak daftar kosong", () => {
    expect(() => hitungSaw([], [alt(1, "A", [1])])).toThrowError(SawError);
    expect(() => hitungSaw(kriteria, [])).toThrowError(SawError);
  });
});

describe("helper", () => {
  it("statusOtomatis mengikuti kuota", () => {
    expect(statusOtomatis(40, 40)).toBe("LOLOS");
    expect(statusOtomatis(41, 40)).toBe("TIDAK_LOLOS");
  });

  it("totalBobotValid mentoleransi pembulatan", () => {
    expect(totalBobotValid([30, 25, 20, 15, 10])).toBe(true);
    expect(totalBobotValid([33.33, 33.33, 33.34])).toBe(true);
    expect(totalBobotValid([30, 25, 20, 15, 5])).toBe(false);
  });
});
