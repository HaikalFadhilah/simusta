import type { JenisKriteria, Periode, Prisma } from "@prisma/client";
import { db } from "./db";
import { catatLog } from "./audit";
import { GalatBisnis } from "./aksi";
import { hitungSaw, statusOtomatis, totalBobotValid, SawError } from "./saw";

export async function periodeAktif(): Promise<Periode | null> {
  return db.periode.findFirst({ where: { status: "AKTIF" }, orderBy: { tanggalMulai: "desc" } });
}

/** Periode dari query `?periode=`, jatuh ke periode aktif, lalu periode terbaru. */
export async function periodeDipilih(param?: string): Promise<Periode | null> {
  const id = Number(param);
  if (Number.isInteger(id) && id > 0) {
    const p = await db.periode.findUnique({ where: { id } });
    if (p) return p;
  }
  return (await periodeAktif()) ?? (await db.periode.findFirst({ orderBy: { tanggalMulai: "desc" } }));
}

export function pastikanBelumFinal(p: Pick<Periode, "finalizedAt" | "status" | "nama">) {
  if (p.finalizedAt) throw new GalatBisnis(`Hasil periode ${p.nama} sudah difinalisasi dan tidak bisa diubah.`);
  if (p.status === "SELESAI") throw new GalatBisnis(`Periode ${p.nama} sudah ditutup.`);
}

export async function perhitunganTerakhir(periodeId: number) {
  return db.perhitungan.findFirst({ where: { periodeId }, orderBy: { createdAt: "desc" } });
}

/** Jumlah pendaftar dengan nilai lengkap di periode tsb. */
export async function ringkasanPenilaian(periodeId: number) {
  const jumlahKriteria = await db.kriteria.count();
  const kelompok = await db.penilaian.groupBy({
    by: ["pendaftarId"],
    where: { pendaftar: { periodeId } },
    _count: { _all: true },
  });
  const lengkap = jumlahKriteria === 0 ? 0 : kelompok.filter((k) => k._count._all >= jumlahKriteria).length;
  const total = await db.pendaftar.count({ where: { periodeId } });
  return { total, lengkap, belum: total - lengkap, jumlahKriteria };
}

export interface SnapshotPerhitungan {
  kuota: number;
  kriteria: {
    id: number;
    kode: string;
    nama: string;
    bobot: number;
    jenis: JenisKriteria;
    w: number;
    max: number;
    min: number;
  }[];
  alternatif: {
    id: number;
    nama: string;
    x: number[];
    r: number[];
    wr: number[];
    v: number;
    peringkat: number;
  }[];
  dikecualikan: { id: number; nama: string; kurang: number }[];
}

/**
 * Jalankan SAW untuk satu periode dan simpan hasilnya.
 * Status manual (override) dari perhitungan sebelumnya dibawa ke hasil baru.
 */
