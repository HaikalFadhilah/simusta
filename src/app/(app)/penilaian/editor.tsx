"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { useAksi } from "@/components/klien";
import { cx, Kode } from "@/components/ui";
import { simpanPenilaian } from "./actions";

export interface KolomKriteria {
  id: number;
  kode: string;
  nama: string;
  jenis: "BENEFIT" | "COST";
  bobot: number;
  sub: { id: number; keterangan: string; nilai: number }[];
}
export interface BarisNilai {
  id: number;
  nama: string;
  nik: string;
  nilai: Record<number, number | undefined>;
}

const kunci = (p: number, k: number) => `${p}:${k}`;

function TombolSimpan() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="rounded-md bg-white px-3 py-1.5 font-semibold text-ink hover:bg-white/90 disabled:opacity-60">
      {pending ? "Menyimpan…" : "Simpan perubahan"}
    </button>
  );
}

export function EditorPenilaian({ kriteria, baris, bolehUbah }: { kriteria: KolomKriteria[]; baris: BarisNilai[]; bolehUbah: boolean }) {
  const [ubah, setUbah] = useState<Map<string, number>>(new Map());
  const [, aksi] = useAksi(simpanPenilaian);

  // Data server baru (setelah simpan / pindah halaman) → buang perubahan lokal.
  useEffect(() => setUbah(new Map()), [baris]);
  useEffect(() => {
    if (ubah.size === 0) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [ubah.size]);

  const nilaiSel = (b: BarisNilai, k: KolomKriteria) => ubah.get(kunci(b.id, k.id)) ?? b.nilai[k.id];
  const kurang = (b: BarisNilai) => kriteria.filter((k) => nilaiSel(b, k) === undefined).length;
  const atur = (b: BarisNilai, k: KolomKriteria, subId: number) =>
    setUbah((m) => {
      const n = new Map(m);
      if (b.nilai[k.id] === subId) n.delete(kunci(b.id, k.id));
      else n.set(kunci(b.id, k.id), subId);
      return n;
    });

  const sel = (b: BarisNilai, k: KolomKriteria) => {
    const v = nilaiSel(b, k);
    const diubah = ubah.has(kunci(b.id, k.id));
    return (
      <select
        aria-label={`${k.kode} ${k.nama} untuk ${b.nama}`}
        value={v ?? ""}
        disabled={!bolehUbah}
        onChange={(e) => atur(b, k, Number(e.target.value))}
        className={cx("kontrol truncate sm:h-8", v === undefined && "border-dashed text-ink-4", diubah && "border-brand bg-brand-soft/40")}
      >
        {v === undefined && <option value="">Pilih…</option>}
        {k.sub.map((o) => (
          <option key={o.id} value={o.id}>
            {o.nilai} · {o.keterangan}
          </option>
        ))}
      </select>
    );
  };
  const status = (b: BarisNilai) => {
    const n = kurang(b);
    return n === 0 ? <span className="text-ink-3">Lengkap</span> : <span className="font-medium text-warn">Kurang {n}</span>;
  };

  const perubahan = [...ubah.entries()].map(([k, subKriteriaId]) => {
    const [pendaftarId, kriteriaId] = k.split(":").map(Number);
    return { pendaftarId, kriteriaId, subKriteriaId };
  });

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="tabel min-w-[880px]">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 min-w-[190px] bg-subtle">Nama</th>
              {kriteria.map((k) => (
                <th key={k.id} scope="col" className="min-w-[150px] align-bottom">
                  <span className="block text-ink">
                    <Kode className="mr-1.5 text-ink">{k.kode}</Kode>
                    {k.bobot}%
                  </span>
                  <span className="block font-normal text-ink-3">{k.nama}</span>
                </th>
              ))}
              <th scope="col" className="w-24">Status</th>
            </tr>
          </thead>
          <tbody>
            {baris.map((b) => (
              <tr key={b.id} className="[&>td]:py-2">
                <th scope="row" className="sticky left-0 z-10 bg-surface pr-3 text-left font-normal">
                  <Link href={`/pendaftar/${b.id}`} className="font-medium hover:underline">{b.nama}</Link>
                  <Kode className="block text-ink-3">{b.nik}</Kode>
                </th>
                {kriteria.map((k) => (
                  <td key={k.id}>{sel(b, k)}</td>
                ))}
                <td>{status(b)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-line px-5 sm:px-6 md:hidden">
        {baris.map((b) => (
          <li key={b.id} className="flex flex-col gap-3 py-4">
            <div className="flex items-start justify-between gap-2">
              <Link href={`/pendaftar/${b.id}`} className="min-w-0">
                <span className="block font-medium">{b.nama}</span>
                <Kode className="text-ink-3">{b.nik}</Kode>
              </Link>
              {status(b)}
            </div>
            <div className="flex flex-col gap-2">
              {kriteria.map((k) => (
                <label key={k.id} className="flex flex-col gap-1">
                  <span className="text-xs text-ink-3">
                    <Kode className="text-xs text-ink-2">{k.kode}</Kode> {k.nama}
                  </span>
                  {sel(b, k)}
                </label>
              ))}
            </div>
          </li>
        ))}
      </ul>

      {bolehUbah && ubah.size > 0 && (
        <form action={aksi} className="fixed inset-x-4 bottom-4 z-30 flex items-center justify-between gap-3 rounded-lg bg-ink px-4 py-2.5 text-sm text-white shadow-pop lg:right-6 lg:left-[17rem]">
          <input type="hidden" name="perubahan" value={JSON.stringify(perubahan)} />
          <span className="font-medium tnum">{ubah.size} perubahan belum disimpan</span>
          <div className="flex items-center gap-1">
            <button type="button" className="rounded-md px-3 py-1.5 text-white/70 hover:bg-white/10 hover:text-white" onClick={() => setUbah(new Map())}>
              Batalkan
            </button>
            <TombolSimpan />
          </div>
        </form>
      )}
    </>
  );
}
