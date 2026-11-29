"use client";

import { useActionState } from "react";
import { IsiModal, PesanAksi, TombolBatal, TombolKirim, useAksi, useTutupSaatSukses } from "@/components/klien";
import { Field, itemMenu, itemMenuBahaya } from "@/components/ui";
import { AWAL, type HasilAksi } from "@/lib/aksi-tipe";
import { aktifkanPeriode, hapusPeriode, simpanPeriode, tutupPeriode } from "./actions";

export interface DataPeriode {
  id: number;
  nama: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  kuota: number;
  catatan: string | null;
}

export function FormPeriode({ awal }: { awal?: DataPeriode }) {
  const [state, aksi] = useActionState(simpanPeriode, AWAL);
  useTutupSaatSukses(state);
  const g = state.galat ?? {};
  const n = state.nilai ?? {};

  return (
    <form action={aksi} className="flex min-h-0 flex-1 flex-col" noValidate>
      {awal && <input type="hidden" name="id" value={awal.id} />}
      <IsiModal
        kaki={
          <>
            <TombolBatal />
            <TombolKirim>Simpan periode</TombolKirim>
          </>
        }
      >
        <PesanAksi state={state.ok || state.galat ? {} : state} />
        <Field label="Nama periode" htmlFor="nama" galat={g.nama}>
          <input id="nama" name="nama" defaultValue={n.nama ?? awal?.nama} placeholder="Mis. Syawal 1448 H" className="kontrol" aria-invalid={!!g.nama || undefined} />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Mulai" htmlFor="tanggalMulai" galat={g.tanggalMulai}>
            <input id="tanggalMulai" name="tanggalMulai" type="date" defaultValue={n.tanggalMulai ?? awal?.tanggalMulai} className="kontrol" aria-invalid={!!g.tanggalMulai || undefined} />
          </Field>
          <Field label="Selesai" htmlFor="tanggalSelesai" galat={g.tanggalSelesai}>
            <input id="tanggalSelesai" name="tanggalSelesai" type="date" defaultValue={n.tanggalSelesai ?? awal?.tanggalSelesai} className="kontrol" aria-invalid={!!g.tanggalSelesai || undefined} />
          </Field>
        </div>
        <Field label="Kuota penerima" htmlFor="kuota" galat={g.kuota} bantuan="Peringkat 1 sampai kuota otomatis dinyatakan lolos.">
          <input id="kuota" name="kuota" type="number" min={1} inputMode="numeric" defaultValue={n.kuota ?? awal?.kuota ?? 40} className="kontrol w-32 tnum" aria-invalid={!!g.kuota || undefined} />
        </Field>
        <Field label="Catatan" htmlFor="catatan" bantuan="Opsional, mis. sasaran bantuan periode ini.">
          <textarea id="catatan" name="catatan" rows={3} defaultValue={n.catatan ?? awal?.catatan ?? ""} className="kontrol" />
        </Field>
        {!awal && (
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input type="checkbox" name="aktif" className="mt-0.5 size-4 accent-brand" />
            <span>
              <span className="font-medium">Jadikan periode aktif</span>
              <span className="block text-ink-3">Hanya satu periode bisa aktif. Periode aktif sebelumnya dikembalikan ke draft.</span>
            </span>
          </label>
        )}
      </IsiModal>
    </form>
  );
}

/** Item menu yang menjalankan aksi periode. */
export function ItemAksiPeriode({ id, jenis, label, konfirmasi }: { id: number; jenis: "aktifkan" | "tutup" | "hapus"; label: string; konfirmasi?: string }) {
  const fn = { aktifkan: aktifkanPeriode, tutup: tutupPeriode, hapus: hapusPeriode }[jenis] as (p: HasilAksi, fd: FormData) => Promise<HasilAksi>;
  const [, aksi] = useAksi(fn);
  return (
    <form action={aksi}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className={jenis === "aktifkan" ? itemMenu : itemMenuBahaya}
        onClick={(e) => {
          if (konfirmasi && !confirm(konfirmasi)) e.preventDefault();
        }}
      >
        {label}
      </button>
    </form>
  );
}
