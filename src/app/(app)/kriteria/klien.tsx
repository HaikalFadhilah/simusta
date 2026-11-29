"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { Pencil, Trash2 } from "lucide-react";
import { IsiModal, MenuTitik, Modal, PesanAksi, TombolBatal, TombolKirim, useAksi, useTutupSaatSukses } from "@/components/klien";
import { cx, Field, itemMenu, itemMenuBahaya, Kartu, Kode } from "@/components/ui";
import { AWAL } from "@/lib/aksi-tipe";
import { hapusKriteria, simpanBobot, simpanKriteria } from "./actions";

export interface BarisKriteria {
  id: number;
  kode: string;
  nama: string;
  jenis: "BENEFIT" | "COST";
  bobot: number;
  keterangan: string | null;
  jumlahSkala: number;
  jumlahPenilaian: number;
}

export function LabelJenis({ jenis }: { jenis: "BENEFIT" | "COST" }) {
  return <span className="text-ink-3">{jenis === "BENEFIT" ? "Benefit ↑" : "Cost ↓"}</span>;
}

function TombolSimpanBobot({ valid }: { valid: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || !valid} className="rounded-md bg-white px-3 py-1.5 font-semibold text-ink hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50">
      {pending ? "Menyimpan…" : "Simpan bobot"}
    </button>
  );
}

