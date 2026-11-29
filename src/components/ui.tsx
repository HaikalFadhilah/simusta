import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ChevronLeft } from "lucide-react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/** Gabungkan query string lama dengan perubahan baru. */
export function buatQuery(dasar: Record<string, string | undefined>, ubah: Record<string, string | number | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...dasar, ...ubah })) {
    if (v !== undefined && v !== "" && v !== null) q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}

// ── Tombol ─────────────────────────────────────────────
type Varian = "primary" | "secondary" | "ghost" | "danger" | "dangerSolid";
type Ukuran = "sm" | "md";

export function tombol(varian: Varian = "secondary", ukuran: Ukuran = "md", extra?: string) {
  return cx(
    "relative inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:active:scale-100 disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
    ukuran === "md" && "h-10 px-3.5 text-sm sm:h-9 sm:px-3",
    ukuran === "sm" && "h-8 px-2.5 text-[13px]",
    varian === "primary" && "bg-brand text-white hover:bg-brand-hover",
    varian === "secondary" && "border border-line-strong bg-surface text-ink shadow-xs hover:bg-subtle [&_svg]:text-ink-3",
    varian === "ghost" && "text-ink-2 hover:bg-ink/5 hover:text-ink [&_svg]:text-ink-3",
    varian === "danger" && "text-bad hover:bg-bad-bg",
    varian === "dangerSolid" && "bg-bad text-white hover:bg-[#991b1b]",
    extra,
  );
}

export function LinkTombol({ varian, ukuran, className, ...props }: ComponentProps<typeof Link> & { varian?: Varian; ukuran?: Ukuran }) {
  return <Link {...props} className={tombol(varian, ukuran, className)} />;
}

export const itemMenu =
  "flex w-full items-center gap-2.5 rounded-sm px-3 py-2 text-left text-sm text-ink hover:bg-ink/5 [&_svg]:size-4 [&_svg]:text-ink-4";
export const itemMenuBahaya = "flex w-full items-center gap-2.5 rounded-sm px-3 py-2 text-left text-sm text-bad hover:bg-bad-bg [&_svg]:size-4";

// ── Badge & label kecil ────────────────────────────────
export type Nada = "success" | "danger" | "warning" | "neutral" | "brand";
const NADA: Record<Nada, string> = {
  success: "border-[#bbf7d0] bg-ok-bg text-ok",
  danger: "border-[#fecaca] bg-bad-bg text-bad",
  warning: "border-[#fde68a] bg-warn-bg text-warn",
  neutral: "border-line-strong bg-subtle text-ink-3",
  brand: "border-[#c4e3cf] bg-brand-soft text-brand",
};

