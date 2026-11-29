"use client";

import { useActionState } from "react";
import { Trash2 } from "lucide-react";
import { IsiModal, PesanAksi, TombolBatal, TombolKirim, useAksi, useTutupSaatSukses } from "@/components/klien";
import { cx, Field } from "@/components/ui";
import { AWAL } from "@/lib/aksi-tipe";
import { hapusSub, simpanSub } from "./actions";

export function FormSub({ kriteriaId, awal, nilaiSaran }: { kriteriaId: number; awal?: { id: number; keterangan: string; nilai: number }; nilaiSaran?: number }) {
  const [state, aksi] = useActionState(simpanSub, AWAL);
  useTutupSaatSukses(state);
  const g = state.galat ?? {};
  const n = state.nilai ?? {};
  return (
    <form action={aksi} className="flex min-h-0 flex-1 flex-col" noValidate>
      <input type="hidden" name="kriteriaId" value={kriteriaId} />
      {awal && <input type="hidden" name="id" value={awal.id} />}
      <IsiModal
        kaki={
          <>
            <TombolBatal />
            <TombolKirim>Simpan skala</TombolKirim>
          </>
        }
      >
        <PesanAksi state={state.ok || state.galat ? {} : state} />
        <Field label="Keterangan" htmlFor="keterangan" galat={g.keterangan} bantuan="Mis. Rp 1.000.000 – 2.000.000, atau 4–5 orang.">
          <input id="keterangan" name="keterangan" defaultValue={n.keterangan ?? awal?.keterangan} className="kontrol" aria-invalid={!!g.keterangan || undefined} />
        </Field>
        <Field label="Nilai" htmlFor="nilai" galat={g.nilai} bantuan="Angka yang masuk ke matriks keputusan. Harus lebih dari 0.">
          <input id="nilai" name="nilai" type="number" min={1} inputMode="numeric" defaultValue={n.nilai ?? awal?.nilai ?? nilaiSaran} className="kontrol w-28 tnum" aria-invalid={!!g.nilai || undefined} />
        </Field>
      </IsiModal>
    </form>
  );
}

export function TombolHapusSub({ id, dipakai }: { id: number; dipakai: number }) {
  const [, aksi] = useAksi(hapusSub);
  const terkunci = dipakai > 0;
  return (
    <form action={aksi}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        aria-label={terkunci ? `Tidak bisa dihapus, dipakai ${dipakai} pendaftar` : "Hapus skala"}
        title={terkunci ? `Dipakai ${dipakai} pendaftar, tidak bisa dihapus` : "Hapus skala"}
        aria-disabled={terkunci}
        onClick={(e) => {
          if (terkunci || !confirm("Hapus skala ini?")) e.preventDefault();
        }}
        className={cx("inline-flex size-9 items-center justify-center rounded-md", terkunci ? "cursor-not-allowed text-ink-4/50" : "text-ink-3 hover:bg-bad-bg hover:text-bad")}
      >
        <Trash2 className="size-4" />
      </button>
    </form>
  );
}
