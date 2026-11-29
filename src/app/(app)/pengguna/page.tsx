import type { Metadata } from "next";
import { wajibIzin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatWaktu, ROLE_LABEL } from "@/lib/format";
import { MenuTitik, Modal } from "@/components/klien";
import { BarisDeskripsi, cx, DaftarDeskripsi, itemMenu, itemMenuBahaya, Kartu, KepalaHalaman, tombol } from "@/components/ui";
import { FormAktif, FormPeran, FormResetSandi, FormUndang } from "./klien";

export const metadata: Metadata = { title: "Pengguna" };

const PERAN: { role: "ADMIN" | "AMIL" | "PIMPINAN"; desk: string }[] = [
  { role: "ADMIN", desk: "Mengatur periode, kriteria & bobot, serta membuat dan menonaktifkan akun." },
  { role: "AMIL", desk: "Mengelola data dan dokumen mustahik, mengisi penilaian, menjalankan perhitungan SAW, dan membuat laporan." },
  { role: "PIMPINAN", desk: "Melihat hasil, mengubah status manual dengan alasan, memfinalisasi hasil, dan mengunduh laporan." },
];

export default async function HalamanPengguna() {
  const saya = await wajibIzin("pengguna:kelola");
  const pengguna = await db.user.findMany({ orderBy: [{ aktif: "desc" }, { role: "asc" }, { nama: "asc" }] });

  const menu = (u: (typeof pengguna)[number]) =>
    u.id === saya.id ? (
      <span className="px-2 text-sm text-ink-3">Anda</span>
    ) : (
      <MenuTitik label={`Aksi ${u.nama}`}>
        <Modal label="Ubah peran" kelasPemicu={itemMenu} judul={`Ubah peran ${u.nama}`}>
          <FormPeran id={u.id} roleAwal={u.role} />
        </Modal>
        <Modal label="Atur ulang kata sandi" kelasPemicu={itemMenu} judul="Atur ulang kata sandi" lebar="sm:max-w-[480px]">
          <FormResetSandi id={u.id} nama={u.nama} />
        </Modal>
        <Modal label={u.aktif ? "Nonaktifkan" : "Aktifkan"} kelasPemicu={u.aktif ? itemMenuBahaya : itemMenu} judul={u.aktif ? `Nonaktifkan akun ${u.nama}?` : `Aktifkan akun ${u.nama}?`} lebar="sm:max-w-[480px]">
          <FormAktif id={u.id} nama={u.nama} aktif={u.aktif} />
        </Modal>
      </MenuTitik>
    );

  return (
    <>
      <KepalaHalaman
        judul="Pengguna"
        meta={`${pengguna.length} akun · ${pengguna.filter((u) => u.aktif).length} aktif`}
        aksi={
          <Modal label="Tambah pengguna" kelasPemicu={tombol("primary")} judul="Tambah pengguna">
            <FormUndang />
          </Modal>
        }
      />

      <Kartu id="akun" judul="Akun" rapat>
        <table className="tabel">
          <thead>
            <tr>
              <th scope="col">Nama</th>
              <th scope="col">Peran</th>
              <th scope="col" className="hidden sm:table-cell">Status</th>
              <th scope="col" className="hidden md:table-cell">Login terakhir</th>
              <th scope="col" className="w-12"><span className="sr-only">Aksi</span></th>
            </tr>
          </thead>
          <tbody>
            {pengguna.map((u) => (
              <tr key={u.id} className={cx(!u.aktif && "text-ink-3")}>
                <td>
                  <span className={cx("font-medium", u.aktif && "text-ink")}>{u.nama}</span>
                  <span className="block truncate text-ink-3">{u.email}</span>
                  {!u.aktif && <span className="block text-ink-3 sm:hidden">Nonaktif</span>}
                </td>
                <td>{ROLE_LABEL[u.role]}</td>
                <td className="hidden sm:table-cell">{u.aktif ? "Aktif" : "Nonaktif"}</td>
                <td className="hidden text-ink-2 md:table-cell tnum">{u.lastLoginAt ? formatWaktu(u.lastLoginAt) : "Belum pernah"}</td>
                <td className="text-right">{menu(u)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Kartu>

      <Kartu id="peran" judul="Hak akses peran">
        <DaftarDeskripsi>
          {PERAN.map((p) => (
            <BarisDeskripsi key={p.role} label={`${ROLE_LABEL[p.role]} · ${pengguna.filter((u) => u.role === p.role && u.aktif).length} aktif`}>
              {p.desk}
            </BarisDeskripsi>
          ))}
        </DaftarDeskripsi>
      </Kartu>
    </>
  );
}