export async function jalankanPerhitungan(periodeId: number, userId: number) {
  const periode = await db.periode.findUnique({ where: { id: periodeId } });
  if (!periode) throw new GalatBisnis("Periode tidak ditemukan.");
  pastikanBelumFinal(periode);

  const kriteria = await db.kriteria.findMany({ orderBy: [{ urutan: "asc" }, { kode: "asc" }] });
  if (kriteria.length === 0) throw new GalatBisnis("Belum ada kriteria. Tambahkan kriteria dulu.");
  if (!totalBobotValid(kriteria.map((k) => k.bobot))) {
    const total = kriteria.reduce((s, k) => s + k.bobot, 0);
    throw new GalatBisnis(`Total bobot kriteria ${total}%, harus 100%.`);
  }

  const pendaftar = await db.pendaftar.findMany({
    where: { periodeId },
    select: { id: true, nama: true, penilaian: { select: { kriteriaId: true, subKriteria: { select: { nilai: true } } } } },
    orderBy: { id: "asc" },
  });

  const lengkap: { id: number; nama: string; nilai: Record<number, number> }[] = [];
  const dikecualikan: SnapshotPerhitungan["dikecualikan"] = [];
  for (const p of pendaftar) {
    const nilai: Record<number, number> = {};
    for (const n of p.penilaian) nilai[n.kriteriaId] = n.subKriteria.nilai;
    const kurang = kriteria.filter((k) => nilai[k.id] === undefined).length;
    if (kurang === 0) lengkap.push({ id: p.id, nama: p.nama, nilai });
    else dikecualikan.push({ id: p.id, nama: p.nama, kurang });
  }
  if (lengkap.length === 0) throw new GalatBisnis("Belum ada pendaftar dengan nilai lengkap.");

  let hasil;
  try {
    hasil = hitungSaw(
      kriteria.map((k) => ({ id: k.id, kode: k.kode, nama: k.nama, bobot: k.bobot, jenis: k.jenis })),
      lengkap,
    );
  } catch (e) {
    if (e instanceof SawError) throw new GalatBisnis(e.message);
    throw e;
  }

  const sebelumnya = await perhitunganTerakhir(periodeId);
  const override = sebelumnya
    ? await db.hasilSeleksi.findMany({ where: { perhitunganId: sebelumnya.id, override: true } })
    : [];
  const overrideMap = new Map(override.map((o) => [o.pendaftarId, o]));

  const snapshot: SnapshotPerhitungan = {
    kuota: periode.kuota,
    kriteria: hasil.kriteria.map(({ id, kode, nama, bobot, jenis, w, max, min }) => ({ id, kode, nama, bobot, jenis, w, max, min })),
    alternatif: hasil.alternatif,
    dikecualikan,
  };

  const baru = await db.$transaction(async (tx) => {
    const ph = await tx.perhitungan.create({
      data: {
        periodeId,
        createdById: userId,
        jumlahAlternatif: lengkap.length,
        dikecualikan: dikecualikan.length,
        snapshot: snapshot as unknown as Prisma.InputJsonValue,
      },
    });
    await tx.hasilSeleksi.createMany({
      data: hasil.alternatif.map((a) => {
        const otomatis = statusOtomatis(a.peringkat, periode.kuota);
        const o = overrideMap.get(a.id);
        return {
          perhitunganId: ph.id,
          pendaftarId: a.id,
          skor: a.v,
          peringkat: a.peringkat,
          statusOtomatis: otomatis,
          status: o ? o.status : otomatis,
          override: Boolean(o),
          alasanOverride: o?.alasanOverride ?? null,
          overrideById: o?.overrideById ?? null,
          overrideAt: o?.overrideAt ?? null,
        };
      }),
    });
    await catatLog(
      {
        userId,
        kategori: "PERHITUNGAN",
        deskripsi: `menjalankan perhitungan SAW untuk ${lengkap.length} alternatif di periode ${periode.nama}`,
        entitas: "periode",
        entitasId: periodeId,
        detail: { perhitunganId: ph.id, dikecualikan: dikecualikan.length, overrideDibawa: overrideMap.size },
      },
      tx,
    );
    return ph;
  });

  return { perhitungan: baru, jumlah: lengkap.length, dikecualikan: dikecualikan.length };
}

/** Apakah data berubah setelah perhitungan terakhir (perlu hitung ulang)? */
export async function perluHitungUlang(periodeId: number, sejak: Date): Promise<boolean> {
  const [k, s, n, p] = await Promise.all([
    db.kriteria.count({ where: { updatedAt: { gt: sejak } } }),
    db.subKriteria.count({ where: { updatedAt: { gt: sejak } } }),
    db.penilaian.count({ where: { updatedAt: { gt: sejak }, pendaftar: { periodeId } } }),
    db.pendaftar.count({ where: { periodeId, createdAt: { gt: sejak } } }),
  ]);
  return k + s + n + p > 0;
}
