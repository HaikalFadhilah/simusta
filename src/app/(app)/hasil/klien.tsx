"use client";

import { useActionState, useState } from "react";
import { IsiModal, Modal, PesanAksi, TombolBatal, TombolKirim, useAksi, useTutupSaatSukses } from "@/components/klien";
import { Field, tombol } from "@/components/ui";
import { AWAL } from "@/lib/aksi-tipe";
import { finalisasi, ubahStatusManual } from "./actions";

export interface DataOverride {
  hasilId: number;
  nama: string;
  peringkat: number;
  skor: string;
  status: "LOLOS" | "TIDAK_LOLOS";
  statusOtomatis: "LOLOS" | "TIDAK_LOLOS";
  alasan: string | null;
}

export function FormOverride({ d }: { d: DataOverride }) {
  const [state, aksi] = useActionState(ubahStatusManual, AWAL);
  useTutupSaatSukses(state);
  const [status, setStatus] = useState<"LOLOS" | "TIDAK_LOLOS">((state.nilai?.status as "LOLOS") ?? d.status);
  const [alasan, setAlasan] = useState(state.nilai?.alasan ?? d.alasan ?? "");
  const kembali = status === d.statusOtomatis;
  const g = state.galat ?? {};

  return (
    <form action={aksi} className="flex min-h-0 flex-1 flex-col" noValidate>
      <input type="hidden" name="hasilId" value={d.hasilId} />
      <IsiModal
        kaki={
          <>
            <TombolBatal />
            <TombolKirim>{kembali && d.status !== d.statusOtomatis ? "Kembalikan ke otomatis" : "Simpan perubahan"}</TombolKirim>
          </>
        }
      >
        <PesanAksi state={state.ok || state.galat ? {} : state} />
        <p className="text-sm text-ink-2">
          Peringkat {d.peringkat}, skor {d.skor}. Hasil otomatis: <span className="font-medium text-ink">{d.statusOtomatis === "LOLOS" ? "lolos" : "tidak lolos"}</span>.
        </p>
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-sm font-medium">Status</legend>
          {(
            [
              ["LOLOS", "Lolos"],
              ["TIDAK_LOLOS", "Tidak lolos"],
            ] as const
          ).map(([v, l]) => (
            <label key={v} className="flex cursor-pointer items-center gap-3 text-sm">
              <input type="radio" name="status" value={v} checked={status === v} onChange={() => setStatus(v)} className="size-4 accent-brand" />
              {l}
              {v === d.statusOtomatis && <span className="text-ink-4">(otomatis)</span>}
            </label>
          ))}
        </fieldset>
        {kembali ? (
          d.status !== d.statusOtomatis && <p className="text-sm text-ink-3">Menyimpan akan menghapus catatan perubahan manual.</p>
        ) : (
          <Field label="Alasan" htmlFor="alasan" galat={g.alasan} bantuan="Dicatat di log aktivitas dan tampil di laporan." kanan={<span className="text-sm text-ink-4 tnum">{alasan.length}/500</span>}>
            <textarea id="alasan" name="alasan" rows={3} maxLength={500} value={alasan} onChange={(e) => setAlasan(e.target.value)} placeholder="Mis. hasil verifikasi lapangan" className="kontrol" aria-invalid={!!g.alasan || undefined} />
          </Field>
        )}
      </IsiModal>
    </form>
  );
}

export function TombolFinalisasi({ periodeId, nama, boleh }: { periodeId: number; nama: string; boleh: boolean }) {
  const [, aksi] = useAksi(finalisasi);
  if (!boleh) {
    return (
      <button type="button" disabled title="Hanya Pimpinan yang dapat memfinalisasi" className={tombol("secondary")}>
        Finalisasi hasil
      </button>
    );
  }
  return (
    <Modal
      label="Finalisasi hasil"
      kelasPemicu={tombol("primary")}
      judul="Finalisasi hasil seleksi?"
      deskripsi={`Data pendaftar, penilaian, dan hasil periode ${nama} akan dikunci dan tidak bisa diubah lagi.`}
      lebar="sm:max-w-md"
    >
      <form action={aksi} className="flex min-h-0 flex-1 flex-col">
        <input type="hidden" name="periodeId" value={periodeId} />
        <div className="flex flex-col-reverse gap-2 px-6 pt-4 pb-6 sm:flex-row sm:justify-end [&>*]:w-full sm:[&>*]:w-auto">
          <TombolBatal />
          <TombolKirim teksProses="Memfinalisasi…">Ya, finalisasi</TombolKirim>
        </div>
      </form>
    </Modal>
  );
}
