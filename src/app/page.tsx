import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Poppins } from "next/font/google";
import { ArrowUpRight, ChevronDown, ChevronRight, HandCoins, HandHeart, HeartHandshake, Route } from "lucide-react";
import { penggunaSaatIni } from "@/lib/auth";
import { db } from "@/lib/db";
import { periodeAktif } from "@/lib/seleksi";
import { LogoMark } from "@/components/logo";
import { cx } from "@/components/ui";
import { GerakLanding } from "@/components/landing-gerak";

const poppins = Poppins({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-poppins", display: "swap" });

export const metadata: Metadata = {
  title: { absolute: "SIMUSTA BAZNAS — Sistem Informasi Seleksi Mustahik" },
  description: "SIMUSTA membantu amil BAZNAS menyeleksi penerima bantuan (mustahik) secara objektif, terukur, dan akuntabel.",
  // Halaman dalam aplikasi tetap noindex (diatur di root layout); hanya landing yang boleh diindeks.
  robots: { index: true, follow: true },
};

const LEBAR = "mx-auto w-full max-w-[1140px] px-5 sm:px-8";

/** Label kecil di atas judul. */
function Label({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx("text-[13px] font-semibold tracking-wide", className)}>{children}</p>;
}

/** Foto dengan perlakuan warna seragam (sedikit redup + lapisan hijau tipis). */
function Foto({ src, alt, sizes, className, posisi, priority }: { src: string; alt: string; sizes: string; className?: string; posisi?: string; priority?: boolean }) {
  return (
    <div className={cx("relative overflow-hidden bg-hutan", className)}>
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={cx("object-cover saturate-[.82] contrast-[1.04]", posisi)} />
      <div className="absolute inset-0 bg-brand/15 mix-blend-multiply" aria-hidden />
    </div>
  );
}

/** Ornamen bintang 8 sudut besar bergaris (motif logo) untuk latar section. */
function Ornamen({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={cx("pointer-events-none absolute", className)} fill="none" stroke="currentColor" aria-hidden>
      <path d="M50 4L63.47 17.47L82.53 17.47L82.53 36.53L96 50L82.53 63.47L82.53 82.53L63.47 82.53L50 96L36.53 82.53L17.47 82.53L17.47 63.47L4 50L17.47 36.53L17.47 17.47L36.53 17.47Z" strokeWidth="0.35" />
      <path d="M50 18L59.37 27.37L72.63 27.37L72.63 40.63L82 50L72.63 59.37L72.63 72.63L59.37 72.63L50 82L40.63 72.63L27.37 72.63L27.37 59.37L18 50L27.37 40.63L27.37 27.37L40.63 27.37Z" strokeWidth="0.35" />
      <circle cx="50" cy="50" r="14" strokeWidth="0.35" />
    </svg>
  );
}

const WARNA_KOTAK = {
  putih: "bg-white text-hutan-2",
  emas: "bg-emas text-hutan-2",
  hijau: "bg-brand text-white",
  gelap: "bg-hutan-2 text-white",
};

/** Kotak mosaik berlabel. */
function Kotak({ warna, label, children, className, jeda = 0 }: { warna: keyof typeof WARNA_KOTAK; label: string; children: ReactNode; className?: string; jeda?: number }) {
  return (
    <div data-muncul style={{ "--jeda": `${jeda}ms` } as CSSProperties} className={cx("flex flex-col gap-5 p-8", WARNA_KOTAK[warna], className)}>
      <Label className={warna === "putih" ? "text-brand" : undefined}>{label}</Label>
      <div className="mt-auto flex flex-col gap-2">{children}</div>
    </div>
  );
}

const ASNAF_LAYANAN = [
  { ikon: <HandHeart />, judul: "Fakir & miskin", ket: "Keluarga yang penghasilannya belum cukup untuk kebutuhan sehari-hari, seperti makan, sekolah anak, dan tempat tinggal." },
  { ikon: <HeartHandshake />, judul: "Mualaf", ket: "Orang yang baru masuk Islam dan membutuhkan dukungan untuk memulai kehidupan barunya." },
  { ikon: <HandCoins />, judul: "Gharimin", ket: "Orang yang berutang untuk kebutuhan hidup yang wajar dan tidak sanggup melunasinya." },
  { ikon: <Route />, judul: "Ibnu sabil", ket: "Orang yang sedang dalam perjalanan dan kehabisan bekal sehingga tidak bisa melanjutkan atau pulang." },
];

/** Galeri program BAZNAS di mosaik "Tentang" (foto dari halaman program resmi baznas.go.id). */
const GALERI: { src: string; alt: string; label: string }[] = [
  { src: "/landing/rumah-sehat.jpg", alt: "Layanan Rumah Sehat BAZNAS", label: "Rumah Sehat BAZNAS" },
  { src: "/landing/lumbung-pangan.jpg", alt: "Petani binaan program Lumbung Pangan BAZNAS", label: "Lumbung Pangan" },
  { src: "/landing/pemberdayaan-umkm.jpg", alt: "Ibu-ibu pelaku UMKM binaan BAZNAS", label: "Pemberdayaan UMKM" },
  { src: "/landing/sekolah-cendekia.jpg", alt: "Siswa Sekolah Cendekia BAZNAS", label: "Sekolah Cendekia" },
  { src: "/landing/balai-ternak.jpg", alt: "Peternak binaan program Balai Ternak BAZNAS", label: "Balai Ternak" },
];

export default async function LandingPage() {
  // Halaman publik: kalau database belum siap, tetap tampil dengan angka default.
  let user: Awaited<ReturnType<typeof penggunaSaatIni>> = null;
  let periode: Awaited<ReturnType<typeof periodeAktif>> = null;
  let kriteria: { nama: string; bobot: number }[] = [];
  let pendaftar = 0;
  try {
    [user, periode, kriteria] = await Promise.all([
      penggunaSaatIni(),
      periodeAktif(),
      db.kriteria.findMany({ orderBy: [{ urutan: "asc" }, { kode: "asc" }], select: { nama: true, bobot: true } }),
    ]);
    if (periode) pendaftar = await db.pendaftar.count({ where: { periodeId: periode.id } });
  } catch {
    // abaikan — tampilkan versi statis
  }

  const masuk = user ? { href: "/dashboard", label: "Buka dasbor" } : { href: "/login", label: "Masuk" };
  const jumlahKriteria = kriteria.length || 5;

  const alur = [
    {
      judul: "Pendataan",
      isi: "Amil (petugas zakat) mencatat data diri dan kondisi keluarga calon penerima, lalu memeriksa kelengkapan dokumennya.",
      poin: ["Data dicocokkan dengan KTP dan Kartu Keluarga", "Dokumen pendukung diperiksa satu per satu", "Satu NIK hanya terdaftar sekali per periode"],
    },
    {
      judul: "Penilaian",
      isi: "Kondisi setiap calon penerima diberi nilai dengan kriteria yang sama. Angka persen menunjukkan seberapa besar pengaruh kriteria itu terhadap hasil akhir.",
      poin: kriteria.length > 0 ? kriteria.map((k) => `${k.nama} · ${k.bobot}%`) : ["Penghasilan", "Tanggungan", "Tempat tinggal"],
    },
    {
      judul: "Penetapan",
      isi: "Nilai semua kriteria dijumlahkan menjadi satu skor. Calon penerima diurutkan dari skor tertinggi, lalu yang masuk kuota disahkan pimpinan.",
      poin: ["Skor dihitung otomatis oleh sistem", "Diurutkan dari skor tertinggi", "Disahkan pimpinan sebelum diumumkan"],
    },
  ];

  const angka = [
    { nilai: pendaftar, label: "Calon penerima yang sudah didata" },
    { nilai: periode?.kuota ?? 0, label: "Penerima yang akan dibantu (kuota)" },
    { nilai: jumlahKriteria, label: "Kriteria yang dinilai" },
    { nilai: 8, label: "Golongan penerima zakat (asnaf)" },
  ];

  const langkah = [
    { judul: "Datang ke kantor BAZNAS atau UPZ terdekat", ket: "UPZ (Unit Pengumpul Zakat) biasanya ada di masjid, kantor, atau lembaga di sekitar Anda." },
    { judul: "Serahkan dokumen persyaratan", ket: "Bawa KTP, Kartu Keluarga, dan Surat Keterangan Tidak Mampu (SKTM)." },
    { judul: "Data Anda dicatat dan dinilai", ket: "Amil mencatat data Anda dan menilai kondisi keluarga sesuai kriteria." },
    { judul: "Hasil seleksi diumumkan", ket: "Setelah disahkan pimpinan, BAZNAS mengumumkan siapa yang menerima bantuan." },
  ];

  const tanya = [
    { t: "Apa itu mustahik?", j: "Mustahik adalah orang yang berhak menerima zakat. Dalam Islam, penerima zakat dibagi menjadi delapan golongan yang disebut asnaf, misalnya fakir, miskin, dan orang yang terlilit utang." },
    { t: "Apakah saya bisa mendaftar sendiri lewat situs ini?", j: "Tidak. SIMUSTA digunakan oleh petugas BAZNAS. Pengajuan bantuan dilakukan langsung melalui amil di kantor BAZNAS atau UPZ terdekat, dan amil yang akan memasukkan data Anda." },
    { t: "Bagaimana penerima bantuan ditentukan?", j: `Setiap calon penerima dinilai dengan ${jumlahKriteria} kriteria yang sama, misalnya penghasilan dan jumlah tanggungan. Nilainya dijumlahkan menjadi skor, diurutkan dari yang paling membutuhkan, lalu disahkan oleh pimpinan BAZNAS.` },
    { t: "Mengapa jumlah penerima dibatasi?", j: "Dana zakat yang tersedia pada setiap periode terbatas. Karena itu jumlah penerima (kuota) ditetapkan sejak awal periode agar bantuan disalurkan kepada mereka yang paling membutuhkan." },
    { t: "Apakah data saya aman?", j: "Data hanya dapat dibuka oleh petugas yang berwenang sesuai tugasnya. Setiap perubahan data juga tercatat, sehingga dapat diperiksa kembali bila diperlukan." },
  ];

  const nav = [
    { href: "#asnaf", label: "Penerima manfaat" },
    { href: "#alur", label: "Alur seleksi" },
    { href: "#tentang", label: "Tentang" },
    { href: "#pengajuan", label: "Pengajuan" },
    { href: "#tanya", label: "Tanya jawab" },
  ];

  return (
    <div className={cx(poppins.variable, "bg-white text-ink")}>
      {/* ── Header ───────────────────────────────────────── */}
      <header data-header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
        <div className={cx(LEBAR, "flex h-[72px] items-center justify-between gap-6")}>
          <div className="flex items-center gap-5">
            <Link href="/" className="flex items-center gap-3" aria-label="SIMUSTA — beranda">
              <LogoMark className="h-9 w-auto" />
              <span className="flex flex-col leading-none">
                <span className="font-display text-lg font-semibold tracking-tight text-ink">SIMUSTA</span>
                <span className="mt-1 hidden text-[11px] text-ink-3 sm:block">Sistem Informasi Seleksi Mustahik</span>
              </span>
            </Link>
            <span className="hidden h-9 w-px bg-line-strong md:block" aria-hidden />
            <Image src="/landing/logo-baznas.png" alt="BAZNAS" width={278} height={210} className="hidden h-11 w-auto md:block" priority />
          </div>
          <nav aria-label="Navigasi halaman" className="flex items-center gap-8">
            <ul className="hidden items-center gap-7 text-sm text-ink-2 lg:flex">
              {nav.map((n) => (
                <li key={n.href}>
                  <a href={n.href} className="transition-colors hover:text-brand">{n.label}</a>
                </li>
              ))}
            </ul>
            <Link href={masuk.href} className="inline-flex h-10 items-center bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover">
              {masuk.label}
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* ── Hero ───────────────────────────────────────── */}
        <section className="relative isolate">
          <Foto src="/landing/penyaluran-bantuan.jpg" alt="Amil BAZNAS menyerahkan bantuan langsung ke rumah warga" sizes="100vw" priority posisi="object-[center_40%]" className="hero-foto absolute! inset-0 -z-10" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#00261a]/95 via-[#00261a]/70 to-[#00261a]/20" aria-hidden />
          <div className="pola-bintang absolute inset-0 -z-10 opacity-[0.07] [mask-image:linear-gradient(to_right,black,transparent_60%)]" aria-hidden />
          <div className={cx(LEBAR, "hero-masuk flex flex-col gap-7 pt-24 pb-44 lg:pt-32 lg:pb-60")}>
            <Label className="text-emas">Badan Amil Zakat Nasional</Label>
            <h1 className="max-w-2xl font-display text-[42px]/[1.08] font-semibold tracking-tight text-white sm:text-6xl/[1.06] lg:text-[68px]/[1.04]">
              Penyaluran zakat yang tepat sasaran.
            </h1>
            <p className="max-w-xl text-lg/8 text-white/85">SIMUSTA adalah sistem yang digunakan BAZNAS untuk menentukan siapa yang paling berhak menerima bantuan zakat — dinilai secara adil, dengan aturan yang sama untuk semua orang.</p>
            <div className="mt-2 flex flex-wrap gap-3">
              <Link href={masuk.href} className="group inline-flex h-12 items-center gap-2 bg-emas px-6 text-sm font-semibold text-hutan-2 transition-colors hover:bg-emas-tua">
                {user ? "Buka dasbor" : "Masuk ke SIMUSTA"} <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
              <a href="#alur" className="inline-flex h-12 items-center border border-white/40 px-6 text-sm font-semibold text-white transition-colors hover:border-white/70 hover:bg-white/5">
                Pelajari alur seleksi
              </a>
            </div>
          </div>
        </section>

        {/* ── Mosaik di bawah hero ───────────────────────── */}
        <section aria-label="Sekilas SIMUSTA" className={cx(LEBAR, "relative z-10 -mt-28 lg:-mt-44")}>
          <div className="grid grid-cols-1 gap-px bg-line shadow-[0_24px_60px_-30px_rgba(0,38,26,0.45)] sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-[minmax(225px,auto)_minmax(225px,auto)]">
            <div data-muncul className="relative isolate flex aspect-[4/3] flex-col overflow-hidden p-8 sm:col-span-2 sm:aspect-[16/9] lg:row-span-2 lg:aspect-auto lg:p-10">
              <Foto src="/landing/paket-logistik.jpg" alt="Amil BAZNAS mengantarkan paket logistik keluarga" sizes="(min-width: 1024px) 570px, 100vw" posisi="object-[38%_center]" className="absolute! inset-0 -z-10" />
              <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#00261a]/90 via-[#00261a]/35 to-transparent" aria-hidden />
              <div className="mt-auto flex flex-col gap-4 text-white">
                <Label className="text-emas">Komitmen kami</Label>
                <p className="font-display text-3xl/[1.2] font-semibold tracking-tight lg:text-[34px]/[1.2]">Amanah, transparan, dan tepat sasaran.</p>
              </div>
            </div>
            <Kotak warna="putih" label="Penilaian" jeda={80}>
              <p className="font-display text-3xl font-semibold tracking-tight text-brand">Objektif</p>
              <p className="text-sm/6 text-ink-3">Semua calon penerima dinilai dengan aturan yang sama, tanpa pilih kasih.</p>
            </Kotak>
            <Kotak warna="emas" label="Periode aktif" jeda={160}>
              <p className="font-display text-2xl/tight font-semibold">{periode?.nama ?? "Belum dibuka"}</p>
              <p className="text-sm/6">{periode ? `Bantuan untuk ${periode.kuota} penerima pada periode ini.` : "Periode berikutnya akan segera diumumkan."}</p>
            </Kotak>
            <Kotak warna="putih" label="Kriteria" jeda={80}>
              <p className="font-display text-3xl font-semibold tracking-tight text-brand tabular-nums">{jumlahKriteria} kriteria</p>
              <p className="text-sm/6 text-ink-3">Seperti penghasilan, jumlah tanggungan, dan kondisi rumah.</p>
            </Kotak>
            <Kotak warna="hijau" label="Penetapan" jeda={240}>
              <p className="font-display text-2xl/tight font-semibold">Disahkan pimpinan</p>
              <p className="text-sm/6 text-white/75">Diperiksa dan disetujui pimpinan sebelum diumumkan.</p>
            </Kotak>
          </div>
        </section>

        {/* ── Asnaf ─────────────────────────────────────── */}
        <section id="asnaf" className={cx(LEBAR, "scroll-mt-24 py-24 lg:py-32")}>
          <div data-muncul className="flex flex-col gap-4">
            <Label className="text-brand">Penerima manfaat</Label>
            <h2 className="font-display text-4xl font-semibold tracking-tight text-ink lg:text-5xl">Siapa yang berhak menerima zakat?</h2>
            <p className="max-w-2xl text-[17px]/8 text-ink-2">Dalam Islam, zakat diberikan kepada delapan golongan yang disebut <span className="font-medium text-ink">asnaf</span>. Berikut beberapa di antaranya.</p>
          </div>
          <ul className="mt-14 grid grid-cols-1 border-t border-line sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
            {ASNAF_LAYANAN.map((a, i) => (
              <li key={a.judul} data-muncul style={{ "--jeda": `${i * 90}ms` } as CSSProperties} className="group flex flex-col border-b border-line py-8 sm:px-6 sm:odd:border-r lg:border-r lg:border-b-0 lg:first:pl-0 lg:last:border-r-0 lg:last:pr-0 lg:odd:border-r">
                <span className="inline-flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand transition-colors duration-300 group-hover:bg-brand group-hover:text-white [&_svg]:size-6 [&_svg]:stroke-[1.7]" aria-hidden>
                  {a.ikon}
                </span>
                <h3 className="mt-6 font-display text-lg font-semibold tracking-tight text-ink">{a.judul}</h3>
                <p className="mt-2 text-[15px]/7 text-ink-3">{a.ket}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Alur seleksi ──────────────────────────────── */}
        <section id="alur" aria-label="Alur seleksi" className="relative isolate scroll-mt-24 overflow-hidden bg-subtle py-24 lg:py-32">
          <Ornamen className="-top-40 -right-40 -z-10 size-[560px] text-brand/[0.09] lg:-right-24" />
          <div className={LEBAR}>
            <div data-muncul className="flex flex-col gap-4">
              <Label className="text-brand">Alur seleksi</Label>
              <h2 className="font-display text-4xl font-semibold tracking-tight text-ink lg:text-5xl">Bagaimana penerima bantuan dipilih?</h2>
              <p className="max-w-2xl text-[17px]/8 text-ink-2">Seleksi dilakukan dalam tiga tahap. Setiap tahap tercatat di sistem, sehingga hasilnya dapat diperiksa kembali dan dipertanggungjawabkan.</p>
            </div>
            <div className="mt-14 lg:mt-16">
              {alur.map((a, i) => (
                <div key={a.judul} data-muncul style={{ "--jeda": `${i * 80}ms` } as CSSProperties} className="grid grid-cols-1 gap-6 border-t border-line-strong py-10 last:border-b lg:grid-cols-[1.15fr_1fr_0.9fr] lg:gap-12">
                  <div className="flex items-baseline gap-5">
                    <span className="font-display text-sm font-semibold text-emas-tua tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                    <h3 className="font-display text-3xl font-semibold tracking-tight text-ink lg:text-[40px]">{a.judul}</h3>
                  </div>
                  <p className="text-[16px]/7 text-ink-2 lg:pt-2">{a.isi}</p>
                  <ul className="flex flex-col gap-2.5 text-[15px] text-ink-2 lg:pt-2.5">
                    {a.poin.map((p) => (
                      <li key={p} className="flex items-baseline gap-3">
                        <span className="size-1.5 shrink-0 translate-y-[-2px] rounded-full bg-brand" aria-hidden />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Pita foto + mosaik tentang ────────────────── */}
        {/* Bidang hijau polos (bukan foto) supaya tidak ada foto terpotong di belakang galeri. */}
        <div className="relative isolate h-[200px] overflow-hidden bg-hutan lg:h-[320px]" aria-hidden>
          <div className="pola-bintang absolute inset-0 opacity-[0.08]" />
          <div className="cahaya-emas absolute -top-32 left-1/2 size-[520px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(242,176,30,0.22),transparent_65%)]" />
        </div>
        <section id="tentang" className={cx(LEBAR, "relative z-10 -mt-28 scroll-mt-24 lg:-mt-48")}>
          {/*
            Semua foto program BAZNAS berasio 2:1, jadi SEMUA kotak di sini juga 2:1 → foto tampil utuh, tanpa terpotong.
            Desktop: kotak besar = 2 kolom × 2 baris foto kecil (tetap 2:1); kolom kanan 2 foto; baris bawah 3 foto.
          */}
          <div className="grid grid-cols-1 gap-px bg-line shadow-[0_24px_60px_-30px_rgba(0,38,26,0.45)] sm:grid-cols-2 lg:grid-cols-3">
            <div data-muncul className="flex flex-col bg-hutan sm:col-span-2 lg:relative lg:isolate lg:row-span-2 lg:bg-transparent">
              <Foto
                src="/landing/bantuan-disabilitas.jpg"
                alt="Amil BAZNAS mendampingi penerima bantuan penyandang disabilitas"
                sizes="(min-width: 1024px) 760px, 100vw"
                className="aspect-[2/1] lg:absolute! lg:inset-0 lg:-z-10 lg:aspect-auto"
              />
              <div className="absolute inset-0 -z-10 hidden bg-gradient-to-r from-[#00261a]/95 via-[#00261a]/65 to-transparent lg:block" aria-hidden />
              <div className="flex flex-col gap-3 p-7 text-white lg:h-full lg:p-10">
                <Label className="text-emas lg:mb-auto">Tentang SIMUSTA</Label>
                <h2 className="max-w-sm font-display text-[26px]/[1.25] font-semibold tracking-tight lg:text-[32px]/[1.2]">Seleksi terintegrasi, dari pendataan hingga pelaporan.</h2>
                <p className="max-w-xs text-[15px]/7 text-white/80">Data, penilaian, hasil, dan laporan tersimpan di satu tempat, sehingga dapat diperiksa kapan saja.</p>
              </div>
            </div>
            {GALERI.map((g, i) => (
              <figure key={g.src} data-muncul style={{ "--jeda": `${(i + 1) * 70}ms` } as CSSProperties} className="group relative isolate aspect-[2/1] overflow-hidden sm:max-lg:last:col-span-2">
                <Foto src={g.src} alt={g.alt} sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" className="absolute! inset-0 -z-10 [&_img]:transition-transform [&_img]:duration-700 [&_img]:ease-out group-hover:[&_img]:scale-[1.06]" />
                <div className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-black/60 to-transparent" aria-hidden />
                <figcaption className="absolute bottom-3 left-4 text-[13px] font-semibold text-white">{g.label}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* ── Angka ─────────────────────────────────────── */}
        <section aria-label="Periode berjalan" className={cx(LEBAR, "pt-24 lg:pt-28")}>
          <Label className="mb-2 text-brand">Periode berjalan</Label>
          <p className="mb-8 text-[15px] text-ink-3">Angka diperbarui otomatis dari data seleksi periode {periode?.nama ?? "ini"}.</p>
          <dl className="grid grid-cols-2 border-t border-line-strong lg:grid-cols-4">
            {angka.map((a) => (
              <div key={a.label} data-muncul className="flex flex-col border-b border-line-strong py-8 pr-6 sm:py-10 lg:border-b-0 lg:not-last:border-r lg:pl-8 lg:first:pl-0">
                <dt className="order-2 mt-3 text-[15px] text-ink-3">{a.label}</dt>
                <dd className="order-1 font-display text-5xl font-semibold tracking-tight text-brand tabular-nums sm:text-6xl lg:text-[72px]/none" data-hitung={a.nilai}>{a.nilai}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ── Pengajuan ─────────────────────────────────── */}
        <section id="pengajuan" className={cx(LEBAR, "grid scroll-mt-24 grid-cols-1 gap-12 py-24 lg:grid-cols-2 lg:gap-20 lg:py-32")}>
          <div data-muncul className="flex flex-col gap-5">
            <Label className="text-brand">Layanan pengajuan</Label>
            <h2 className="max-w-md font-display text-4xl/[1.15] font-semibold tracking-tight text-ink lg:text-5xl/[1.12]">Cara mengajukan bantuan</h2>
            <p className="max-w-md text-[17px]/8 text-ink-2">Pengajuan dilakukan langsung di kantor BAZNAS atau UPZ terdekat. Anda tidak perlu membuat akun di situs ini — pendataan dilakukan oleh amil. Siapkan dokumen berikut:</p>
            <ul className="mt-3 grid max-w-md grid-cols-3 gap-px border border-line bg-line">
              {[
                ["KTP", "Kartu Tanda Penduduk"],
                ["KK", "Kartu Keluarga"],
                ["SKTM", "Surat Keterangan Tidak Mampu dari kelurahan/desa"],
              ].map(([k, v]) => (
                <li key={k} className="flex flex-col gap-1 bg-white p-4">
                  <span className="font-display text-lg font-semibold text-brand">{k}</span>
                  <span className="text-xs/5 text-ink-3">{v}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-8 lg:pt-12">
            <ol className="flex flex-col border-t border-line">
              {langkah.map((l, i) => (
                <li key={l.judul} data-muncul style={{ "--jeda": `${i * 90}ms` } as CSSProperties} className="flex items-start gap-5 border-b border-line py-5">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft font-display text-sm font-semibold text-brand tabular-nums">{i + 1}</span>
                  <div className="flex flex-col gap-1 pt-1">
                    <p className="text-[16px] font-medium text-ink">{l.judul}</p>
                    <p className="text-[15px]/6 text-ink-3">{l.ket}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap gap-3">
              <Link href={masuk.href} className="group inline-flex h-12 items-center gap-2 bg-brand px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-hover">
                {user ? "Buka dasbor" : "Masuk ke SIMUSTA"} <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
              <a href="https://baznas.go.id/" target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 border border-line-strong px-6 text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand">
                Kunjungi baznas.go.id <ArrowUpRight className="size-4" aria-hidden />
              </a>
            </div>
          </div>
        </section>

        {/* ── Tanya jawab ───────────────────────────────── */}
        <section id="tanya" className="relative isolate scroll-mt-24 overflow-hidden bg-subtle py-24 lg:py-32">
          <Ornamen className="-bottom-48 -left-48 -z-10 size-[520px] text-brand/[0.08]" />
          <div className={cx(LEBAR, "grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20")}>
            <div data-muncul className="flex flex-col gap-4">
              <Label className="text-brand">Tanya jawab</Label>
              <h2 className="font-display text-4xl font-semibold tracking-tight text-ink lg:text-5xl">Pertanyaan yang sering diajukan</h2>
              <p className="text-[17px]/8 text-ink-2">Belum menemukan jawabannya? Tanyakan langsung kepada amil di kantor BAZNAS terdekat.</p>
            </div>
            <div data-muncul style={{ "--jeda": "120ms" } as CSSProperties} className="border-t border-line-strong">
              {tanya.map((q) => (
                <details key={q.t} className="group border-b border-line-strong">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-[17px] font-medium text-ink transition-colors hover:text-brand [&::-webkit-details-marker]:hidden">
                    {q.t}
                    <ChevronDown className="size-5 shrink-0 text-ink-3 transition-transform group-open:rotate-180" aria-hidden />
                  </summary>
                  <p className="jawaban max-w-2xl pb-6 text-[16px]/7 text-ink-2">{q.j}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ───────────────────────────────────────── */}
      <footer className="relative isolate overflow-hidden bg-hutan text-white">
        <div className="pola-bintang absolute inset-0 -z-10 opacity-[0.05]" aria-hidden />
        <div className="absolute -top-40 -right-20 -z-10 size-[480px] rounded-full bg-[radial-gradient(circle,rgba(242,176,30,0.14),transparent_65%)]" aria-hidden />
        <div className={cx(LEBAR, "flex flex-col gap-10 py-16 md:flex-row md:items-center md:justify-between")}>
          <div className="flex items-center gap-3">
            <LogoMark className="h-11 w-auto" varian="terbalik" />
            <div className="flex flex-col leading-tight">
              <span className="font-display text-2xl font-semibold tracking-tight">SIMUSTA</span>
              <span className="text-sm text-white/70">Sistem Informasi Seleksi Mustahik BAZNAS</span>
            </div>
          </div>
          <ul className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/80">
            {nav.map((n) => (
              <li key={n.href}>
                <a href={n.href} className="hover:text-white">{n.label}</a>
              </li>
            ))}
            <li>
              <a href="https://baznas.go.id/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-white">
                BAZNAS <ArrowUpRight className="size-3.5" aria-hidden />
              </a>
            </li>
          </ul>
        </div>
        <div className="border-t border-white/15">
          <div className={cx(LEBAR, "flex flex-col gap-2 py-6 text-[13px] text-white/65 sm:flex-row sm:justify-between")}>
            <p>© 2026 SIMUSTA · Badan Amil Zakat Nasional. Hak cipta dilindungi.</p>
            <p>Layanan zakat resmi: baznas.go.id</p>
          </div>
        </div>
      </footer>
      <GerakLanding />
    </div>
  );
}
