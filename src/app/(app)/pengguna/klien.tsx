"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { IsiModal, PesanAksi, TombolBatal, TombolKirim, useModal, useTutupSaatSukses } from "@/components/klien";
import { Field, Pemberitahuan, tombol } from "@/components/ui";
import { AWAL } from "@/lib/aksi-tipe";
import { aturAktif, resetSandi, ubahPeran, undangPengguna } from "./actions";

const PERAN = [
  ["AMIL", "Amil", "Input pendaftar, penilaian, dan menjalankan perhitungan"],
  ["PIMPINAN", "Pimpinan", "Melihat hasil, mengubah status manual, finalisasi, laporan"],
  ["ADMIN", "Admin", "Kelola semua data, kriteria, periode, dan akun"],
] as const;

function PilihanPeran({ role, setRole }: { role: string; setRole: (r: string) => void }) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 text-sm font-medium">Peran</legend>
      {PERAN.map(([v, l, d]) => (
        <label key={v} className="flex cursor-pointer items-start gap-3 text-sm">
          <input type="radio" name="role" value={v} checked={role === v} onChange={() => setRole(v)} className="mt-0.5 size-4 shrink-0 accent-brand" />
          <span>
            <span className="block font-medium">{l}</span>
            <span className="block text-ink-3">{d}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/** Kata sandi sementara ditampilkan sekali. */
function SandiSekali({ email, sandi, onSelesai }: { email: string; sandi: string; onSelesai: () => void }) {
  const [tersalin, setTersalin] = useState(false);
  return (
    <IsiModal
      kaki={
        <button type="button" onClick={onSelesai} className={tombol("primary")}>
          Selesai
        </button>
      }
    >
      <Pemberitahuan nada="success">Berikan kata sandi sementara ini langsung ke pengguna. Kata sandi hanya ditampilkan sekali dan sebaiknya diganti setelah masuk.</Pemberitahuan>
      <dl className="grid grid-cols-[6rem_1fr] items-center gap-x-3 gap-y-3 text-sm">
        <dt className="text-ink-3">Email</dt>
        <dd className="font-medium break-all">{email}</dd>
        <dt className="text-ink-3">Kata sandi</dt>
        <dd className="flex items-center gap-2">
          <code className="rounded-sm bg-canvas px-2 py-1 font-mono text-[15px]">{sandi}</code>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(sandi);
              setTersalin(true);
            }}
            className={tombol("ghost", "sm")}
          >
            {tersalin ? "Tersalin" : "Salin"}
          </button>
        </dd>
      </dl>
    </IsiModal>
  );
}

export function FormUndang() {
  const [state, aksi] = useActionState(undangPengguna, AWAL);
  const m = useModal();
  const router = useRouter();
  const [role, setRole] = useState<string>(state.nilai?.role ?? "AMIL");
  const g = state.galat ?? {};
  const n = state.nilai ?? {};

  if (state.ok && state.data) {
    return (
      <SandiSekali
        email={state.data.email}
        sandi={state.data.sandi}
        onSelesai={() => {
          m?.tutup();
          router.refresh();
        }}
      />
    );
  }

  return (
    <form action={aksi} className="flex min-h-0 flex-1 flex-col" noValidate>
      <IsiModal
        kaki={
          <>
            <TombolBatal />
            <TombolKirim>Buat akun</TombolKirim>
          </>
        }
      >
        <PesanAksi state={state.galat ? {} : state} />
        <Field label="Nama" htmlFor="nama" galat={g.nama}>
          <input id="nama" name="nama" defaultValue={n.nama} className="kontrol" aria-invalid={!!g.nama || undefined} />
        </Field>
        <Field label="Email" htmlFor="email" galat={g.email}>
          <input id="email" name="email" type="email" defaultValue={n.email} className="kontrol" aria-invalid={!!g.email || undefined} />
        </Field>
        <PilihanPeran role={role} setRole={setRole} />
        <p className="text-sm text-ink-3">Kata sandi sementara ditampilkan setelah akun dibuat.</p>
      </IsiModal>
    </form>
  );
}

export function FormPeran({ id, roleAwal }: { id: number; roleAwal: string }) {
  const [state, aksi] = useActionState(ubahPeran, AWAL);
  useTutupSaatSukses(state);
  const [role, setRole] = useState(roleAwal);
  return (
    <form action={aksi} className="flex min-h-0 flex-1 flex-col">
      <input type="hidden" name="id" value={id} />
      <IsiModal
        kaki={
          <>
            <TombolBatal />
            <TombolKirim>Simpan peran</TombolKirim>
          </>
        }
      >
        <PesanAksi state={state.ok ? {} : state} />
        <PilihanPeran role={role} setRole={setRole} />
      </IsiModal>
    </form>
  );
}

export function FormResetSandi({ id, nama }: { id: number; nama: string }) {
  const [state, aksi] = useActionState(resetSandi, AWAL);
  const m = useModal();
  if (state.ok && state.data) return <SandiSekali email={state.data.email} sandi={state.data.sandi} onSelesai={() => m?.tutup()} />;
  return (
    <form action={aksi} className="flex min-h-0 flex-1 flex-col">
      <input type="hidden" name="id" value={id} />
      <IsiModal
        kaki={
          <>
            <TombolBatal />
            <TombolKirim teksProses="Mengatur ulang…">Atur ulang</TombolKirim>
          </>
        }
      >
        <PesanAksi state={state} />
        <p className="text-sm text-ink-2">
          Kata sandi <span className="font-medium text-ink">{nama}</span> akan diganti dengan kata sandi sementara, dan semua sesi masuknya berakhir.
        </p>
      </IsiModal>
    </form>
  );
}

export function FormAktif({ id, nama, aktif }: { id: number; nama: string; aktif: boolean }) {
  const [state, aksi] = useActionState(aturAktif, AWAL);
  useTutupSaatSukses(state);
  return (
    <form action={aksi} className="flex min-h-0 flex-1 flex-col">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="aktif" value={aktif ? "0" : "1"} />
      <IsiModal
        kaki={
          <>
            <TombolBatal />
            <TombolKirim varian={aktif ? "dangerSolid" : "primary"}>{aktif ? "Nonaktifkan" : "Aktifkan"}</TombolKirim>
          </>
        }
      >
        <PesanAksi state={state.ok ? {} : state} />
        <p className="text-sm text-ink-2">
          <span className="font-medium text-ink">{nama}</span> {aktif ? "tidak bisa masuk sampai diaktifkan kembali. Data yang pernah dibuatnya tetap ada." : "bisa masuk lagi dengan kata sandi terakhirnya."}
        </p>
      </IsiModal>
    </form>
  );
}
