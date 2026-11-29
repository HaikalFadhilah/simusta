import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { wajibMasuk } from "@/lib/auth";
import { boleh } from "@/lib/rbac";
import { db } from "@/lib/db";
import { ASNAF_LABEL, DOKUMEN_LABEL, formatRupiah, formatSkor, formatTanggal, formatUkuran, formatWaktu, grupNik, maskNik } from "@/lib/format";
import { JENIS_DOKUMEN } from "@/lib/pendaftar";
import type { SnapshotPerhitungan } from "@/lib/seleksi";
import { Badge, BarisDeskripsi, DaftarDeskripsi, Kartu, KepalaHalaman, Kode, LinkTombol, Pemberitahuan } from "@/components/ui";
import { BarisDokumen, type KartuDok } from "./dokumen";
import { TombolHapusDetail } from "./hapus";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = await db.pendaftar.findUnique({ where: { id: Number(id) || 0 }, select: { nama: true } });
  return { title: p?.nama ?? "Pendaftar" };
}

export default async function DetailPendaftar({ params }: { params: Promise<{ id: string }> }) {
  const user = await wajibMasuk();
  const { id } = await params;

  const p = await db.pendaftar.findUnique({
    where: { id: Number(id) || 0 },
    include: { periode: true, dokumen: true, penilaian: { include: { subKriteria: true } } },
  });
  if (!p) notFound();

  const terkunci = Boolean(p.periode.finalizedAt) || p.periode.status === "SELESAI";
  const kelola = boleh(user.role, "pendaftar:kelola") && !terkunci;
  const nilaiBoleh = boleh(user.role, "penilaian:kelola") && !terkunci;

  const [kriteria, perhitungan, riwayat] = await Promise.all([
    db.kriteria.findMany({ orderBy: [{ urutan: "asc" }, { kode: "asc" }] }),
    db.perhitungan.findFirst({ where: { periodeId: p.periodeId }, orderBy: { createdAt: "desc" } }),
    db.auditLog.findMany({ where: { entitas: "pendaftar", entitasId: p.id }, orderBy: { createdAt: "desc" }, take: 20, include: { user: { select: { nama: true } } } }),
  ]);
  const hasil = perhitungan ? await db.hasilSeleksi.findUnique({ where: { perhitunganId_pendaftarId: { perhitunganId: perhitungan.id, pendaftarId: p.id } } }) : null;
  const snap = perhitungan?.snapshot as SnapshotPerhitungan | undefined;
  const baris = snap?.alternatif.find((a) => a.id === p.id);
  const nilaiLengkap = kriteria.length > 0 && kriteria.every((k) => p.penilaian.some((n) => n.kriteriaId === k.id));

  const dok: KartuDok[] = JENIS_DOKUMEN.map((j) => {
    const d = p.dokumen.find((x) => x.jenis === j);
    return { jenis: j, label: DOKUMEN_LABEL[j], dok: d ? { id: d.id, namaFile: d.namaFile, ukuran: formatUkuran(d.ukuran), mime: d.mime, status: d.status } : null };
  });

  const badge = hasil ? (
    hasil.status === "LOLOS" ? <Badge nada="success">Lolos</Badge> : <Badge>Tidak lolos</Badge>
  ) : !nilaiLengkap ? (
    <Badge nada="warning">Nilai belum lengkap</Badge>
  ) : null;

  return (
    <>
      <KepalaHalaman
        kembali={{ href: "/pendaftar", label: "Pendaftar" }}
        judul={p.nama}
        badge={badge}
        meta={
          <span className="flex flex-wrap gap-x-3 gap-y-1">
            <Kode>{maskNik(p.nik)}</Kode>
            <span>{ASNAF_LABEL[p.asnaf]}</span>
            <span>
              {p.kelurahan}, {p.kecamatan}
            </span>
            <span>Periode {p.periode.nama}</span>
          </span>
        }
        aksi={
          <>
            {kelola && <TombolHapusDetail id={p.id} nama={p.nama} />}
            {kelola && <LinkTombol href={`/pendaftar/${p.id}/ubah`}>Ubah data</LinkTombol>}
            {nilaiBoleh && (
              <LinkTombol href={`/penilaian?q=${p.nik}`} varian="primary">
                Isi penilaian
              </LinkTombol>
            )}
          </>
        }
      />

      {terkunci && <Pemberitahuan>Hasil periode {p.periode.nama} sudah difinalisasi. Data pendaftar ini terkunci.</Pemberitahuan>}

      <Kartu
        id="nilai"
        judul="Penilaian & hasil SAW"
        deskripsi={
          hasil && perhitungan
            ? `Peringkat ${hasil.peringkat} dari ${perhitungan.jumlahAlternatif} · skor ${formatSkor(hasil.skor)} · dihitung ${formatWaktu(perhitungan.createdAt)}`
            : nilaiLengkap
              ? "Nilai lengkap. Pendaftar ini belum masuk perhitungan terakhir."
              : "Lengkapi semua kriteria agar pendaftar ini ikut diperingkat."
        }
        rapat
      >
        <div className="overflow-x-auto">
          <table className="tabel">
            <thead>
              <tr>
                <th scope="col">Kriteria</th>
                <th scope="col">Pilihan</th>
                <th scope="col" className="text-right">x</th>
                {baris && (
                  <>
                    <th scope="col" className="text-right">r</th>
                    <th scope="col" className="text-right">w × r</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {kriteria.map((k) => {
                const n = p.penilaian.find((x) => x.kriteriaId === k.id);
                const j = snap?.kriteria.findIndex((s) => s.id === k.id) ?? -1;
                return (
                  <tr key={k.id}>
                    <td>
                      <Kode className="mr-2 text-ink-3">{k.kode}</Kode>
                      {k.nama}
                      <span className="ml-2 text-ink-4">{k.jenis === "COST" ? "cost" : "benefit"} · {k.bobot}%</span>
                    </td>
                    <td className={n ? "text-ink-2" : "font-medium text-warn"}>{n ? n.subKriteria.keterangan : "Belum dinilai"}</td>
                    <td className="angka">{n?.subKriteria.nilai ?? "–"}</td>
                    {baris && (
                      <>
                        <td className="angka text-ink-3">{j >= 0 ? formatSkor(baris.r[j], 3) : "–"}</td>
                        <td className="angka">{j >= 0 ? formatSkor(baris.wr[j], 3) : "–"}</td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
            {baris && hasil && (
              <tfoot>
                <tr>
                  <th scope="row" colSpan={4} className="border-t border-line-strong py-3 text-left text-sm font-medium">
                    Nilai preferensi V = Σ w × r
                  </th>
                  <td className="border-t border-line-strong py-3 text-right font-semibold tnum">{formatSkor(hasil.skor)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        {hasil?.override && (
          <p className="border-t border-line px-5 py-4 sm:px-6">
            <span className="border-l-2 border-gold pl-3 text-sm text-ink-2">
              Status diubah manual dari {hasil.statusOtomatis === "LOLOS" ? "lolos" : "tidak lolos"} ke {hasil.status === "LOLOS" ? "lolos" : "tidak lolos"}: “{hasil.alasanOverride}”
            </span>
          </p>
        )}
      </Kartu>

      <Kartu id="data" judul="Data diri">
        <DaftarDeskripsi>
          <BarisDeskripsi label="NIK">
            <Kode>{user.role === "ADMIN" ? grupNik(p.nik) : maskNik(p.nik)}</Kode>
          </BarisDeskripsi>
          <BarisDeskripsi label="No. KK">
            <Kode>{user.role === "ADMIN" ? grupNik(p.noKk) : maskNik(p.noKk)}</Kode>
          </BarisDeskripsi>
          <BarisDeskripsi label="Tempat, tanggal lahir">
            {p.tempatLahir}, {formatTanggal(p.tanggalLahir)}
          </BarisDeskripsi>
          <BarisDeskripsi label="Jenis kelamin">{p.jenisKelamin === "L" ? "Laki-laki" : "Perempuan"}</BarisDeskripsi>
          <BarisDeskripsi label="No. HP">{p.noHp ? `+62 ${p.noHp}` : "–"}</BarisDeskripsi>
          <BarisDeskripsi label="Alamat">
            {p.alamat}, Kel. {p.kelurahan}, Kec. {p.kecamatan}, {p.kota}
          </BarisDeskripsi>
          <BarisDeskripsi label="Asnaf">{ASNAF_LABEL[p.asnaf]}</BarisDeskripsi>
          <BarisDeskripsi label="Jumlah tanggungan">{p.jumlahTanggungan} orang</BarisDeskripsi>
          <BarisDeskripsi label="Penghasilan per bulan">
            <span className="tnum">{formatRupiah(p.penghasilan)}</span>
          </BarisDeskripsi>
        </DaftarDeskripsi>
      </Kartu>

      <Kartu id="dokumen" judul="Dokumen" deskripsi="PDF, JPG, atau PNG, maksimal 2 MB. Berkas baru berstatus menunggu verifikasi." rapat>
        <ul className="divide-y divide-line px-5 sm:px-6">
          {dok.map((d) => (
            <BarisDokumen key={d.jenis} pendaftarId={p.id} item={d} bolehUbah={kelola} />
          ))}
        </ul>
      </Kartu>

      <Kartu id="riwayat" judul="Riwayat">
        {riwayat.length === 0 ? (
          <p className="text-sm text-ink-3">Belum ada riwayat.</p>
        ) : (
          <ol className="divide-y divide-line text-sm">
            {riwayat.map((r) => (
              <li key={r.id} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-6">
                <p>
                  <span className="font-medium">{r.user?.nama ?? "Sistem"}</span> <span className="text-ink-2">{r.deskripsi}</span>
                </p>
                <time dateTime={r.createdAt.toISOString()} className="shrink-0 text-ink-3 tnum">
                  {formatWaktu(r.createdAt)}
                </time>
              </li>
            ))}
          </ol>
        )}
        {boleh(user.role, "log:lihat") && (
          <p className="pt-3 text-sm">
            <Link href="/log" className="tautan">Log aktivitas lengkap</Link>
          </p>
        )}
      </Kartu>
    </>
  );
}
