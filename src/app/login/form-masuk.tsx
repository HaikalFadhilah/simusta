"use client";

import { useActionState, useState } from "react";
import { masuk } from "./actions";
import { TombolKirim } from "@/components/klien";
import { Field, Pemberitahuan } from "@/components/ui";
import { AWAL } from "@/lib/aksi-tipe";

export function FormMasuk() {
  const [state, aksi] = useActionState(masuk, AWAL);
  const [lihat, setLihat] = useState(false);
  const galat = state.galat ?? {};
  const salah = Boolean(state.pesan);

  return (
    <form action={aksi} className="flex flex-col gap-4" noValidate>
      <Field label="Email" htmlFor="email" galat={galat.email}>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          required
          placeholder="nama@instansi.id"
          defaultValue={state.nilai?.email}
          aria-invalid={Boolean(galat.email) || undefined}
          className="kontrol"
        />
      </Field>

      <Field
        label="Kata sandi"
        htmlFor="sandi"
        galat={galat.sandi}
        kanan={
          <button type="button" onClick={() => setLihat((v) => !v)} aria-pressed={lihat} className="text-sm text-ink-3 hover:text-ink">
            {lihat ? "Sembunyikan" : "Tampilkan"}
          </button>
        }
      >
        <input
          id="sandi"
          name="sandi"
          type={lihat ? "text" : "password"}
          autoComplete="current-password"
          required
          aria-invalid={Boolean(galat.sandi || salah) || undefined}
          className="kontrol"
        />
      </Field>

      {state.pesan && <Pemberitahuan nada="danger">{state.pesan}</Pemberitahuan>}

      <TombolKirim className="mt-1 w-full" teksProses="Memeriksa…">
        Masuk
      </TombolKirim>

      <p className="text-sm text-ink-3">Lupa kata sandi? Hubungi administrator untuk mengatur ulang akun Anda.</p>
    </form>
  );
}
