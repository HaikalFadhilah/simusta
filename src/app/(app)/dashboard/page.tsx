import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Download } from "lucide-react";
import { wajibMasuk } from "@/lib/auth";
import { boleh } from "@/lib/rbac";
import { db } from "@/lib/db";
import { ASNAF_LABEL, formatPersen, formatRentang, formatSkor, formatWaktu } from "@/lib/format";
import { periodeAktif, perhitunganTerakhir, perluHitungUlang, ringkasanPenilaian } from "@/lib/seleksi";
import { Badge, GridStatistik, Kartu, KepalaHalaman, Kosong, LinkTombol, Statistik, cx, tombol } from "@/components/ui";
import { TombolHitung } from "../perhitungan/tombol-hitung";

export const metadata: Metadata = { title: "Beranda" };

function sapaan(nama: string) {
  const jam = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Jakarta" }));
  const waktu = jam < 11 ? "pagi" : jam < 15 ? "siang" : jam < 18 ? "sore" : "malam";
  return `Selamat ${waktu}, ${nama.replace(/^(H\.|Hj\.)\s*/i, "").split(" ")[0]}`;
}

export default async function Beranda() {
  const user = await wajibMasuk();
  const periode = await periodeAktif();

  if (!periode) {
    return (
      <>
        <KepalaHalaman judul={sapaan(user.nama)} />
        <Kosong
          judul="Belum ada periode aktif"
          deskripsi="Pendaftar dicatat per periode seleksi. Buat atau aktifkan periode dulu."
          aksi={<LinkTombol href="/periode" varian="primary">Buka periode</LinkTombol>}
        />
      </>
    );
  }

  const seminggu = new Date(Date.now() - 7 * 86400000);
  const [ringkas, baru, perhitungan, asnaf, tanpaKk, perluCek] = await Promise.all([
    ringkasanPenilaian(periode.id),
    db.pendaftar.count({ where: { periodeId: periode.id, createdAt: { gte: seminggu } } }),
    perhitunganTerakhir(periode.id),
    db.pendaftar.groupBy({ by: ["asnaf"], where: { periodeId: periode.id }, _count: { _all: true } }),
    db.pendaftar.count({ where: { periodeId: periode.id, dokumen: { none: { jenis: "KK" } } } }),
    db.dokumen.count({ where: { status: "PERLU_DICEK", pendaftar: { periodeId: periode.id } } }),
  ]);
  const hasil = perhitungan
    ? await db.hasilSeleksi.findMany({
        where: { perhitunganId: perhitungan.id },
        orderBy: { peringkat: "asc" },
        select: { skor: true, peringkat: true, status: true, pendaftar: { select: { id: true, nama: true, kelurahan: true } } },
      })
    : [];
  const hitungUlang = perhitungan ? await perluHitungUlang(periode.id, perhitungan.createdAt) : false;

  const lolos = hasil.filter((h) => h.status === "LOLOS").length;
  const batas = hasil.find((h) => h.peringkat === periode.kuota)?.skor;

  const bin = Array.from({ length: 10 }, () => 0);
  for (const h of hasil) bin[Math.min(9, Math.floor(h.skor * 10))]++;
  const binMaks = Math.max(1, ...bin);
  const asnafUrut = [...asnaf].sort((a, b) => b._count._all - a._count._all);

  const final = Boolean(periode.finalizedAt);
  const tindakan = [
    ringkas.belum > 0 && { judul: `${ringkas.belum} pendaftar belum dinilai lengkap`, ket: "Mereka tidak ikut dihitung sampai semua kriteria terisi.", href: "/penilaian?filter=belum", aksi: "Lanjutkan penilaian" },
    hitungUlang && !final && { judul: "Data berubah setelah perhitungan terakhir", ket: "Peringkat di bawah belum memakai data terbaru.", href: "/perhitungan", aksi: "Hitung ulang" },
    !perhitungan && ringkas.lengkap > 0 && { judul: "Perhitungan SAW belum dijalankan", ket: `${ringkas.lengkap} pendaftar siap diperingkat.`, href: "/perhitungan", aksi: "Buka perhitungan" },
    tanpaKk > 0 && { judul: `${tanpaKk} pendaftar belum mengunggah Kartu Keluarga`, ket: "Dokumen dibutuhkan untuk verifikasi.", href: "/pendaftar?tab=dokumen", aksi: "Lihat" },
    perluCek > 0 && { judul: `${perluCek} dokumen ditandai perlu dicek`, ket: "Periksa ulang sebelum hasil difinalisasi.", href: "/pendaftar?tab=dokumen", aksi: "Lihat" },
    perhitungan && !final && !hitungUlang && ringkas.belum === 0 && { judul: "Hasil siap difinalisasi", ket: "Semua pendaftar sudah dinilai dan dihitung.", href: "/hasil", aksi: "Buka hasil" },
  ].filter(Boolean) as { judul: string; ket: string; href: string; aksi: string }[];

  const totalHasil = hasil.length;
  const tidakLolos = totalHasil - lolos;
  const pctLolos = totalHasil ? Math.round((lolos / totalHasil) * 100) : 0;
  const asnafMaks = Math.max(1, ...asnafUrut.map((a) => a._count._all));
  const pctLengkap = ringkas.total ? ringkas.lengkap / ringkas.total : 0;

  return (
    <>
      <KepalaHalaman
        judul={sapaan(user.nama)}
        meta={`Periode ${periode.nama} · ${formatRentang(periode.tanggalMulai, periode.tanggalSelesai)}`}
        aksi={
          <>
            <a href={`/api/laporan?jenis=REKAP&format=XLSX&periode=${periode.id}`} className={tombol("secondary")}>
              <Download /> Unduh rekap
            </a>
            {boleh(user.role, "perhitungan:jalankan") && !final && <TombolHitung periodeId={periode.id} ulang={Boolean(perhitungan)} />}
          </>
        }
      />

      <GridStatistik>
        <Statistik label="Pendaftar" nilai={ringkas.total} keterangan={baru > 0 ? `+${baru} dalam 7 hari terakhir` : "Tidak ada yang baru minggu ini"} />
        <Statistik label="Dinilai lengkap" nilai={ringkas.lengkap} meter={pctLengkap} keterangan={`${Math.round(pctLengkap * 100)}% dari pendaftar`} />
        <Statistik label="Kuota penerima" nilai={periode.kuota} keterangan={ringkas.total ? `${formatPersen((periode.kuota / ringkas.total) * 100, 1)} dari pendaftar` : "—"} />
        <Statistik label={final ? "Lolos (final)" : "Lolos sementara"} nilai={perhitungan ? lolos : "—"} keterangan={perhitungan ? `dari ${totalHasil} alternatif` : "Belum dihitung"} />
      </GridStatistik>

      {tindakan.length > 0 && (
        <Kartu judul="Perlu tindakan" id="tindakan" rapat>
          <ul className="divide-y divide-line">
            {tindakan.map((t) => (
              <li key={t.judul}>
                <Link href={t.href} className="group flex items-center justify-between gap-4 px-5 py-4 hover:bg-subtle sm:px-6">
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{t.judul}</span>
                    <span className="block text-sm text-ink-3">{t.ket}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-brand">
                    <span className="hidden sm:inline">{t.aksi}</span>
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Kartu>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Kartu
          id="peringkat"
          judul={final ? "Peringkat akhir" : "Peringkat sementara"}
          deskripsi={perhitungan ? `${lolos} lolos dari ${totalHasil} alternatif${batas !== undefined ? ` · batas skor ${formatSkor(batas)}` : ""}` : undefined}
          aksi={totalHasil > 0 && <Link href="/hasil" className="tautan text-sm">Semua hasil</Link>}
          rapat
        >
          {totalHasil === 0 ? (
            <p className="px-5 py-5 text-sm text-ink-3 sm:px-6">Belum ada peringkat. Jalankan perhitungan SAW.</p>
          ) : (
            <table className="tabel tabel-hover">
              <thead>
                <tr>
                  <th scope="col" className="w-10">#</th>
                  <th scope="col">Pendaftar</th>
                  <th scope="col" className="text-right">Skor V</th>
                  <th scope="col" className="hidden w-28 sm:table-cell">Status</th>
                </tr>
              </thead>
              <tbody>
                {hasil.slice(0, 10).map((h) => (
                  <tr key={h.pendaftar.id}>
                    <td className={cx("tnum", h.peringkat <= 3 ? "font-semibold" : "text-ink-3")}>{h.peringkat}</td>
                    <td>
                      <Link href={`/pendaftar/${h.pendaftar.id}`} className="font-medium hover:underline">{h.pendaftar.nama}</Link>
                      <span className="block text-ink-3">{h.pendaftar.kelurahan}</span>
                    </td>
                    <td className="angka">{formatSkor(h.skor)}</td>
                    <td className="hidden sm:table-cell">{h.status === "LOLOS" ? <Badge nada="success">Lolos</Badge> : <Badge>Tidak lolos</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Kartu>

        <div className="flex flex-col gap-6">
        <Kartu id="hasil" judul="Hasil seleksi" deskripsi={perhitungan ? (final ? "Sudah final" : "Masih draft") : undefined}>
          {totalHasil === 0 ? (
            <p className="text-sm text-ink-3">Muncul setelah perhitungan SAW dijalankan.</p>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-ink-2">Memenuhi kuota</span>
                  <span className="text-sm tnum">
                    <span className="font-semibold text-ink">{lolos}</span>
                    <span className="text-ink-3"> / {periode.kuota}</span>
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-canvas">
                  <div className="isi-bar h-full rounded-full bg-brand" style={{ width: `${Math.min(100, periode.kuota ? (lolos / periode.kuota) * 100 : 0)}%` }} />
                </div>
              </div>
              <dl className="flex flex-col divide-y divide-line text-sm">
                <div className="flex items-center justify-between py-2">
                  <dt className="text-ink-2">Lolos</dt>
                  <dd className="font-medium tnum">{lolos} <span className="font-normal text-ink-4">({pctLolos}%)</span></dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-ink-2">Tidak lolos</dt>
                  <dd className="font-medium tnum">{tidakLolos}</dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-ink-2">Total alternatif</dt>
                  <dd className="font-medium tnum">{totalHasil}</dd>
                </div>
                {batas !== undefined && (
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-ink-2">Batas skor lolos</dt>
                    <dd className="font-medium tnum">{formatSkor(batas)}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}
        </Kartu>

        <Kartu id="sebaran" judul="Sebaran skor" deskripsi={batas !== undefined ? "Jumlah alternatif per kelas skor · hijau di atas batas lolos" : "Jumlah alternatif per kelas skor"}>
          {totalHasil === 0 ? (
            <p className="text-sm text-ink-3">Muncul setelah perhitungan.</p>
          ) : (
            <figure>
              <div className="flex h-36 items-end gap-1.5">
                {bin.map((n, i) => {
                  const atas = batas !== undefined && (i + 1) / 10 > batas;
                  return (
                    <div key={i} className="flex h-full flex-1 flex-col justify-end" title={`${(i / 10).toFixed(1)}–${((i + 1) / 10).toFixed(1)}: ${n} orang`}>
                      {n > 0 && <span className="mb-1 text-center text-[11px] text-ink-3 tnum">{n}</span>}
                      <div className={cx("isi-kolom w-full rounded-t-sm", atas ? "bg-brand" : "bg-line-strong")} style={{ height: `${(n / binMaks) * 100}%`, minHeight: n > 0 ? 3 : 0, animationDelay: `${150 + i * 35}ms` }} />
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex justify-between border-t border-line pt-1.5 text-[11px] text-ink-3 tnum" aria-hidden>
                <span>0</span>
                <span>0,5</span>
                <span>1</span>
              </div>
              <figcaption className="sr-only">Jumlah alternatif per kelas skor: {bin.map((n, i) => `${i / 10}–${(i + 1) / 10}: ${n}`).join("; ")}.</figcaption>
            </figure>
          )}
        </Kartu>
        </div>
      </div>

      <Kartu id="asnaf" judul="Asnaf" deskripsi="Komposisi pendaftar per golongan">
        <ul className="grid grid-cols-1 gap-x-10 gap-y-3.5 sm:grid-cols-2">
          {asnafUrut.map((a) => (
            <li key={a.asnaf} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink-2">{ASNAF_LABEL[a.asnaf]}</span>
                <span className="font-medium tnum">{a._count._all}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-canvas">
                <div className="isi-bar h-full rounded-full bg-brand" style={{ width: `${Math.max((a._count._all / asnafMaks) * 100, 3)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </Kartu>
    </>
  );
}
