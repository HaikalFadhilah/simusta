import type { Metadata } from "next";
import Link from "next/link";
import type { Asnaf, Prisma } from "@prisma/client";
import { Search } from "lucide-react";
import { wajibMasuk } from "@/lib/auth";
import { boleh } from "@/lib/rbac";
import { db } from "@/lib/db";
import { ASNAF_LABEL, formatRupiah, inisial, maskNik } from "@/lib/format";
import { ASNAF, DOKUMEN_KURANG, idNilaiLengkap, JENIS_DOKUMEN } from "@/lib/pendaftar";
import { periodeAktif } from "@/lib/seleksi";
import { Modal } from "@/components/klien";
import { buatQuery, Kartu, KepalaHalaman, Kosong, LinkTombol, NavTab, Paginasi, tombol } from "@/components/ui";
import { FormImpor, TabelPendaftar, type BarisPendaftar } from "./tabel";

export const metadata: Metadata = { title: "Pendaftar" };

const PER_HALAMAN = 15;
const TAB = ["semua", "lengkap", "belum", "dokumen"] as const;
const LABEL_TAB = { semua: "Semua", lengkap: "Nilai lengkap", belum: "Belum lengkap", dokumen: "Dokumen kurang" };
const LABEL_DOK = { KTP: "KTP", KK: "KK", SKTM: "SKTM" } as const;

type Cari = { tab?: string; q?: string; asnaf?: string; kec?: string; hal?: string };

