"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, useActionState, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { ChevronsUpDown, KeyRound, LogOut, Menu, X } from "lucide-react";
import { AWAL, type HasilAksi } from "@/lib/aksi-tipe";
import { cx, tombol } from "./ui";

// ── Tombol kirim dengan status pending ─────────────────
export function TombolKirim({
  children,
  varian = "primary",
  ukuran = "md",
  className,
  teksProses = "Menyimpan…",
  ...rest
}: {
  children: ReactNode;
  varian?: Parameters<typeof tombol>[0];
  ukuran?: Parameters<typeof tombol>[1];
  className?: string;
  teksProses?: string;
} & Omit<React.ComponentProps<"button">, "children">) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || rest.disabled} aria-busy={pending} {...rest} className={tombol(varian, ukuran, className)}>
      {pending ? teksProses : children}
    </button>
  );
}

// ── Modal / drawer berbasis <dialog> ───────────────────
const KonteksModal = createContext<{ tutup: () => void } | null>(null);
export const useModal = () => useContext(KonteksModal);

export function Modal({
  label,
  kelasPemicu,
  judulPemicu,
  judul,
  deskripsi,
  children,
  posisi = "tengah",
  lebar = "sm:max-w-lg",
}: {
  label: ReactNode;
  kelasPemicu: string;
  judulPemicu?: string;
  judul: string;
  deskripsi?: ReactNode;
  children: ReactNode;
  posisi?: "tengah" | "kanan";
  lebar?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // Isi hanya dirender saat terbuka: form selalu bersih & tidak ada id kembar.
  const [terbuka, setTerbuka] = useState(false);
  const tutup = () => ref.current?.close();

  useEffect(() => {
    if (terbuka && ref.current && !ref.current.open) ref.current.showModal();
  }, [terbuka]);

  return (
    <>
      <button type="button" onClick={() => setTerbuka(true)} className={kelasPemicu} aria-label={judulPemicu} title={judulPemicu}>
        {label}
      </button>
      <dialog
        ref={ref}
        aria-label={judul}
        onClose={() => setTerbuka(false)}
        onClick={(e) => {
          if (e.target === ref.current) tutup();
        }}
        className={cx(
          "fixed m-0 max-w-none bg-surface p-0 text-ink shadow-pop open:flex open:flex-col",
          posisi === "tengah" ? "dialog-tengah" : "dialog-kanan",
          posisi === "tengah" && cx("inset-x-0 top-auto bottom-0 max-h-[92dvh] w-full rounded-t-xl", "sm:inset-0 sm:m-auto sm:h-fit sm:max-h-[calc(100dvh-4rem)] sm:rounded-xl", lebar),
          posisi === "kanan" && "inset-y-0 right-0 left-auto h-dvh max-h-dvh w-full sm:w-[440px]",
        )}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 px-6 pt-6">
          <div>
            <h2 className="text-lg/7 font-semibold">{judul}</h2>
            {deskripsi && <p className="mt-1 text-sm text-ink-3">{deskripsi}</p>}
          </div>
          <button type="button" onClick={tutup} aria-label="Tutup" className="-mt-1 -mr-2 inline-flex size-9 items-center justify-center rounded-md text-ink-3 hover:bg-ink/5 hover:text-ink">
            <X className="size-5" />
          </button>
        </div>
        <KonteksModal.Provider value={{ tutup }}>{terbuka && <div className="flex min-h-0 flex-1 flex-col">{children}</div>}</KonteksModal.Provider>
      </dialog>
    </>
  );
}

export function IsiModal({ children, kaki }: { children: ReactNode; kaki: ReactNode }) {
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-6">{children}</div>
      <div className="flex shrink-0 flex-col-reverse gap-2 px-6 pb-6 sm:flex-row sm:justify-end [&>*]:w-full sm:[&>*]:w-auto">{kaki}</div>
    </>
  );
}

