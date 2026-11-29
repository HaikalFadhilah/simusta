"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { PesanAksi, TombolKirim } from "@/components/klien";
import { BagianForm, cx, Field, tombol } from "@/components/ui";
import { AWAL } from "@/lib/aksi-tipe";
import { simpanPendaftar } from "./actions";

const ASNAF: [string, string, string][] = [
  ["FAKIR", "Fakir", "tidak punya penghasilan"],
  ["MISKIN", "Miskin", "penghasilan kurang mencukupi"],
  ["GHARIMIN", "Gharimin", "terlilit utang"],
  ["IBNU_SABIL", "Ibnu sabil", "musafir kehabisan bekal"],
  ["MUALAF", "Mualaf", "baru memeluk Islam"],
  ["FISABILILLAH", "Fisabilillah", "di jalan Allah"],
  ["RIQAB", "Riqab", "memerdekakan budak"],
  ["AMIL", "Amil", "pengelola zakat"],
];
const DOKUMEN: [string, string][] = [
  ["KTP", "KTP"],
  ["KK", "Kartu Keluarga"],
  ["SKTM", "Surat Keterangan Tidak Mampu"],
];

export interface NilaiAwalPendaftar {
  id?: number;
  nik: string;
  noKk: string;
  nama: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: "L" | "P" | "";
  noHp: string;
  alamat: string;
  kelurahan: string;
  kecamatan: string;
  kota: string;
  asnaf: string;
  jumlahTanggungan: number;
  penghasilan: number;
  dokumen: Record<string, { nama: string; ukuran: string } | undefined>;
}

const ribuan = (n: string) => (n ? Number(n).toLocaleString("id-ID") : "");