export default async function HalamanPendaftar({ searchParams }: { searchParams: Promise<Cari> }) {
  const user = await wajibMasuk();
  const sp = await searchParams;
  const kelola = boleh(user.role, "pendaftar:kelola");
  const periode = await periodeAktif();

  if (!periode) {
    return (
      <>
        <KepalaHalaman judul="Pendaftar" />
        <Kosong judul="Belum ada periode aktif" deskripsi="Pendaftar dicatat per periode. Aktifkan periode dulu." aksi={<LinkTombol href="/periode" varian="primary">Buka periode</LinkTombol>} />
      </>
    );
  }

  const tab = (TAB as readonly string[]).includes(sp.tab ?? "") ? (sp.tab as (typeof TAB)[number]) : "semua";
  const q = (sp.q ?? "").trim().slice(0, 100);
  const asnaf = (ASNAF as readonly string[]).includes(sp.asnaf ?? "") ? (sp.asnaf as Asnaf) : undefined;
  const kec = (sp.kec ?? "").slice(0, 60);
  const hal = Math.max(1, Number(sp.hal) || 1);

  const [lengkapIds, jumlahKriteria, kecamatan] = await Promise.all([
    idNilaiLengkap(periode.id),
    db.kriteria.count(),
    db.pendaftar.findMany({ where: { periodeId: periode.id }, distinct: ["kecamatan"], select: { kecamatan: true }, orderBy: { kecamatan: "asc" } }),
  ]);

  const dasar: Prisma.PendaftarWhereInput = { periodeId: periode.id };
  const filterTab: Record<(typeof TAB)[number], Prisma.PendaftarWhereInput> = {
    semua: {},
    lengkap: { id: { in: lengkapIds } },
    belum: { id: { notIn: lengkapIds } },
    dokumen: DOKUMEN_KURANG,
  };
  const digit = q.replace(/\D/g, "");
  const where: Prisma.PendaftarWhereInput = {
    AND: [
      dasar,
      filterTab[tab],
      q ? { OR: [{ nama: { contains: q } }, ...(digit.length >= 3 ? [{ nik: { contains: digit } }] : [])] } : {},
      asnaf ? { asnaf } : {},
      kec ? { kecamatan: kec } : {},
    ],
  };

  const [jumlahTab, total, data] = await Promise.all([
    Promise.all(TAB.map((t) => db.pendaftar.count({ where: { AND: [dasar, filterTab[t]] } }))),
    db.pendaftar.count({ where }),
    db.pendaftar.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (hal - 1) * PER_HALAMAN,
      take: PER_HALAMAN,
      include: { _count: { select: { penilaian: true } }, dokumen: { select: { jenis: true } } },
    }),
  ]);

  const baris: BarisPendaftar[] = data.map((p) => ({
    id: p.id,
    nama: p.nama,
    inisial: inisial(p.nama),
    nikMasked: maskNik(p.nik),
    asnaf: ASNAF_LABEL[p.asnaf],
    wilayah: `${p.kelurahan}, ${p.kecamatan}`,
    tanggungan: p.jumlahTanggungan,
    penghasilan: formatRupiah(p.penghasilan),
    terisi: Math.min(p._count.penilaian, jumlahKriteria),
    dokumenKurang: JENIS_DOKUMEN.filter((j) => !p.dokumen.some((d) => d.jenis === j)).map((j) => LABEL_DOK[j]),
  }));

  const kueri = { tab: tab === "semua" ? undefined : tab, q: q || undefined, asnaf, kec: kec || undefined };
  const adaFilter = Boolean(q || asnaf || kec);
  const bolehUbah = kelola && !periode.finalizedAt;

  return (
    <>
      <KepalaHalaman
        judul="Pendaftar"
        meta={`Periode ${periode.nama}${periode.finalizedAt ? " · hasil sudah final, data terkunci" : ""}`}
        aksi={
          bolehUbah && (
            <>
              <Modal label="Impor Excel" kelasPemicu={tombol("secondary")} judul="Impor pendaftar dari Excel">
                <FormImpor />
              </Modal>
              <LinkTombol href="/pendaftar/baru" varian="primary">Tambah pendaftar</LinkTombol>
            </>
          )
        }
      />

      <div className="flex flex-col gap-6">
        <NavTab
          label="Saring status"
          item={TAB.map((t, i) => ({
            href: `/pendaftar${buatQuery({ ...kueri, tab: undefined }, { tab: t === "semua" ? undefined : t })}`,
            label: LABEL_TAB[t],
            jumlah: jumlahTab[i],
            aktif: t === tab,
          }))}
        />

        <form role="search" className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {tab !== "semua" && <input type="hidden" name="tab" value={tab} />}
          <div className="relative sm:w-72">
            <label htmlFor="q" className="sr-only">Cari nama atau NIK</label>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
            <input id="q" name="q" type="search" defaultValue={q} placeholder="Cari nama atau NIK" className="kontrol pl-9" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <select name="asnaf" defaultValue={asnaf ?? ""} aria-label="Asnaf" className="kontrol sm:w-40">
              <option value="">Semua asnaf</option>
              {ASNAF.map((a) => (
                <option key={a} value={a}>{ASNAF_LABEL[a]}</option>
              ))}
            </select>
            <select name="kec" defaultValue={kec} aria-label="Kecamatan" className="kontrol sm:w-44">
              <option value="">Semua kecamatan</option>
              {kecamatan.map((k) => (
                <option key={k.kecamatan} value={k.kecamatan}>{k.kecamatan}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <button type="submit" className={tombol("secondary", "md", "flex-1 sm:flex-none")}>Terapkan</button>
            {adaFilter && (
              <Link href={`/pendaftar${buatQuery({}, { tab: tab === "semua" ? undefined : tab })}`} className={tombol("ghost", "md", "flex-1 sm:flex-none")}>
                Hapus filter
              </Link>
            )}
          </div>
        </form>

        {baris.length === 0 ? (
          <Kartu>
            {jumlahTab[0] === 0 ? (
              <Kosong
                judul="Belum ada pendaftar di periode ini"
                deskripsi="Tambahkan data mustahik satu per satu atau impor dari Excel."
                aksi={bolehUbah && <LinkTombol href="/pendaftar/baru" varian="primary">Tambah pendaftar</LinkTombol>}
              />
            ) : (
              <Kosong judul="Tidak ada yang cocok" deskripsi="Coba kata kunci lain atau hapus filter." />
            )}
          </Kartu>
        ) : (
          <Kartu rapat>
            <TabelPendaftar baris={baris} jumlahKriteria={jumlahKriteria} bolehUbah={bolehUbah} periodeId={periode.id} />
            <div className="px-5 sm:px-6">
              <Paginasi halaman={hal} perHalaman={PER_HALAMAN} total={total} href={(h) => `/pendaftar${buatQuery(kueri as Record<string, string | undefined>, { hal: h === 1 ? undefined : h })}`} />
            </div>
          </Kartu>
        )}
      </div>
    </>
  );
}