export function EditorBobot({ kriteria, bolehUbah }: { kriteria: BarisKriteria[]; bolehUbah: boolean }) {
  const awal = useMemo(() => Object.fromEntries(kriteria.map((k) => [k.id, String(k.bobot)])), [kriteria]);
  const [bobot, setBobot] = useState<Record<number, string>>(awal);
  const [state, aksi] = useAksi(simpanBobot);
  useEffect(() => setBobot(awal), [awal]);

  const angka = (id: number) => {
    const n = Number(String(bobot[id] ?? "").replace(",", "."));
    return Number.isFinite(n) ? n : 0;
  };
  const total = Math.round(kriteria.reduce((s, k) => s + angka(k.id), 0) * 100) / 100;
  const valid = Math.abs(total - 100) < 0.01;
  const berubah = kriteria.some((k) => String(bobot[k.id]) !== String(k.bobot));
  const selisih = Math.abs(100 - total).toLocaleString("id-ID");

  const input = (k: BarisKriteria) => (
    <div className="relative ml-auto w-24">
      <input
        name={`bobot_${k.id}`}
        form="form-bobot"
        aria-label={`Bobot ${k.kode}`}
        inputMode="decimal"
        value={bobot[k.id] ?? ""}
        onChange={(e) => setBobot((b) => ({ ...b, [k.id]: e.target.value }))}
        disabled={!bolehUbah}
        className={cx("kontrol pr-7 text-right tnum sm:h-8", String(bobot[k.id]) !== String(k.bobot) && "border-brand bg-brand-soft/40")}
      />
      <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-sm text-ink-3">%</span>
    </div>
  );
  const menu = (k: BarisKriteria) =>
    bolehUbah && (
      <MenuTitik label={`Aksi ${k.kode}`}>
        <Modal label={<><Pencil /> Ubah kriteria</>} kelasPemicu={itemMenu} judul={`Ubah ${k.kode}`}>
          <FormKriteria awal={k} />
        </Modal>
        <HapusKriteria k={k} />
      </MenuTitik>
    );
  const statusTotal = valid ? (
    <span className="text-ok">Total bobot 100% — siap dihitung</span>
  ) : (
    <span className="font-medium text-warn">
      Total {total.toLocaleString("id-ID")}% — {total < 100 ? "kurang" : "lebih"} {selisih}%
    </span>
  );

  return (
    <div className="flex flex-col gap-6">
      <Kartu rapat>
      <table className="tabel">
        <thead>
          <tr>
            <th scope="col" className="w-14">Kode</th>
            <th scope="col">Kriteria</th>
            <th scope="col" className="hidden sm:table-cell">Jenis</th>
            <th scope="col" className="hidden md:table-cell">Skala</th>
            <th scope="col" className="text-right">Bobot</th>
            {bolehUbah && <th scope="col" className="w-10"><span className="sr-only">Aksi</span></th>}
          </tr>
        </thead>
        <tbody>
          {kriteria.map((k) => (
            <tr key={k.id}>
              <td><Kode>{k.kode}</Kode></td>
              <td>
                <span className="font-medium">{k.nama}</span>
                <span className="block text-ink-3 sm:hidden"><LabelJenis jenis={k.jenis} /></span>
                {k.keterangan && <span className="hidden text-ink-3 md:block">{k.keterangan}</span>}
              </td>
              <td className="hidden sm:table-cell"><LabelJenis jenis={k.jenis} /></td>
              <td className="hidden md:table-cell">
                <Link href={`/sub-kriteria?k=${k.id}`} className={k.jumlahSkala === 0 ? "font-medium text-bad hover:underline" : "tautan"}>
                  {k.jumlahSkala === 0 ? "Belum ada" : `${k.jumlahSkala} skala`}
                </Link>
              </td>
              <td>{input(k)}</td>
              {bolehUbah && <td className="text-right">{menu(k)}</td>}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={2} className="border-t border-line-strong py-3 text-sm">{statusTotal}</td>
            <td className="hidden border-t border-line-strong sm:table-cell" />
            <td className="hidden border-t border-line-strong md:table-cell" />
            <td className="border-t border-line-strong py-3 pr-3 text-right font-semibold tnum">{total.toLocaleString("id-ID")}%</td>
            {bolehUbah && <td className="border-t border-line-strong" />}
          </tr>
        </tfoot>
      </table>
      <p className="border-t border-line px-5 py-4 text-sm text-ink-3 sm:px-6">
        Normalisasi: benefit <Kode>r = x / max(x)</Kode>, makin besar makin diprioritaskan. Cost <Kode>r = min(x) / x</Kode>, makin kecil makin diprioritaskan.
      </p>
      </Kartu>

      <form id="form-bobot" action={aksi} hidden={!(bolehUbah && berubah)}>
        <div className="fixed inset-x-4 bottom-4 z-30 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-ink px-4 py-2.5 text-sm text-white shadow-pop lg:right-6 lg:left-[17rem]">
          <span className="font-medium">
            Ada perubahan bobot yang belum disimpan{!valid && <span className="text-[#ffd666]"> · total harus 100%</span>}
          </span>
          <div className="flex items-center gap-1">
            <button type="button" className="rounded-md px-3 py-1.5 text-white/70 hover:bg-white/10 hover:text-white" onClick={() => setBobot(awal)}>
              Batalkan
            </button>
            <TombolSimpanBobot valid={valid} />
          </div>
        </div>
      </form>
      <p className="sr-only" role="alert">{state.ok ? "" : state.pesan}</p>
    </div>
  );
}

export function FormKriteria({ awal }: { awal?: BarisKriteria }) {
  const [state, aksi] = useActionState(simpanKriteria, AWAL);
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
            <TombolKirim>{awal ? "Simpan perubahan" : "Tambah kriteria"}</TombolKirim>
          </>
        }
      >
        <PesanAksi state={state.ok ? {} : state} />
        <div className="grid grid-cols-[6rem_1fr] gap-4">
          <Field label="Kode" htmlFor="kode" galat={g.kode}>
            <input id="kode" name="kode" defaultValue={n.kode ?? awal?.kode} placeholder="C6" className="kontrol font-mono uppercase" aria-invalid={!!g.kode || undefined} />
          </Field>
          <Field label="Nama kriteria" htmlFor="nama" galat={g.nama}>
            <input id="nama" name="nama" defaultValue={n.nama ?? awal?.nama} className="kontrol" aria-invalid={!!g.nama || undefined} />
          </Field>
        </div>
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-sm font-medium">Jenis</legend>
          {(
            [
              ["BENEFIT", "Benefit", "nilai makin besar makin diprioritaskan"],
              ["COST", "Cost", "nilai makin kecil makin diprioritaskan"],
            ] as const
          ).map(([v, l, d]) => (
            <label key={v} className="flex cursor-pointer items-start gap-3 text-sm">
              <input type="radio" name="jenis" value={v} defaultChecked={(n.jenis ?? awal?.jenis ?? "BENEFIT") === v} className="mt-0.5 size-4 accent-brand" />
              <span>
                <span className="font-medium">{l}</span> <span className="text-ink-3">— {d}</span>
              </span>
            </label>
          ))}
          {g.jenis && <p className="text-sm text-bad">{g.jenis}</p>}
        </fieldset>
        <Field label="Keterangan" htmlFor="keterangan" bantuan="Opsional">
          <textarea id="keterangan" name="keterangan" rows={2} defaultValue={n.keterangan ?? awal?.keterangan ?? ""} className="kontrol" />
        </Field>
        {!awal && <p className="text-sm text-ink-3">Kriteria baru dimulai dengan bobot 0%. Atur bobotnya setelah ditambahkan supaya total tetap 100%.</p>}
      </IsiModal>
    </form>
  );
}

function HapusKriteria({ k }: { k: BarisKriteria }) {
  const [, aksi] = useAksi(hapusKriteria);
  const terpakai = k.jumlahPenilaian > 0;
  return (
    <form action={aksi}>
      <input type="hidden" name="id" value={k.id} />
      <button
        type="submit"
        className={cx(itemMenuBahaya, terpakai && "cursor-not-allowed opacity-50")}
        disabled={terpakai}
        title={terpakai ? `Dipakai di ${k.jumlahPenilaian} penilaian` : undefined}
        onClick={(e) => {
          if (!confirm(`Hapus kriteria ${k.kode} ${k.nama}?`)) e.preventDefault();
        }}
      >
        <Trash2 /> {terpakai ? "Tidak bisa dihapus (dipakai)" : "Hapus"}
      </button>
    </form>
  );
}