export function FormPendaftar({ awal, kecamatan, batal }: { awal: NilaiAwalPendaftar; kecamatan: string[]; batal: string }) {
  const [state, aksi] = useActionState(simpanPendaftar, AWAL);
  const g = state.galat ?? {};
  const n = state.nilai ?? {};

  const [nik, setNik] = useState(awal.nik);
  const [noKk, setNoKk] = useState(awal.noKk);
  const [nama, setNama] = useState(awal.nama);
  const [jk, setJk] = useState(awal.jenisKelamin);
  const [alamat, setAlamat] = useState(awal.alamat);
  const [kel, setKel] = useState(awal.kelurahan);
  const [kec, setKec] = useState(awal.kecamatan);
  const [asnaf, setAsnaf] = useState(awal.asnaf);
  const [tanggungan, setTanggungan] = useState(String(awal.jumlahTanggungan));
  const [penghasilan, setPenghasilan] = useState(awal.penghasilan ? String(awal.penghasilan) : "");
  const [berkas, setBerkas] = useState<Record<string, { nama: string; ukuran: string } | undefined>>(awal.dokumen);

  // React mereset input file setelah action; tampilan dokumen ikut dikembalikan supaya tidak menyesatkan.
  useEffect(() => {
    if (state.pesan && !state.ok) setBerkas(awal.dokumen);
  }, [state, awal.dokumen]);

  const invalid = (k: string) => (g[k] ? true : undefined);
  const hitung = (v: string) => <span className={cx("text-sm tnum", v.length === 16 ? "text-ok" : "text-ink-4")}>{v.length}/16</span>;

  return (
    <form action={aksi} noValidate className="flex flex-col">
      {awal.id && <input type="hidden" name="id" value={awal.id} />}
      {state.pesan && !state.ok && (
        <div className="mb-8">
          <PesanAksi state={state} />
        </div>
      )}

      <BagianForm judul="Identitas" deskripsi="Sesuai KTP dan Kartu Keluarga. NIK dipakai untuk mencegah pendaftaran ganda dalam satu periode.">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="NIK" htmlFor="nik" galat={g.nik} kanan={hitung(nik)}>
            <input id="nik" name="nik" inputMode="numeric" autoComplete="off" maxLength={16} value={nik} onChange={(e) => setNik(e.target.value.replace(/\D/g, "").slice(0, 16))} className="kontrol font-mono" aria-invalid={invalid("nik")} />
          </Field>
          <Field label="No. KK" htmlFor="noKk" galat={g.noKk} kanan={hitung(noKk)}>
            <input id="noKk" name="noKk" inputMode="numeric" autoComplete="off" maxLength={16} value={noKk} onChange={(e) => setNoKk(e.target.value.replace(/\D/g, "").slice(0, 16))} className="kontrol font-mono" aria-invalid={invalid("noKk")} />
          </Field>
        </div>
        <Field label="Nama lengkap" htmlFor="nama" galat={g.nama}>
          <input id="nama" name="nama" autoComplete="off" value={nama} onChange={(e) => setNama(e.target.value)} className="kontrol" aria-invalid={invalid("nama")} />
        </Field>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Tempat lahir" htmlFor="tempatLahir" galat={g.tempatLahir}>
            <input id="tempatLahir" name="tempatLahir" defaultValue={n.tempatLahir ?? awal.tempatLahir} className="kontrol" aria-invalid={invalid("tempatLahir")} />
          </Field>
          <Field label="Tanggal lahir" htmlFor="tanggalLahir" galat={g.tanggalLahir}>
            <input id="tanggalLahir" name="tanggalLahir" type="date" max={new Date().toISOString().slice(0, 10)} defaultValue={n.tanggalLahir ?? awal.tanggalLahir} className="kontrol" aria-invalid={invalid("tanggalLahir")} />
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">Jenis kelamin</legend>
            <div className="flex gap-6">
              {(
                [
                  ["L", "Laki-laki"],
                  ["P", "Perempuan"],
                ] as const
              ).map(([v, l]) => (
                <label key={v} className="flex cursor-pointer items-center gap-2 text-sm">
                  <input type="radio" name="jenisKelamin" value={v} checked={jk === v} onChange={() => setJk(v)} className="size-4 accent-brand" />
                  {l}
                </label>
              ))}
            </div>
            {g.jenisKelamin && <p className="text-sm text-bad">{g.jenisKelamin}</p>}
          </fieldset>
          <Field label="No. HP" htmlFor="noHp" galat={g.noHp} bantuan="Opsional">
            <div className="flex">
              <span className="inline-flex items-center rounded-l-md border border-r-0 border-line-strong bg-subtle px-3 text-sm text-ink-3">+62</span>
              <input id="noHp" name="noHp" type="tel" inputMode="tel" defaultValue={n.noHp ?? awal.noHp} placeholder="812xxxxxxxx" className="kontrol rounded-l-none tnum" aria-invalid={invalid("noHp")} />
            </div>
          </Field>
        </div>
      </BagianForm>

      <BagianForm judul="Alamat" deskripsi="Alamat tempat tinggal saat ini, bukan alamat KTP bila berbeda.">
        <Field label="Jalan, nomor rumah, RT/RW" htmlFor="alamat" galat={g.alamat}>
          <textarea id="alamat" name="alamat" rows={2} value={alamat} onChange={(e) => setAlamat(e.target.value)} className="kontrol" aria-invalid={invalid("alamat")} />
        </Field>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <Field label="Kelurahan" htmlFor="kelurahan" galat={g.kelurahan}>
            <input id="kelurahan" name="kelurahan" value={kel} onChange={(e) => setKel(e.target.value)} className="kontrol" aria-invalid={invalid("kelurahan")} />
          </Field>
          <Field label="Kecamatan" htmlFor="kecamatan" galat={g.kecamatan}>
            <input id="kecamatan" name="kecamatan" list="daftar-kecamatan" value={kec} onChange={(e) => setKec(e.target.value)} className="kontrol" aria-invalid={invalid("kecamatan")} />
            <datalist id="daftar-kecamatan">
              {kecamatan.map((k) => (
                <option key={k} value={k} />
              ))}
            </datalist>
          </Field>
          <Field label="Kota" htmlFor="kota" galat={g.kota}>
            <input id="kota" name="kota" defaultValue={n.kota ?? awal.kota} className="kontrol" aria-invalid={invalid("kota")} />
          </Field>
        </div>
      </BagianForm>

      <BagianForm judul="Kategori & kondisi" deskripsi="Penghasilan dan tanggungan juga menjadi dasar nilai kriteria C1 dan C2 di menu Penilaian.">
        <Field label="Asnaf" htmlFor="asnaf" galat={g.asnaf}>
          <select id="asnaf" name="asnaf" value={asnaf} onChange={(e) => setAsnaf(e.target.value)} className="kontrol" aria-invalid={invalid("asnaf")}>
            <option value="" disabled>
              Pilih kategori
            </option>
            {ASNAF.map(([v, l, d]) => (
              <option key={v} value={v}>
                {l} — {d}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Jumlah tanggungan" htmlFor="jumlahTanggungan" galat={g.jumlahTanggungan} bantuan="Orang yang dibiayai kepala keluarga">
            <input id="jumlahTanggungan" name="jumlahTanggungan" inputMode="numeric" value={tanggungan} onChange={(e) => setTanggungan(e.target.value.replace(/\D/g, "").slice(0, 2))} className="kontrol tnum" aria-invalid={invalid("jumlahTanggungan")} />
          </Field>
          <Field label="Penghasilan per bulan" htmlFor="penghasilan" galat={g.penghasilan} bantuan="Total pendapatan rumah tangga">
            <div className="flex">
              <span className="inline-flex items-center rounded-l-md border border-r-0 border-line-strong bg-subtle px-3 text-sm text-ink-3">Rp</span>
              <input id="penghasilan" inputMode="numeric" value={ribuan(penghasilan)} onChange={(e) => setPenghasilan(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="0" className="kontrol rounded-l-none tnum" aria-invalid={invalid("penghasilan")} />
              <input type="hidden" name="penghasilan" value={penghasilan} />
            </div>
          </Field>
        </div>
      </BagianForm>

      <BagianForm judul="Dokumen pendukung" deskripsi="PDF, JPG, atau PNG, maksimal 2 MB per berkas. Dokumen baru berstatus menunggu verifikasi.">
        <ul className="divide-y divide-line rounded-md border border-line">
          {DOKUMEN.map(([j, l]) => {
            const ada = berkas[j];
            return (
              <li key={j} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{l}</p>
                  <p className={cx("truncate text-sm", ada ? "text-ink-3" : "text-ink-4")}>{ada ? `${ada.nama} · ${ada.ukuran}` : "Belum ada berkas"}</p>
                  {g[`dok_${j}`] && <p className="text-sm text-bad">{g[`dok_${j}`]}</p>}
                </div>
                <label className={tombol("secondary", "sm", "cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand")}>
                  {ada ? "Ganti" : "Pilih berkas"}
                  <input
                    type="file"
                    name={`dok_${j}`}
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      setBerkas((b) => ({ ...b, [j]: f ? { nama: f.name, ukuran: f.size > 1048576 ? `${(f.size / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(f.size / 1024))} KB` } : awal.dokumen[j] }));
                    }}
                  />
                </label>
              </li>
            );
          })}
        </ul>
      </BagianForm>

      <div className="flex flex-col-reverse gap-2 border-t border-line pt-6 sm:flex-row sm:justify-end">
        <Link href={batal} className={tombol("ghost")}>
          Batal
        </Link>
        <TombolKirim>Simpan pendaftar</TombolKirim>
      </div>
    </form>
  );
}
