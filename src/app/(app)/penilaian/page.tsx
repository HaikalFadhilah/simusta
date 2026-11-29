import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Search } from "lucide-react";
import { wajibMasuk } from "@/lib/auth";
import { boleh } from "@/lib/rbac";
import { db } from "@/lib/db";
import { maskNik } from "@/lib/format";
import { idNilaiLengkap } from "@/lib/pendaftar";
import { periodeAktif } from "@/lib/seleksi";
import { buatQuery, Kartu, KepalaHalaman, Kosong, LinkTombol, NavTab, Paginasi, Pemberitahuan, Progres, tombol } from "@/components/ui";
import { EditorPenilaian, type BarisNilai, type KolomKriteria } from "./editor";

export const metadata: Metadata = { title: "Penilaian" };

const PER_HALAMAN = 15;

export default async function HalamanPenilaian({ searchParams }: { searchParams: Promise<{ filter?: string; q?: string; hal?: string }> }) {
  const user = await wajibMasuk();
  const sp = await searchParams;
  const periode = await periodeAktif();

  if (!periode) {
    return (
      <>
        <KepalaHalaman judul="Penilaian" />
        <Kosong judul="Belum ada periode aktif" aksi={<LinkTombol href="/periode" varian="primary">Buka periode</LinkTombol>} />
      </>
    );
  }

  const bolehUbah = boleh(user.role, "penilaian:kelola") && !periode.finalizedAt;
  const filter = sp.filter === "belum" ? "belum" : "semua";
  const q = (sp.q ?? "").trim().slice(0, 100);
  const hal = Math.max(1, Number(sp.hal) || 1);

  const [kriteriaDb, lengkapIds, total] = await Promise.all([
    db.kriteria.findMany({ orderBy: [{ urutan: "asc" }, { kode: "asc" }], include: { subKriteria: { orderBy: { nilai: "asc" } } } }),
    idNilaiLengkap(periode.id),
    db.pendaftar.count({ where: { periodeId: periode.id } }),
  ]);

  const digit = q.replace(/\D/g, "");
  const where: Prisma.PendaftarWhereInput = {
    periodeId: periode.id,
    ...(filter === "belum" ? { id: { notIn: lengkapIds } } : {}),
    ...(q ? { OR: [{ nama: { contains: q } }, ...(digit.length >= 3 ? [{ nik: { contains: digit } }] : [])] } : {}),
  };
  const [jumlah, pendaftar] = await Promise.all([
    db.pendaftar.count({ where }),
    db.pendaftar.findMany({ where, orderBy: [{ nama: "asc" }, { id: "asc" }], skip: (hal - 1) * PER_HALAMAN, take: PER_HALAMAN, include: { penilaian: { select: { kriteriaId: true, subKriteriaId: true } } } }),
  ]);

  const kriteria: KolomKriteria[] = kriteriaDb.map((k) => ({ id: k.id, kode: k.kode, nama: k.nama, jenis: k.jenis, bobot: k.bobot, sub: k.subKriteria.map((s) => ({ id: s.id, keterangan: s.keterangan, nilai: s.nilai })) }));
  const baris: BarisNilai[] = pendaftar.map((p) => ({ id: p.id, nama: p.nama, nik: maskNik(p.nik), nilai: Object.fromEntries(p.penilaian.map((n) => [n.kriteriaId, n.subKriteriaId])) }));

  const tanpaSkala = kriteria.filter((k) => k.sub.length === 0);
  const lengkap = lengkapIds.length;
  const kueri = { filter: filter === "belum" ? "belum" : undefined, q: q || undefined };

  return (
    <>
      <KepalaHalaman
        judul="Penilaian"
        meta={`${lengkap} dari ${total} pendaftar dinilai lengkap${!bolehUbah ? (periode.finalizedAt ? " · periode sudah final" : " · hanya admin & amil yang dapat mengubah") : ""}`}
      />
      <Progres nilai={lengkap} maks={total} label="Kemajuan penilaian" className="-mt-6" />

      {tanpaSkala.length > 0 && (
        <Pemberitahuan nada="warning">
          Kriteria {tanpaSkala.map((k) => k.kode).join(", ")} belum punya skala nilai.{" "}
          <Link href={`/sub-kriteria?k=${tanpaSkala[0].id}`} className="font-medium underline">Tambahkan skala</Link>
        </Pemberitahuan>
      )}

      <div className="flex flex-col gap-6">
        <NavTab
          label="Saring"
          item={[
            { href: `/penilaian${buatQuery({ q: q || undefined }, {})}`, label: "Semua", jumlah: total, aktif: filter === "semua" },
            { href: `/penilaian${buatQuery({ q: q || undefined }, { filter: "belum" })}`, label: "Belum lengkap", jumlah: total - lengkap, aktif: filter === "belum" },
          ]}
        />
        <form role="search" className="flex gap-2 sm:max-w-md">
          {filter === "belum" && <input type="hidden" name="filter" value="belum" />}
          <div className="relative flex-1">
            <label htmlFor="cari-nilai" className="sr-only">Cari nama atau NIK</label>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
            <input id="cari-nilai" name="q" type="search" defaultValue={q} placeholder="Cari nama atau NIK" className="kontrol pl-9" />
          </div>
          <button type="submit" className={tombol("secondary")}>Cari</button>
        </form>

        {baris.length === 0 ? (
          <Kartu>
            {filter === "belum" && !q ? (
              <Kosong judul="Semua pendaftar sudah dinilai lengkap" deskripsi="Lanjutkan ke perhitungan SAW." aksi={<LinkTombol href="/perhitungan" varian="primary">Buka perhitungan</LinkTombol>} />
            ) : (
              <Kosong judul="Tidak ada pendaftar yang cocok" />
            )}
          </Kartu>
        ) : (
          <Kartu rapat>
            <EditorPenilaian kriteria={kriteria} baris={baris} bolehUbah={bolehUbah} />
            <div className="px-5 sm:px-6">
              <Paginasi halaman={hal} perHalaman={PER_HALAMAN} total={jumlah} href={(h) => `/penilaian${buatQuery(kueri, { hal: h === 1 ? undefined : h })}`} />
            </div>
          </Kartu>
        )}
      </div>
    </>
  );
}
