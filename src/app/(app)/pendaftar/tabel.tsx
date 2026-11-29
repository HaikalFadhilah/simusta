"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { IsiModal, MenuTitik, PesanAksi, TombolBatal, TombolKirim, useAksi, useTutupSaatSukses } from "@/components/klien";
import { cx, itemMenu, itemMenuBahaya, Kode } from "@/components/ui";
import { AWAL } from "@/lib/aksi-tipe";
import { hapusPendaftar, imporExcel } from "./actions";

export interface BarisPendaftar {
  id: number;
  nama: string;
  inisial: string;
  nikMasked: string;
  asnaf: string;
  wilayah: string;
  tanggungan: number;
  penghasilan: string;
  terisi: number;
  dokumenKurang: string[];
}

export function TabelPendaftar({ baris, jumlahKriteria, bolehUbah, periodeId }: { baris: BarisPendaftar[]; jumlahKriteria: number; bolehUbah: boolean; periodeId: number }) {
  const [pilih, setPilih] = useState<Set<number>>(new Set());
  const [state, aksiHapus] = useAksi(hapusPendaftar);
  useEffect(() => {
    if (state.ok) setPilih(new Set());
  }, [state]);

  const semua = baris.length > 0 && baris.every((b) => pilih.has(b.id));
  const ubah = (id: number, v: boolean) =>
    setPilih((s) => {
      const n = new Set(s);
      if (v) n.add(id);
      else n.delete(id);
      return n;
    });
  const ids = [...pilih].join(",");

  const nilai = (b: BarisPendaftar) => (
    <span className={cx("tnum", b.terisi < jumlahKriteria ? "font-medium text-warn" : "text-ink-3")}>
      {b.terisi}/{jumlahKriteria}
    </span>
  );
  const dokumen = (b: BarisPendaftar) =>
    b.dokumenKurang.length === 0 ? <span className="text-ink-3">Lengkap</span> : <span className="font-medium text-warn">{b.dokumenKurang.join(", ")} belum ada</span>;

  const menu = (b: BarisPendaftar) => (
    <MenuTitik label={`Aksi ${b.nama}`}>
      <Link href={`/pendaftar/${b.id}`} className={itemMenu}>
        <Eye /> Lihat detail
      </Link>
      {bolehUbah && (
        <>
          <Link href={`/pendaftar/${b.id}/ubah`} className={itemMenu}>
            <Pencil /> Ubah data
          </Link>
          <form action={aksiHapus}>
            <input type="hidden" name="ids" value={b.id} />
            <button
              type="submit"
              className={itemMenuBahaya}
              onClick={(e) => {
                if (!confirm(`Hapus ${b.nama}? Penilaian dan dokumennya ikut terhapus.`)) e.preventDefault();
              }}
            >
              <Trash2 /> Hapus
            </button>
          </form>
        </>
      )}
    </MenuTitik>
  );
  const kotak = (id: number, label: string) => (
    <input type="checkbox" aria-label={label} checked={pilih.has(id)} onChange={(e) => ubah(id, e.target.checked)} className="size-4 rounded-sm accent-brand" />
  );

  return (
    <>
      {pilih.size > 0 && (
        <div className="sticky top-14 z-20 mx-4 my-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-ink px-4 py-2 text-sm text-white shadow-pop sm:mx-6 lg:top-4">
          <span className="font-medium tnum">{pilih.size} dipilih</span>
          <div className="flex items-center gap-1">
            <a href={`/api/laporan?jenis=PENDAFTAR&format=XLSX&periode=${periodeId}&ids=${ids}`} className="rounded-md px-3 py-1.5 font-medium hover:bg-white/10">
              Ekspor Excel
            </a>
            {bolehUbah && (
              <form action={aksiHapus}>
                <input type="hidden" name="ids" value={ids} />
                <button
                  type="submit"
                  className="rounded-md px-3 py-1.5 font-medium text-[#ff8a80] hover:bg-white/10"
                  onClick={(e) => {
                    if (!confirm(`Hapus ${pilih.size} pendaftar? Penilaian dan dokumennya ikut terhapus.`)) e.preventDefault();
                  }}
                >
                  Hapus
                </button>
              </form>
            )}
            <button type="button" onClick={() => setPilih(new Set())} className="rounded-md px-3 py-1.5 text-white/70 hover:bg-white/10 hover:text-white">
              Batal
            </button>
          </div>
        </div>
      )}

      <div className="hidden lg:block">
        <table className="tabel tabel-hover">
          <thead>
            <tr>
              <th scope="col" className="w-8">
                <input type="checkbox" aria-label="Pilih semua di halaman ini" checked={semua} onChange={(e) => setPilih(e.target.checked ? new Set(baris.map((b) => b.id)) : new Set())} className="size-4 rounded-sm accent-brand" />
              </th>
              <th scope="col">Nama</th>
              <th scope="col">Asnaf</th>
              <th scope="col">Wilayah</th>
              <th scope="col" className="text-right">Tanggungan</th>
              <th scope="col" className="text-right">Penghasilan</th>
              <th scope="col" className="text-right">Nilai</th>
              <th scope="col">Dokumen</th>
              <th scope="col" className="w-10"><span className="sr-only">Aksi</span></th>
            </tr>
          </thead>
          <tbody>
            {baris.map((b) => (
              <tr key={b.id} aria-selected={pilih.has(b.id)} className={pilih.has(b.id) ? "[&>td]:bg-brand-soft/50" : undefined}>
                <td>{kotak(b.id, `Pilih ${b.nama}`)}</td>
                <td>
                  <Link href={`/pendaftar/${b.id}`} className="font-medium hover:underline">{b.nama}</Link>
                  <Kode className="block text-ink-3">{b.nikMasked}</Kode>
                </td>
                <td className="text-ink-2">{b.asnaf}</td>
                <td className="text-ink-2">{b.wilayah}</td>
                <td className="angka">{b.tanggungan}</td>
                <td className="angka whitespace-nowrap">{b.penghasilan}</td>
                <td className="text-right">{nilai(b)}</td>
                <td>{dokumen(b)}</td>
                <td className="text-right">{menu(b)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-line px-5 sm:px-6 lg:hidden">
        {baris.map((b) => (
          <li key={b.id} className={cx("flex gap-3 py-4", pilih.has(b.id) && "bg-brand-soft/40")}>
            <div className="pt-0.5">{kotak(b.id, `Pilih ${b.nama}`)}</div>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Link href={`/pendaftar/${b.id}`} className="font-medium">{b.nama}</Link>
              <p className="text-ink-3">
                {b.asnaf} · {b.wilayah}
              </p>
              <p className="text-ink-3 tnum">
                {b.tanggungan} tanggungan · {b.penghasilan}
              </p>
              <p className="flex flex-wrap gap-x-3">
                <span>Nilai {nilai(b)}</span>
                <span>Dokumen {dokumen(b)}</span>
              </p>
            </div>
            <div className="-mt-1 -mr-2">{menu(b)}</div>
          </li>
        ))}
      </ul>
    </>
  );
}

export function FormImpor() {
  const [state, aksi] = useActionState(imporExcel, AWAL);
  useTutupSaatSukses(state);
  return (
    <form action={aksi} className="flex min-h-0 flex-1 flex-col">
      <IsiModal
        kaki={
          <>
            <TombolBatal />
            <TombolKirim teksProses="Mengimpor…">Impor</TombolKirim>
          </>
        }
      >
        <PesanAksi state={state.ok ? {} : state} />
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm text-ink-2">
          <li>
            Unduh <a href="/api/pendaftar/template" className="tautan">template Excel</a> dan isi satu baris per pendaftar.
          </li>
          <li>Pilih berkasnya di bawah. Semua baris diperiksa dulu; kalau ada satu yang salah, tidak ada data yang masuk.</li>
        </ol>
        <div className="flex flex-col gap-2">
          <label htmlFor="file-impor" className="text-sm font-medium">Berkas .xlsx</label>
          <input
            id="file-impor"
            type="file"
            name="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            required
            className="block w-full text-sm text-ink-2 file:mr-3 file:rounded-md file:border file:border-line-strong file:bg-surface file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-ink hover:file:bg-subtle"
          />
          <p className="text-sm text-ink-3">Maksimal 5 MB.</p>
        </div>
      </IsiModal>
    </form>
  );
}