export function TombolBatal() {
  const m = useModal();
  return (
    <button type="button" onClick={() => m?.tutup()} className={tombol("ghost")}>
      Batal
    </button>
  );
}

/** Tampilkan toast dari komponen client mana pun. */
export function toast(teks: string, ok = true) {
  window.dispatchEvent(new CustomEvent("spk-toast", { detail: { teks, ok } }));
}

/** Tutup modal, tampilkan toast & refresh data ketika aksi sukses. */
export function useTutupSaatSukses(state: { ok?: boolean; pesan?: string }, refresh = true) {
  const m = useModal();
  const router = useRouter();
  useEffect(() => {
    if (state.ok) {
      m?.tutup();
      if (state.pesan) toast(state.pesan);
      if (refresh) router.refresh();
    }
  }, [state, m, router, refresh]);
}

/**
 * useActionState + toast hasilnya.
 * Toast dipicu begitu hasil action diterima (bukan lewat useEffect), karena
 * revalidatePath bisa membuat komponen pemicunya hilang dari halaman lebih dulu.
 */
export function useAksi(fn: (prev: HasilAksi, fd: FormData) => Promise<HasilAksi>) {
  return useActionState(async (prev: HasilAksi, fd: FormData) => {
    const hasil = await fn(prev, fd);
    if (hasil.pesan) toast(hasil.pesan, Boolean(hasil.ok));
    return hasil;
  }, AWAL);
}

export function PesanAksi({ state }: { state: { ok?: boolean; pesan?: string } }) {
  if (!state.pesan) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={cx("rounded-md px-4 py-3 text-sm", state.ok ? "bg-ok-bg text-ok" : "bg-bad-bg text-bad")}>
      {state.pesan}
    </p>
  );
}

// ── Toast & pesan flash dari ?pesan= ───────────────────
const PESAN: Record<string, { teks: string; ok: boolean }> = {
  "akses-ditolak": { teks: "Anda tidak punya akses ke halaman itu.", ok: false },
  "pendaftar-disimpan": { teks: "Data pendaftar tersimpan.", ok: true },
  "pendaftar-dihapus": { teks: "Pendaftar dihapus.", ok: true },
  dihitung: { teks: "Perhitungan SAW selesai.", ok: true },
  "sandi-diganti": { teks: "Kata sandi berhasil diganti.", ok: true },
};

