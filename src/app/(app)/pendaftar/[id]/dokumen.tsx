"use client";

import { useRef } from "react";
import { TombolKirim, useAksi } from "@/components/klien";
import { Badge, tombol } from "@/components/ui";
import { ubahStatusDokumen, unggahDokumen } from "../actions";

export interface KartuDok {
  jenis: "KTP" | "KK" | "SKTM";
  label: string;
  dok: { id: number; namaFile: string; ukuran: string; mime: string; status: "MENUNGGU" | "TERVERIFIKASI" | "PERLU_DICEK" } | null;
}

const BADGE = {
  TERVERIFIKASI: <Badge nada="success">Terverifikasi</Badge>,
  PERLU_DICEK: <Badge nada="warning">Perlu dicek</Badge>,
  MENUNGGU: <Badge>Menunggu</Badge>,
};

export function BarisDokumen({ pendaftarId, item, bolehUbah }: { pendaftarId: number; item: KartuDok; bolehUbah: boolean }) {
  const [, unggah] = useAksi(unggahDokumen);
  const [, ubahStatus] = useAksi(ubahStatusDokumen);
  const formUnggah = useRef<HTMLFormElement>(null);
  const d = item.dok;

  return (
    <li className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
          {item.label} {d ? BADGE[d.status] : <Badge nada="warning">Belum ada</Badge>}
        </p>
        {d && (
          <p className="truncate text-sm text-ink-3">
            <a href={`/api/dokumen/${d.id}`} target="_blank" rel="noopener" className="tautan">
              {d.namaFile}
            </a>{" "}
            · {d.ukuran}
          </p>
        )}
      </div>
      {bolehUbah && (
        <div className="flex flex-wrap items-center gap-2">
          {d && (
            <form action={ubahStatus} className="flex items-center gap-2">
              <input type="hidden" name="id" value={d.id} />
              <select name="status" defaultValue={d.status} aria-label={`Status ${item.label}`} className="kontrol h-8 w-auto py-0 text-sm sm:h-8">
                <option value="TERVERIFIKASI">Terverifikasi</option>
                <option value="PERLU_DICEK">Perlu dicek</option>
                <option value="MENUNGGU">Menunggu</option>
              </select>
              <TombolKirim ukuran="sm" varian="secondary" teksProses="…">
                Simpan
              </TombolKirim>
            </form>
          )}
          <form ref={formUnggah} action={unggah}>
            <input type="hidden" name="pendaftarId" value={pendaftarId} />
            <input type="hidden" name="jenis" value={item.jenis} />
            <label className={tombol(d ? "ghost" : "secondary", "sm", "cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand")}>
              {d ? "Ganti berkas" : "Unggah"}
              <input type="file" name="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" onChange={() => formUnggah.current?.requestSubmit()} />
            </label>
          </form>
        </div>
      )}
    </li>
  );
}
