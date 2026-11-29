import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import type { Asnaf, Prisma } from "@prisma/client";
import { Eye, PenLine, Search } from "lucide-react";
import { wajibMasuk } from "@/lib/auth";
import { boleh } from "@/lib/rbac";
import { db } from "@/lib/db";
import { ASNAF_LABEL, formatSkor, formatWaktu } from "@/lib/format";
import { ASNAF } from "@/lib/pendaftar";
import { periodeDipilih } from "@/lib/seleksi";
import { MenuTitik, Modal } from "@/components/klien";
import { Badge, buatQuery, cx, GridStatistik, itemMenu, Kartu, KepalaHalaman, Kosong, LinkTombol, NavTab, Paginasi, Pemberitahuan, Statistik, tombol } from "@/components/ui";
import { FormOverride, TombolFinalisasi, type DataOverride } from "./klien";

export const metadata: Metadata = { title: "Hasil seleksi" };

const PER_HALAMAN = 25;
type Cari = { periode?: string; status?: string; q?: string; asnaf?: string; hal?: string };

export default async function HalamanHasil({ searchParams }: { searchParams: Promise<Cari> }) {
  const user = await wajibMasuk();
  const sp = await searchParams;
  const periode = await periodeDipilih(sp.periode);
  const semuaPeriode = await db.periode.findMany({ where: { perhitungan: { some: {} } }, orderBy: { tanggalMulai: "desc" }, select: { id: true, nama: true } });

  const pemilih = semuaPeriode.length > 1 && (
    <form className="flex gap-2">
      <label htmlFor="periode" className="sr-only">Periode</label>
      <select id="periode" name="periode" defaultValue={periode?.id} className="kontrol w-auto">
        {semuaPeriode.map((p) => (
          <option key={p.id} value={p.id}>{p.nama}</option>
        ))}
      </select>
      <button type="submit" className={tombol("secondary")}>Tampilkan</button>
    </form>
  );

  const ph = periode ? await db.perhitungan.findFirst({ where: { periodeId: periode.id }, orderBy: { createdAt: "desc" } }) : null;
  if (!periode || !ph) {
    return (
      <>
        <KepalaHalaman judul="Hasil seleksi" aksi={pemilih} />
        <Kosong judul="Belum ada hasil" deskripsi="Hasil muncul setelah perhitungan SAW dijalankan." aksi={<LinkTombol href="/perhitungan" varian="primary">Buka perhitungan</LinkTombol>} />
      </>
    );
  }

  const final = Boolean(periode.finalizedAt);
  const bolehOverride = boleh(user.role, "hasil:override") && !final;
  const status = sp.status === "lolos" ? "LOLOS" : sp.status === "tidak" ? "TIDAK_LOLOS" : undefined;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const asnaf = (ASNAF as readonly string[]).includes(sp.asnaf ?? "") ? (sp.asnaf as Asnaf) : undefined;
  const hal = Math.max(1, Number(sp.hal) || 1);
  const digit = q.replace(/\D/g, "");
  const where: Prisma.HasilSeleksiWhereInput = {
    perhitunganId: ph.id,
    ...(status ? { status } : {}),
    pendaftar: {
      ...(asnaf ? { asnaf } : {}),
      ...(q ? { OR: [{ nama: { contains: q } }, ...(digit.length >= 3 ? [{ nik: { contains: digit } }] : [])] } : {}),
    },
  };

  const [rekap, total, data, sebelumnya, finalOleh, batas] = await Promise.all([
    db.hasilSeleksi.groupBy({ by: ["status", "override"], where: { perhitunganId: ph.id }, _count: { _all: true } }),
    db.hasilSeleksi.count({ where }),
    db.hasilSeleksi.findMany({ where, orderBy: { peringkat: "asc" }, skip: (hal - 1) * PER_HALAMAN, take: PER_HALAMAN, include: { pendaftar: { select: { id: true, nama: true, kelurahan: true, asnaf: true } } } }),
    db.perhitungan.findFirst({ where: { periodeId: periode.id, createdAt: { lt: ph.createdAt } }, orderBy: { createdAt: "desc" }, select: { id: true } }),
    periode.finalizedById ? db.user.findUnique({ where: { id: periode.finalizedById }, select: { nama: true } }) : null,
    db.hasilSeleksi.findFirst({ where: { perhitunganId: ph.id, peringkat: periode.kuota }, select: { skor: true } }),
  ]);

  const peringkatLama = new Map<number, number>();
  if (sebelumnya) {
    const lama = await db.hasilSeleksi.findMany({ where: { perhitunganId: sebelumnya.id, pendaftarId: { in: data.map((d) => d.pendaftarId) } }, select: { pendaftarId: true, peringkat: true } });
    for (const l of lama) peringkatLama.set(l.pendaftarId, l.peringkat);
  }
  const jumlah = (st: "LOLOS" | "TIDAK_LOLOS") => rekap.filter((r) => r.status === st).reduce((s, r) => s + r._count._all, 0);
  const manual = rekap.filter((r) => r.override).reduce((s, r) => s + r._count._all, 0);
  const lolos = jumlah("LOLOS");
  const kueri = { periode: String(periode.id), status: sp.status, q: q || undefined, asnaf };

  const perubahan = (pendaftarId: number, kini: number) => {
    if (!sebelumnya) return null;
    const lama = peringkatLama.get(pendaftarId);
    if (lama === undefined) return <span className="text-ink-3">baru</span>;
    const d = lama - kini;
    if (d === 0) return null;
    return d > 0 ? <span className="text-ok" aria-label={`Naik ${d}`}>↑{d}</span> : <span className="text-bad" aria-label={`Turun ${-d}`}>↓{-d}</span>;
  };
  const badge = (s: string) => (s === "LOLOS" ? <Badge nada="success">Lolos</Badge> : <Badge>Tidak lolos</Badge>);
  const dataOverride = (h: (typeof data)[number]): DataOverride => ({ hasilId: h.id, nama: h.pendaftar.nama, peringkat: h.peringkat, skor: formatSkor(h.skor), status: h.status, statusOtomatis: h.statusOtomatis, alasan: h.alasanOverride });
  const menu = (h: (typeof data)[number]) => (
    <MenuTitik label={`Aksi ${h.pendaftar.nama}`}>
      <Link href={`/pendaftar/${h.pendaftar.id}`} className={itemMenu}>
        <Eye /> Lihat pendaftar
      </Link>
      {bolehOverride && (
        <Modal label={<><PenLine /> Ubah status manual</>} kelasPemicu={itemMenu} judul={`Ubah status ${h.pendaftar.nama}`}>
          <FormOverride d={dataOverride(h)} />
        </Modal>
      )}
    </MenuTitik>
  );
  const garisSetelah = (i: number) => data[i].peringkat === periode.kuota && data[i + 1]?.peringkat === periode.kuota + 1;
  const garis = (
    <div className="flex items-center gap-3 py-1" role="separator" aria-label={`Batas kuota ${periode.kuota} penerima`}>
      <span className="h-0.5 flex-1 bg-gold" />
      <span className="text-xs font-medium text-warn">Batas kuota · {periode.kuota} penerima</span>
      <span className="h-0.5 flex-1 bg-gold" />
    </div>
  );

  return (
    <>
      <KepalaHalaman
        judul="Hasil seleksi"
        badge={final ? <Badge nada="brand">Final</Badge> : <Badge nada="warning">Draft</Badge>}
        meta={`${periode.nama} · dihitung ${formatWaktu(ph.createdAt)}${batas ? ` · batas skor ${formatSkor(batas.skor)}` : ""}`}
        aksi={
          <>
            {pemilih}
            <LinkTombol href={`/laporan?periode=${periode.id}`}>Ekspor</LinkTombol>
            {!final && <TombolFinalisasi periodeId={periode.id} nama={periode.nama} boleh={boleh(user.role, "hasil:finalisasi")} />}
          </>
        }
      />

      {final && <Pemberitahuan>Difinalisasi {formatWaktu(periode.finalizedAt!)}{finalOleh && ` oleh ${finalOleh.nama}`}. Data periode ini terkunci.</Pemberitahuan>}

      <GridStatistik kolom={3}>
        <Statistik label="Lolos" nilai={lolos} keterangan={`kuota ${periode.kuota}`} />
        <Statistik label="Tidak lolos" nilai={jumlah("TIDAK_LOLOS")} keterangan={`dari ${ph.jumlahAlternatif} alternatif`} />
        <Statistik label="Diubah manual" nilai={manual} keterangan="dengan alasan tercatat" />
      </GridStatistik>

      <div className="flex flex-col gap-6">
        <NavTab
          label="Saring status"
          item={(
            [
              [undefined, "Semua", lolos + jumlah("TIDAK_LOLOS")],
              ["lolos", "Lolos", lolos],
              ["tidak", "Tidak lolos", jumlah("TIDAK_LOLOS")],
            ] as const
          ).map(([v, l, n]) => ({ href: `/hasil${buatQuery({ ...kueri, status: undefined }, { status: v })}`, label: l, jumlah: n, aktif: sp.status === v || (!sp.status && !v) }))}
        />

        <form role="search" className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input type="hidden" name="periode" value={periode.id} />
          {sp.status && <input type="hidden" name="status" value={sp.status} />}
          <div className="relative sm:w-72">
            <label htmlFor="cari-hasil" className="sr-only">Cari nama atau NIK</label>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
            <input id="cari-hasil" name="q" type="search" defaultValue={q} placeholder="Cari nama atau NIK" className="kontrol pl-9" />
          </div>
          <div className="flex gap-2">
            <select name="asnaf" defaultValue={asnaf ?? ""} aria-label="Asnaf" className="kontrol flex-1 sm:w-40">
              <option value="">Semua asnaf</option>
              {ASNAF.map((a) => (
                <option key={a} value={a}>{ASNAF_LABEL[a]}</option>
              ))}
            </select>
            <button type="submit" className={tombol("secondary")}>Terapkan</button>
          </div>
        </form>

        {data.length === 0 ? (
          <Kartu><Kosong judul="Tidak ada yang cocok" deskripsi="Coba kata kunci atau filter lain." /></Kartu>
        ) : (
          <Kartu rapat>
            <table className="tabel tabel-hover hidden md:table">
              <thead>
                <tr>
                  <th scope="col" className="w-12">#</th>
                  <th scope="col">Nama</th>
                  <th scope="col">Asnaf</th>
                  <th scope="col" className="text-right">Skor V</th>
                  <th scope="col" className="w-16 text-right"><span title="Perubahan peringkat dibanding perhitungan sebelumnya">Δ</span></th>
                  <th scope="col" className="w-36">Status</th>
                  <th scope="col" className="w-10"><span className="sr-only">Aksi</span></th>
                </tr>
              </thead>
              <tbody>
                {data.map((h, i) => (
                  <Fragment key={h.id}>
                    <tr>
                      <td className={cx("tnum", h.peringkat <= 3 ? "font-semibold" : "text-ink-3")}>{h.peringkat}</td>
                      <td>
                        <Link href={`/pendaftar/${h.pendaftar.id}`} className="font-medium hover:underline">{h.pendaftar.nama}</Link>
                        <span className="block text-ink-3">{h.pendaftar.kelurahan}</span>
                      </td>
                      <td className="text-ink-2">{ASNAF_LABEL[h.pendaftar.asnaf]}</td>
                      <td className="angka font-medium">{formatSkor(h.skor)}</td>
                      <td className="text-right text-xs tnum">{perubahan(h.pendaftarId, h.peringkat)}</td>
                      <td>
                        <span className="flex items-center gap-2">
                          {badge(h.status)}
                          {h.override && <span className="text-xs text-warn" title={h.alasanOverride ?? undefined}>manual</span>}
                        </span>
                      </td>
                      <td className="text-right">{menu(h)}</td>
                    </tr>
                    {garisSetelah(i) && (
                      <tr>
                        <td colSpan={7} className="!border-b-0 !py-1">{garis}</td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>

            <ol className="divide-y divide-line px-5 sm:px-6 md:hidden">
              {data.map((h, i) => (
                <Fragment key={h.id}>
                  <li className="flex items-start gap-3 py-3.5">
                    <span className={cx("w-6 pt-px text-sm tnum", h.peringkat <= 3 ? "font-semibold" : "text-ink-3")}>{h.peringkat}</span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <Link href={`/pendaftar/${h.pendaftar.id}`} className="font-medium">{h.pendaftar.nama}</Link>
                      <span className="flex flex-wrap items-center gap-2 text-ink-3">
                        <span className="font-medium text-ink tnum">{formatSkor(h.skor)}</span>
                        {badge(h.status)}
                        {h.override && <span className="text-xs text-warn">manual</span>}
                        <span className="text-xs tnum">{perubahan(h.pendaftarId, h.peringkat)}</span>
                      </span>
                    </div>
                    <div className="-mt-1 -mr-2">{menu(h)}</div>
                  </li>
                  {garisSetelah(i) && <li className="!border-t-0">{garis}</li>}
                </Fragment>
              ))}
            </ol>
            <div className="px-5 sm:px-6">
              <Paginasi halaman={hal} perHalaman={PER_HALAMAN} total={total} href={(n) => `/hasil${buatQuery(kueri, { hal: n === 1 ? undefined : n })}`} />
            </div>
          </Kartu>
        )}
      </div>
    </>
  );
}
