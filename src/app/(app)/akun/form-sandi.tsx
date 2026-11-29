"use client";

import { useActionState } from "react";
import { PesanAksi, TombolKirim } from "@/components/klien";
import { Field } from "@/components/ui";
import { AWAL } from "@/lib/aksi-tipe";
import { gantiSandi } from "./actions";

export function FormSandi() {
  const [state, aksi] = useActionState(gantiSandi, AWAL);
  const g = state.galat ?? {};
  return (
    <form action={aksi} className="flex flex-col gap-4" noValidate>
      <PesanAksi state={state.galat ? {} : state} />
      <Field label="Kata sandi saat ini" htmlFor="sandiLama" galat={g.sandiLama}>
        <input id="sandiLama" name="sandiLama" type="password" autoComplete="current-password" className="kontrol" aria-invalid={!!g.sandiLama || undefined} />
      </Field>
      <Field label="Kata sandi baru" htmlFor="sandiBaru" galat={g.sandiBaru} bantuan="Minimal 8 karakter, berisi huruf dan angka.">
        <input id="sandiBaru" name="sandiBaru" type="password" autoComplete="new-password" className="kontrol" aria-invalid={!!g.sandiBaru || undefined} />
      </Field>
      <Field label="Ulangi kata sandi baru" htmlFor="sandiUlang" galat={g.sandiUlang}>
        <input id="sandiUlang" name="sandiUlang" type="password" autoComplete="new-password" className="kontrol" aria-invalid={!!g.sandiUlang || undefined} />
      </Field>
      <TombolKirim className="self-start">Simpan kata sandi</TombolKirim>
    </form>
  );
}
