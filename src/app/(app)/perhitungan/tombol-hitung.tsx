"use client";

import { useActionState } from "react";
import { TombolKirim } from "@/components/klien";
import { AWAL } from "@/lib/aksi-tipe";
import { aksiHitung } from "./actions";

export function TombolHitung({ periodeId, ulang }: { periodeId: number; ulang?: boolean }) {
  const [state, aksi] = useActionState(aksiHitung, AWAL);
  return (
    <form action={aksi} className="relative">
      <input type="hidden" name="periodeId" value={periodeId} />
      <TombolKirim teksProses="Menghitung…" className="w-full">
        {ulang ? "Hitung ulang" : "Jalankan perhitungan"}
      </TombolKirim>
      {state.pesan && !state.ok && (
        <p role="alert" className="mt-2 rounded-md bg-bad-bg px-3 py-2 text-sm text-bad sm:absolute sm:right-0 sm:z-20 sm:w-72 sm:shadow-pop">
          {state.pesan}
        </p>
      )}
    </form>
  );
}