export function PesanFlash() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const kode = params.get("pesan");
  const [p, setP] = useState<{ teks: string; ok: boolean } | null>(null);

  useEffect(() => {
    if (!p) return;
    const t = setTimeout(() => setP(null), 5000);
    return () => clearTimeout(t);
  }, [p]);

  useEffect(() => {
    const h = (e: Event) => setP((e as CustomEvent<{ teks: string; ok: boolean }>).detail);
    window.addEventListener("spk-toast", h);
    return () => window.removeEventListener("spk-toast", h);
  }, []);

  useEffect(() => {
    if (!kode) return;
    if (PESAN[kode]) setP(PESAN[kode]);
    const q = new URLSearchParams(params.toString());
    q.delete("pesan");
    router.replace(`${pathname}${q.size ? `?${q}` : ""}`, { scroll: false });
  }, [kode, params, pathname, router]);

  if (!p) return null;
  return (
    <div key={p.teks} className="muncul-toast fixed inset-x-4 bottom-4 z-50 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:max-w-sm" role={p.ok ? "status" : "alert"}>
      <div className="flex items-start gap-3 rounded-lg bg-ink px-4 py-3 text-sm text-white shadow-pop">
        {!p.ok && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-[#ff6b5e]" aria-hidden />}
        <p className="flex-1">{p.teks}</p>
        <button type="button" onClick={() => setP(null)} aria-label="Tutup" className="text-white/60 hover:text-white">
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}

// ── Navigasi ───────────────────────────────────────────
export interface ItemNav {
  href: string;
  label: string;
  ikon: ReactNode;
  jumlah?: number;
}
export interface GrupNav {
  judul?: string;
  item: ItemNav[];
}

export function DaftarNav({ grup, onPilih }: { grup: GrupNav[]; onPilih?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Navigasi utama" className="flex flex-col gap-5">
      {grup.map((g, i) => (
        <div key={g.judul ?? i} className="flex flex-col gap-px">
          {g.judul && <p className="mb-1 px-2 text-xs font-medium text-ink-4">{g.judul}</p>}
          {g.item.map((it) => {
            const aktif = pathname === it.href || pathname.startsWith(`${it.href}/`);
            return (
              <Link
                key={it.href}
                href={it.href}
                onClick={onPilih}
                aria-current={aktif ? "page" : undefined}
                className={cx(
                  "flex h-10 items-center gap-2.5 rounded-md px-2 text-sm transition-colors lg:h-8 lg:text-[13px] [&_svg]:size-4 [&_svg]:shrink-0",
                  aktif ? "bg-ink/[0.06] font-medium text-ink [&_svg]:text-ink" : "text-ink-2 hover:bg-ink/[0.04] hover:text-ink [&_svg]:text-ink-4",
                )}
              >
                {it.ikon}
                <span className="flex-1 truncate">{it.label}</span>
                {it.jumlah !== undefined && <span className="text-xs text-ink-4 tnum">{it.jumlah}</span>}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

/** Breadcrumb dari path: "Grup / Halaman / Sub". */
export function Remah({ grup }: { grup: GrupNav[] }) {
  const pathname = usePathname();
  const semua = grup.flatMap((g) => g.item.map((it) => ({ ...it, grup: g.judul })));
  const induk = semua.find((it) => pathname === it.href || pathname.startsWith(`${it.href}/`));
  const sisa = induk ? pathname.slice(induk.href.length).split("/").filter(Boolean) : [];
  const sub = sisa.includes("baru") ? "Tambah" : sisa.includes("ubah") ? "Ubah" : sisa.length > 0 ? "Detail" : null;
  const bagian: { label: string; href?: string }[] = [];
  if (induk?.grup) bagian.push({ label: induk.grup });
  if (induk) bagian.push({ label: induk.label, href: sub ? induk.href : undefined });
  if (sub) bagian.push({ label: sub });
  return (
    <nav aria-label="Lokasi" className="flex min-w-0 items-center gap-1.5 text-sm">
      {bagian.map((b, i) => (
        <span key={i} className="flex min-w-0 items-center gap-1.5">
          {i > 0 && <span className="text-ink-4/60" aria-hidden>/</span>}
          {b.href ? (
            <Link href={b.href} className="truncate text-ink-3 hover:text-ink">{b.label}</Link>
          ) : (
            <span className={cx("truncate", i === bagian.length - 1 ? "font-medium text-ink" : "text-ink-3")} aria-current={i === bagian.length - 1 ? "page" : undefined}>
              {b.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function NavMobile({ grup, merek, kaki }: { grup: GrupNav[]; merek: ReactNode; kaki: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  useEffect(() => {
    ref.current?.close();
  }, [pathname]);

  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} aria-label="Buka menu" className="-ml-2 inline-flex size-10 items-center justify-center rounded-md text-ink hover:bg-ink/5">
        <Menu className="size-5" />
      </button>
      <dialog
        ref={ref}
        aria-label="Menu"
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close();
        }}
        className="dialog-kiri fixed inset-y-2 right-auto left-2 m-0 h-[calc(100dvh-1rem)] max-h-none w-[300px] max-w-[calc(100vw-1rem)] rounded-xl bg-surface p-0 shadow-pop open:flex open:flex-col"
      >
        <div className="flex items-center justify-between px-4 pt-3">
          {merek}
          <button type="button" onClick={() => ref.current?.close()} aria-label="Tutup menu" className="inline-flex size-10 items-center justify-center rounded-md text-ink-3 hover:bg-ink/5">
            <X className="size-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-5">
          <DaftarNav grup={grup} onPilih={() => ref.current?.close()} />
        </div>
        <div className="border-t border-line px-4 py-4">{kaki}</div>
      </dialog>
    </>
  );
}

export function MenuPengguna({ nama, email, peran, aksiKeluar, ringkas }: { nama: string; email: string; peran: string; aksiKeluar: () => Promise<void>; ringkas?: boolean }) {
  const [buka, setBuka] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!buka) return;
    const klik = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setBuka(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setBuka(false);
    document.addEventListener("mousedown", klik);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", klik);
      document.removeEventListener("keydown", esc);
    };
  }, [buka]);

  const inisial = nama
    .replace(/^(H\.|Hj\.)\s*/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase();

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setBuka((b) => !b)}
        aria-expanded={buka}
        aria-haspopup="menu"
        className={cx("flex items-center gap-3 rounded-md text-left hover:bg-ink/5", ringkas ? "p-1.5" : "w-full p-2")}
      >
        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-brand text-[11px] font-semibold text-white" aria-hidden>
          {inisial}
        </span>
        {!ringkas && (
          <>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm/5 font-semibold">{nama}</span>
              <span className="truncate text-xs/5 text-ink-3">
                {peran} · {email}
              </span>
            </span>
            <ChevronsUpDown className="size-4 text-ink-3" />
          </>
        )}
        {ringkas && <span className="sr-only">Menu akun {nama}</span>}
      </button>
      {buka && (
        <div role="menu" className={cx("muncul-menu absolute z-40 w-60 rounded-lg bg-surface p-1 shadow-pop", ringkas ? "top-full right-0 mt-2 origin-top-right" : "bottom-full left-0 mb-2 w-full origin-bottom")}>
          {ringkas && (
            <div className="px-3 py-2">
              <p className="truncate text-sm font-semibold">{nama}</p>
              <p className="truncate text-xs text-ink-3">{peran} · {email}</p>
            </div>
          )}
          <Link role="menuitem" href="/akun" onClick={() => setBuka(false)} className="flex items-center gap-2.5 rounded-sm px-3 py-2 text-sm hover:bg-ink/5">
            <KeyRound className="size-4 text-ink-4" /> Ubah kata sandi
          </Link>
          <div className="my-1 h-px bg-line" />
          <form action={aksiKeluar}>
            <button role="menuitem" type="submit" className="flex w-full items-center gap-2.5 rounded-sm px-3 py-2 text-sm hover:bg-ink/5">
              <LogOut className="size-4 text-ink-4" /> Keluar
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

/** Ctrl/⌘ + K memfokuskan pencarian global. */
export function PintasanCari({ inputId }: { inputId: string }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        (document.getElementById(inputId) as HTMLInputElement | null)?.focus();
      }
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [inputId]);
  return null;
}

/** Menu aksi titik-tiga. */
export function MenuTitik({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const klik = (e: MouseEvent) => {
      if (ref.current?.open && !ref.current.contains(e.target as Node)) ref.current.open = false;
    };
    document.addEventListener("mousedown", klik);
    return () => document.removeEventListener("mousedown", klik);
  }, []);
  return (
    <details ref={ref} className="relative inline-block text-left">
      <summary
        aria-label={label}
        title={label}
        className="inline-flex size-9 cursor-pointer list-none items-center justify-center rounded-md text-ink-3 hover:bg-ink/5 hover:text-ink [&::-webkit-details-marker]:hidden"
      >
        <svg viewBox="0 0 20 20" className="size-4" fill="currentColor" aria-hidden>
          <circle cx="4" cy="10" r="1.5" />
          <circle cx="10" cy="10" r="1.5" />
          <circle cx="16" cy="10" r="1.5" />
        </svg>
      </summary>
      <div
        className="muncul-menu absolute right-0 z-30 mt-1 flex w-56 origin-top-right flex-col rounded-lg bg-surface p-1 shadow-pop"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) ref.current!.open = false;
        }}
      >
        {children}
      </div>
    </details>
  );
}