/** Pill status dengan titik warna. */
export function Badge({ nada = "neutral", children, className }: { nada?: Nada; children: ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex h-[22px] items-center gap-1.5 rounded-full border px-2 text-xs font-medium whitespace-nowrap", NADA[nada], className)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  );
}

export function Kode({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx("font-mono text-[12.5px] text-ink-2", className)}>{children}</span>;
}

// ── Kepala halaman & bagian ────────────────────────────
export function KepalaHalaman({
  kembali,
  judul,
  meta,
  aksi,
  badge,
}: {
  kembali?: { href: string; label: string };
  judul: ReactNode;
  meta?: ReactNode;
  aksi?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-3">
      {kembali && (
        <Link href={kembali.href} className="inline-flex w-fit items-center gap-1 text-[13px] text-ink-3 hover:text-ink">
          <ChevronLeft className="size-4" /> {kembali.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl/8 font-semibold tracking-tight text-ink">{judul}</h1>
            {badge}
          </div>
          {meta && <div className="text-sm text-ink-3 tnum">{meta}</div>}
        </div>
        {aksi && <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">{aksi}</div>}
      </div>
    </header>
  );
}

export function JudulBagian({ judul, deskripsi, aksi, garis = true, id }: { judul: ReactNode; deskripsi?: ReactNode; aksi?: ReactNode; garis?: boolean; id?: string }) {
  return (
    <div className={cx("flex flex-wrap items-end justify-between gap-x-4 gap-y-2 pb-3", garis && "border-b border-line")}>
      <div className="min-w-0">
        <h2 id={id} className="text-base/6 font-semibold text-ink">{judul}</h2>
        {deskripsi && <p className="mt-0.5 text-sm text-ink-3">{deskripsi}</p>}
      </div>
      {aksi && <div className="flex flex-wrap items-center gap-2">{aksi}</div>}
    </div>
  );
}

// ── Kartu: wadah putih berbingkai di atas kanvas ───────
export function Kartu({
  judul,
  deskripsi,
  aksi,
  id,
  rapat,
  className,
  children,
}: {
  judul?: ReactNode;
  deskripsi?: ReactNode;
  aksi?: ReactNode;
  id?: string;
  /** Hilangkan padding isi (untuk tabel yang mengatur padding sendiri). */
  rapat?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const judulId = id ? `${id}-judul` : undefined;
  return (
    <section aria-labelledby={judul ? judulId : undefined} className={cx("kartu overflow-hidden", className)}>
      {judul && (
        <div className="kartu-kepala">
          <div className="min-w-0">
            <h2 id={judulId} className="text-sm/6 font-semibold text-ink">{judul}</h2>
            {deskripsi && <p className="text-[13px]/5 text-ink-3">{deskripsi}</p>}
          </div>
          {aksi && <div className="flex flex-wrap items-center gap-2">{aksi}</div>}
        </div>
      )}
      <div className={cx(!rapat && "p-5 sm:p-6")}>{children}</div>
    </section>
  );
}

export function Tebal({ children }: { children: ReactNode }) {
  return <span className="font-medium text-ink">{children}</span>;
}

/** Angka yang berhitung naik dari 0 dengan CSS murni (@property + counter) — teks asli tetap untuk pembaca layar. */
function AngkaHitung({ nilai }: { nilai: number }) {
  if (!Number.isInteger(nilai) || nilai < 0) return <>{nilai}</>;
  return (
    <span className="angka-hitung" style={{ "--angka": nilai } as React.CSSProperties}>
      <span className="sr-only">{nilai}</span>
    </span>
  );
}

// ── Statistik (stat tenang: label mikro + angka + meter opsional) ──
export function Statistik({ label, nilai, keterangan, meter }: { label: ReactNode; nilai: ReactNode; keterangan?: ReactNode; meter?: number }) {
  return (
    <div className="flex min-w-0 flex-col bg-surface px-5 py-4">
      <dt className="text-[13px] text-ink-3">{label}</dt>
      <dd className="mt-1 text-2xl/8 font-semibold tracking-tight text-ink tnum">{typeof nilai === "number" ? <AngkaHitung nilai={nilai} /> : nilai}</dd>
      {meter !== undefined && (
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-line">
          <div className="isi-bar h-full rounded-full bg-brand" style={{ width: `${Math.min(100, Math.max(0, Math.round(meter * 100)))}%` }} />
        </div>
      )}
      {keterangan && <dd className="mt-1.5 text-xs text-ink-4 tnum">{keterangan}</dd>}
    </div>
  );
}

/** Strip statistik: satu blok berbingkai, sel dipisah garis tipis. */
export function GridStatistik({ children, kolom = 4 }: { children: ReactNode; kolom?: 3 | 4 }) {
  return (
    <dl
      className={cx(
        "grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line",
        kolom === 4 ? "lg:grid-cols-4" : "sm:grid-cols-3 max-sm:[&>*:last-child:nth-child(odd)]:col-span-2",
      )}
    >
      {children}
    </dl>
  );
}

// ── Description list ───────────────────────────────────
export function DaftarDeskripsi({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={cx("divide-y divide-line text-sm", className)}>{children}</dl>;
}

export function BarisDeskripsi({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[minmax(0,14rem)_1fr] sm:gap-4">
      <dt className="text-ink-3">{label}</dt>
      <dd className="min-w-0 text-ink">{children}</dd>
    </div>
  );
}

// ── Form ───────────────────────────────────────────────
/** Bagian form dua kolom: judul + penjelasan di kiri, isian di kanan. */
export function BagianForm({ judul, deskripsi, children }: { judul: ReactNode; deskripsi?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid grid-cols-1 gap-x-10 gap-y-4 border-t border-line py-8 first:border-t-0 first:pt-0 lg:grid-cols-[minmax(0,18rem)_1fr]">
      <div>
        <h2 className="text-base/6 font-semibold">{judul}</h2>
        {deskripsi && <p className="mt-1 text-sm text-ink-3">{deskripsi}</p>}
      </div>
      <div className="flex min-w-0 flex-col gap-5">{children}</div>
    </section>
  );
}

export function Field({
  label,
  htmlFor,
  galat,
  bantuan,
  kanan,
  className,
  children,
}: {
  label: ReactNode;
  htmlFor?: string;
  galat?: string;
  bantuan?: ReactNode;
  kanan?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cx("flex flex-col gap-2", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="text-sm font-medium text-ink">
          {label}
        </label>
        {kanan}
      </div>
      {children}
      {galat ? (
        <p role="alert" className="text-sm text-bad">
          {galat}
        </p>
      ) : bantuan ? (
        <p className="text-sm text-ink-3">{bantuan}</p>
      ) : null}
    </div>
  );
}

export function Pemberitahuan({ nada = "neutral", children, className }: { nada?: "neutral" | "warning" | "danger" | "success"; children: ReactNode; className?: string }) {
  return (
    <div
      role={nada === "danger" ? "alert" : "status"}
      className={cx(
        "rounded-lg border px-4 py-3 text-sm",
        nada === "neutral" && "border-line bg-subtle text-ink-2",
        nada === "warning" && "border-[#fde68a] bg-warn-bg text-warn",
        nada === "danger" && "border-[#fecaca] bg-bad-bg text-bad",
        nada === "success" && "border-[#bbf7d0] bg-ok-bg text-ok",
        className,
      )}
    >
      {children}
    </div>
  );
}

// ── Kecil-kecil ────────────────────────────────────────
export function Progres({ nilai, maks, label, className }: { nilai: number; maks: number; label?: string; className?: string }) {
  const persen = maks > 0 ? Math.min(100, Math.round((nilai / maks) * 100)) : 0;
  return (
    <div className={cx("h-1 w-full overflow-hidden rounded-full bg-line", className)} role="progressbar" aria-valuenow={nilai} aria-valuemin={0} aria-valuemax={maks} aria-label={label}>
      <div className="isi-bar h-full rounded-full bg-brand" style={{ width: `${persen}%` }} />
    </div>
  );
}

export function Kosong({ judul, deskripsi, aksi }: { judul: string; deskripsi?: ReactNode; aksi?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1.5 py-14 text-center">
      <p className="text-sm font-semibold">{judul}</p>
      {deskripsi && <p className="max-w-sm text-sm text-ink-3">{deskripsi}</p>}
      {aksi && <div className="mt-3">{aksi}</div>}
    </div>
  );
}

export function NavTab({ item, label }: { item: { href: string; label: ReactNode; jumlah?: number; aktif: boolean }[]; label: string }) {
  return (
    <nav aria-label={label} className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex gap-1 border-b border-line">
        {item.map((t) => (
          <li key={t.href} className="shrink-0">
            <Link
              href={t.href}
              aria-current={t.aktif ? "page" : undefined}
              className={cx(
                "relative -mb-px flex h-10 items-center gap-1.5 px-3 text-sm whitespace-nowrap transition-colors after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:transition-transform after:duration-300",
                t.aktif ? "font-medium text-ink after:scale-x-100 after:bg-ink" : "text-ink-3 after:scale-x-0 after:bg-ink-4 hover:text-ink hover:after:scale-x-100",
              )}
            >
              {t.label}
              {t.jumlah !== undefined && (
                <span className={cx("rounded-full px-1.5 text-xs tnum", t.aktif ? "bg-ink/8 text-ink" : "bg-ink/5 text-ink-4")}>{t.jumlah}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Paginasi({ halaman, perHalaman, total, href }: { halaman: number; perHalaman: number; total: number; href: (h: number) => string }) {
  const totalHalaman = Math.max(1, Math.ceil(total / perHalaman));
  if (totalHalaman <= 1) return <p className="pt-4 text-sm text-ink-3 tnum">{total} data</p>;
  const dari = (halaman - 1) * perHalaman + 1;
  const sampai = Math.min(total, halaman * perHalaman);
  const btn = "inline-flex h-9 items-center rounded-md px-3 text-sm font-medium";
  return (
    <nav aria-label="Halaman" className="flex items-center justify-between gap-3 border-t border-line pt-4">
      <p className="text-sm text-ink-3 tnum">
        {dari}–{sampai} dari {total}
      </p>
      <div className="flex items-center gap-1">
        {halaman > 1 ? (
          <Link href={href(halaman - 1)} className={cx(btn, "hover:bg-ink/5")}>Sebelumnya</Link>
        ) : (
          <span className={cx(btn, "text-ink-4")}>Sebelumnya</span>
        )}
        <span className="px-1 text-sm text-ink-3 tnum">
          {halaman}/{totalHalaman}
        </span>
        {halaman < totalHalaman ? (
          <Link href={href(halaman + 1)} className={cx(btn, "hover:bg-ink/5")}>Berikutnya</Link>
        ) : (
          <span className={cx(btn, "text-ink-4")}>Berikutnya</span>
        )}
      </div>
    </nav>
  );
}
