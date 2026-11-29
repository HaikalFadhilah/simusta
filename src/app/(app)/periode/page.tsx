import type { Metadata } from "next";
import { Check } from "lucide-react";
import { wajibMasuk } from "@/lib/auth";
import { boleh } from "@/lib/rbac";
import { db } from "@/lib/db";
import { formatRentang, keTanggalInput } from "@/lib/format";
import { ringkasanPenilaian } from "@/lib/seleksi";
import { MenuTitik, Modal } from "@/components/klien";
import { Badge, BarisDeskripsi, cx, DaftarDeskripsi, itemMenu, Kartu, KepalaHalaman, Kosong, tombol } from "@/components/ui";
import { FormPeriode, ItemAksiPeriode, type DataPeriode } from "./klien";

export const metadata: Metadata = { title: "Periode" };

const STATUS = {
  AKTIF: <Badge nada="success">Aktif</Badge>,
  SELESAI: <Badge>Selesai</Badge>,
  DRAFT: <Badge nada="warning">Draft</Badge>,
};

export default async function HalamanPeriode() {
  const user = await wajibMasuk();
  const kelola = boleh(user.role, "periode:kelola");

  const daftar = await db.periode.findMany({ orderBy: [{ tanggalMulai: "desc" }], include: { _count: { select: { pendaftar: true } } } });
  const lolos = new Map<number, number>();
  for (const p of daftar) {
    const ph = await db.perhitungan.findFirst({ where: { periodeId: p.id }, orderBy: { createdAt: "desc" }, select: { id: true } });
    if (ph) lolos.set(p.id, await db.hasilSeleksi.count({ where: { perhitunganId: ph.id, status: "LOLOS" } }));
  }

  const aktif = daftar.find((p) => p.status === "AKTIF");
  const ringkas = aktif ? await ringkasanPenilaian(aktif.id) : null;
  const langkah = aktif
    ? [
        { label: "Pendaftaran", selesai: aktif._count.pendaftar > 0 },
        { label: "Penilaian", selesai: !!ringkas && ringkas.total > 0 && ringkas.belum === 0 },
        { label: "Perhitungan", selesai: lolos.has(aktif.id) },
        { label: "Finalisasi", selesai: !!aktif.finalizedAt },
      ]
    : [];
  const sekarang = langkah.findIndex((l) => !l.selesai);

  const keData = (p: (typeof daftar)[number]): DataPeriode => ({
    id: p.id,
    nama: p.nama,
    tanggalMulai: keTanggalInput(p.tanggalMulai),
    tanggalSelesai: keTanggalInput(p.tanggalSelesai),
    kuota: p.kuota,
    catatan: p.catatan,
  });
  const menu = (p: (typeof daftar)[number]) =>
    kelola && (
      <MenuTitik label={`Aksi ${p.nama}`}>
        <Modal label="Ubah" kelasPemicu={itemMenu} judul={`Ubah ${p.nama}`} posisi="kanan">
          <FormPeriode awal={keData(p)} />
        </Modal>
        {p.status === "DRAFT" && <ItemAksiPeriode id={p.id} jenis="aktifkan" label="Jadikan aktif" />}
        {p.status === "AKTIF" && p.finalizedAt && <ItemAksiPeriode id={p.id} jenis="tutup" label="Tutup periode" konfirmasi={`Tutup periode ${p.nama}? Data tidak bisa diubah lagi.`} />}
        {p._count.pendaftar === 0 && <ItemAksiPeriode id={p.id} jenis="hapus" label="Hapus" konfirmasi={`Hapus periode ${p.nama}?`} />}
      </MenuTitik>
    );

  return (
    <>
      <KepalaHalaman
        judul="Periode"
        meta={`${daftar.length} periode · satu periode aktif menampung pendaftar baru`}
        aksi={
          kelola && (
            <Modal label="Tambah periode" kelasPemicu={tombol("primary")} judul="Tambah periode" posisi="kanan">
              <FormPeriode />
            </Modal>
          )
        }
      />

      {aktif && (
        <Kartu
          id="aktif"
          judul="Periode aktif"
          aksi={
            kelola && (
              <Modal label="Ubah" kelasPemicu={tombol("secondary", "sm")} judul={`Ubah ${aktif.nama}`} posisi="kanan">
                <FormPeriode awal={keData(aktif)} />
              </Modal>
            )
          }
        >
          <DaftarDeskripsi>
            <BarisDeskripsi label="Nama">
              <span className="font-medium">{aktif.nama}</span>
            </BarisDeskripsi>
            <BarisDeskripsi label="Rentang">{formatRentang(aktif.tanggalMulai, aktif.tanggalSelesai)}</BarisDeskripsi>
            <BarisDeskripsi label="Kuota penerima">
              <span className="tnum">{aktif.kuota} orang</span>
            </BarisDeskripsi>
            <BarisDeskripsi label="Pendaftar">
              <span className="tnum">
                {aktif._count.pendaftar} orang, {ringkas?.lengkap ?? 0} dinilai lengkap
              </span>
            </BarisDeskripsi>
            <BarisDeskripsi label="Tahap">
              <ol className="flex flex-wrap gap-x-5 gap-y-1">
                {langkah.map((l, i) => (
                  <li key={l.label} aria-current={i === sekarang ? "step" : undefined} className={cx("flex items-center gap-1.5", l.selesai ? "text-ink" : i === sekarang ? "font-medium text-brand" : "text-ink-4")}>
                    {l.selesai ? <Check className="size-4 text-ok" aria-label="selesai" /> : <span className="tnum">{i + 1}.</span>}
                    {l.label}
                  </li>
                ))}
              </ol>
            </BarisDeskripsi>
            {aktif.catatan && <BarisDeskripsi label="Catatan">{aktif.catatan}</BarisDeskripsi>}
          </DaftarDeskripsi>
        </Kartu>
      )}

      {daftar.length === 0 ? (
        <Kartu id="semua" judul="Semua periode">
          <Kosong judul="Belum ada periode" deskripsi="Buat periode pertama untuk mulai mencatat pendaftar." />
        </Kartu>
      ) : (
        <Kartu id="semua" judul="Semua periode" rapat>
          <table className="tabel">
            <thead>
              <tr>
                <th scope="col">Nama</th>
                <th scope="col" className="hidden sm:table-cell">Rentang</th>
                <th scope="col" className="hidden text-right md:table-cell">Kuota</th>
                <th scope="col" className="hidden text-right md:table-cell">Pendaftar</th>
                <th scope="col" className="hidden text-right md:table-cell">Lolos</th>
                <th scope="col">Status</th>
                {kelola && <th scope="col" className="w-10"><span className="sr-only">Aksi</span></th>}
              </tr>
            </thead>
            <tbody>
              {daftar.map((p) => (
                <tr key={p.id}>
                  <td>
                    <span className="font-medium">{p.nama}</span>
                    <span className="block text-ink-3 sm:hidden">{formatRentang(p.tanggalMulai, p.tanggalSelesai)}</span>
                    <span className="block text-ink-3 md:hidden tnum">
                      Kuota {p.kuota} · {p._count.pendaftar} pendaftar · {lolos.get(p.id) ?? "–"} lolos
                    </span>
                  </td>
                  <td className="hidden text-ink-2 sm:table-cell">{formatRentang(p.tanggalMulai, p.tanggalSelesai)}</td>
                  <td className="angka hidden md:table-cell">{p.kuota}</td>
                  <td className="angka hidden md:table-cell">{p._count.pendaftar}</td>
                  <td className="angka hidden md:table-cell">{lolos.get(p.id) ?? "–"}</td>
                  <td>
                    <span className="flex flex-wrap gap-1.5">
                      {STATUS[p.status]}
                      {p.finalizedAt && p.status !== "SELESAI" && <Badge nada="brand">Final</Badge>}
                    </span>
                  </td>
                  {kelola && <td className="text-right">{menu(p)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </Kartu>
      )}
    </>
  );
}
