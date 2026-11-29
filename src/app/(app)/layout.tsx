import { Suspense } from "react";
import { Award, Calculator, CalendarRange, ClipboardCheck, FileText, History, Home, Layers, Search, SlidersHorizontal, UserCog, Users } from "lucide-react";
import { wajibMasuk } from "@/lib/auth";
import { boleh } from "@/lib/rbac";
import { ROLE_LABEL } from "@/lib/format";
import { periodeAktif, ringkasanPenilaian } from "@/lib/seleksi";
import { DaftarNav, MenuPengguna, NavMobile, PesanFlash, PintasanCari, Remah, type GrupNav } from "@/components/klien";
import { LogoMark } from "@/components/logo";
import { Progres } from "@/components/ui";
import { keluar } from "../login/actions";

function Merek() {
  return (
    <div className="flex items-center gap-2">
      <LogoMark className="h-6 w-auto" />
      <span className="text-sm font-semibold tracking-tight">SIMUSTA</span>
      <span className="rounded-full border border-line-strong px-1.5 text-[11px] font-medium text-ink-3">BAZNAS</span>
    </div>
  );
}

export default async function LayoutAplikasi({ children }: { children: React.ReactNode }) {
  const user = await wajibMasuk();
  const periode = await periodeAktif();
  const ringkas = periode ? await ringkasanPenilaian(periode.id) : null;

  const grup: GrupNav[] = [
    {
      item: [
        { href: "/dashboard", label: "Beranda", ikon: <Home /> },
        { href: "/pendaftar", label: "Pendaftar", ikon: <Users />, jumlah: ringkas?.total },
        { href: "/penilaian", label: "Penilaian", ikon: <ClipboardCheck /> },
        { href: "/perhitungan", label: "Perhitungan SAW", ikon: <Calculator /> },
        { href: "/hasil", label: "Hasil seleksi", ikon: <Award /> },
        { href: "/laporan", label: "Laporan", ikon: <FileText /> },
      ],
    },
    {
      judul: "Pengaturan",
      item: [
        { href: "/periode", label: "Periode", ikon: <CalendarRange /> },
        { href: "/kriteria", label: "Kriteria & bobot", ikon: <SlidersHorizontal /> },
        { href: "/sub-kriteria", label: "Skala nilai", ikon: <Layers /> },
        ...(boleh(user.role, "pengguna:kelola") ? [{ href: "/pengguna", label: "Pengguna", ikon: <UserCog /> }] : []),
        ...(boleh(user.role, "log:lihat") ? [{ href: "/log", label: "Log aktivitas", ikon: <History /> }] : []),
      ],
    },
  ];

  const infoPeriode = (
    <div className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-ink-4">Periode aktif</p>
        {periode && <span className="size-1.5 rounded-full bg-ok" aria-label="aktif" />}
      </div>
      {periode && ringkas ? (
        <>
          <p className="truncate text-[13px] font-medium">{periode.nama}</p>
          <Progres nilai={ringkas.lengkap} maks={ringkas.total} label="Kemajuan penilaian" />
          <p className="text-xs text-ink-4 tnum">
            {ringkas.lengkap}/{ringkas.total} dinilai lengkap
          </p>
        </>
      ) : (
        <p className="text-[13px] text-ink-3">Belum ada</p>
      )}
    </div>
  );

  const cari = (
    <form action="/pendaftar" role="search" className="relative w-full">
      <label htmlFor="cari-global" className="sr-only">Cari pendaftar</label>
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-4" aria-hidden />
      <input
        id="cari-global"
        name="q"
        type="search"
        placeholder="Cari pendaftar…"
        className="h-8 w-full rounded-md border border-line-strong bg-surface pr-14 pl-8 text-[13px] shadow-xs placeholder:text-ink-4 focus:border-ink-3 focus:ring-3 focus:ring-ink/8 focus:outline-none"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-1.5 hidden -translate-y-1/2 rounded border border-line bg-subtle px-1.5 font-sans text-[11px] text-ink-4 lg:block">Ctrl K</kbd>
      <PintasanCari inputId="cari-global" />
    </form>
  );

  return (
    <div className="min-h-dvh lg:pl-60">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-line bg-subtle lg:flex">
        <div className="flex h-14 shrink-0 items-center px-4">
          <Merek />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
          <DaftarNav grup={grup} />
        </div>
        <div className="flex flex-col gap-2 p-2">
          {infoPeriode}
          <MenuPengguna nama={user.nama} email={user.email} peran={ROLE_LABEL[user.role]} aksiKeluar={keluar} />
        </div>
      </aside>

      {/* Bilah atas */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-line bg-surface/90 px-4 backdrop-blur lg:px-8">
        <div className="flex min-w-0 items-center gap-2 lg:hidden">
          <NavMobile
            grup={grup}
            merek={<Merek />}
            kaki={
              <div className="flex flex-col gap-3">
                {cari}
                {infoPeriode}
              </div>
            }
          />
          <Merek />
        </div>
        <div className="hidden min-w-0 lg:block">
          <Remah grup={grup} />
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden w-64 lg:block">{cari}</div>
          <div className="lg:hidden">
            <MenuPengguna nama={user.nama} email={user.email} peran={ROLE_LABEL[user.role]} aksiKeluar={keluar} ringkas />
          </div>
        </div>
      </header>

      <main className="px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:pt-8 lg:pb-12">
        <div className="mx-auto flex max-w-6xl flex-col gap-6">{children}</div>
      </main>
      <Suspense>
        <PesanFlash />
      </Suspense>
    </div>
  );
}
