import { cx } from "./ui";

/**
 * Logo SIMUSTA — bintang 8 sudut (pola geometri Islam) tanpa latar.
 * Delapan sudut = delapan golongan asnaf; inti emas = mustahik yang menerima zakat.
 * Cincin di sekitar inti adalah LUBANG (evenodd), jadi mengikuti warna latar apa pun.
 */
export const BINTANG = "M24 5.62L29.38 11L37 11L37 18.62L42.38 24L37 29.38L37 37L29.38 37L24 42.38L18.62 37L11 37L11 29.38L5.62 24L11 18.62L11 11L18.62 11Z";
/** Lubang cincin (jari-jari 7.2). */
export const LUBANG = "M31.2 24A7.2 7.2 0 1 0 16.8 24A7.2 7.2 0 1 0 31.2 24Z";
export const INTI = { cx: 24, cy: 24, r: 4.8 };
export const LOGO_VIEWBOX = "5 5 38 38";

const WARNA = {
  /** Untuk latar terang. */
  normal: { bintang: "#00573a", inti: "#d99a0b" },
  /** Untuk latar gelap/hijau tua. */
  terbalik: { bintang: "#ffffff", inti: "#f2b01e" },
} as const;

export function LogoMark({ className, varian = "normal", judul }: { className?: string; varian?: keyof typeof WARNA; judul?: string }) {
  const w = WARNA[varian];
  return (
    <svg viewBox={LOGO_VIEWBOX} className={cx("shrink-0", className)} role={judul ? "img" : undefined} aria-label={judul} aria-hidden={judul ? undefined : true}>
      <path d={BINTANG + LUBANG} fill={w.bintang} fillRule="evenodd" />
      <circle {...INTI} fill={w.inti} />
    </svg>
  );
}

/** Tanda + tulisan SIMUSTA. `terang` untuk latar gelap. */
export function Logo({ className, terang, sub, ukuran = "md" }: { className?: string; terang?: boolean; sub?: boolean; ukuran?: "sm" | "md" | "lg" }) {
  const besar = { sm: "size-6", md: "size-8", lg: "size-10" }[ukuran];
  const teks = { sm: "text-sm", md: "text-base", lg: "text-lg" }[ukuran];
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <LogoMark className={besar} varian={terang ? "terbalik" : "normal"} />
      <span className="flex flex-col leading-tight">
        <span className={cx(teks, "font-semibold tracking-tight", terang ? "text-white" : "text-ink")}>SIMUSTA</span>
        {sub && <span className={cx("text-xs", terang ? "text-white/70" : "text-ink-3")}>Sistem Informasi Seleksi Mustahik</span>}
      </span>
    </span>
  );
}
