import type { IsiLaporan } from "@/lib/laporan";
import { LogoMark } from "./logo";
import { cx } from "./ui";

/** Isi laporan siap cetak. Dipakai di pratinjau dan halaman cetak. */
export function DokumenLaporan({ isi, batasBaris, ttd, penandatangan, dicetak }: { isi: IsiLaporan; batasBaris?: number; ttd?: boolean; penandatangan?: string; dicetak: string }) {
  return (
    <article className="flex flex-col gap-5 text-[12px] leading-[17px] text-ink">
      <header className="flex items-start justify-between gap-4 border-b-2 border-brand pb-3">
        <div>
          <p className="flex items-center gap-1.5 text-[11px] font-medium text-ink-3">
            <LogoMark className="h-4 w-auto" />
            SIMUSTA · Sistem Informasi Seleksi Mustahik BAZNAS
          </p>
          <h1 className="text-[17px] leading-6 font-semibold">{isi.judul}</h1>
        </div>
        <p className="shrink-0 text-right text-ink-3">
          Dicetak
          <br />
          {dicetak}
        </p>
      </header>

      <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-0.5">
        {isi.meta.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-ink-3">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>

      {isi.tabel.length === 0 && <p className="border-y border-line py-6 text-center text-ink-3">{isi.catatan ?? "Tidak ada data."}</p>}

      {isi.tabel.map((t, ti) => {
        const baris = batasBaris ? t.baris.slice(0, batasBaris) : t.baris;
        return (
          <section key={ti} className="flex flex-col gap-1.5">
            {t.judul && <h2 className="text-[13px] font-semibold">{t.judul}</h2>}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-y border-ink">
                    {t.kolom.map((k) => (
                      <th key={k.label} scope="col" className={cx("px-1.5 py-1.5 font-semibold whitespace-nowrap first:pl-0 last:pr-0", k.angka ? "text-right" : "text-left")}>
                        {k.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {baris.map((b, i) => (
                    <tr key={i} className="border-b border-line break-inside-avoid">
                      {b.map((c, j) => (
                        <td key={j} className={cx("px-1.5 py-1 align-top first:pl-0 last:pr-0", t.kolom[j]?.angka && "text-right tabular-nums", t.kolom[j]?.nowrap && "whitespace-nowrap")}>
                          {typeof c === "number"
                            ? c.toLocaleString("id-ID", t.kolom[j]?.desimal !== undefined ? { minimumFractionDigits: t.kolom[j].desimal, maximumFractionDigits: t.kolom[j].desimal } : { maximumFractionDigits: 2 })
                            : c}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {batasBaris && t.baris.length > batasBaris && <p className="text-ink-3">… {t.baris.length - batasBaris} baris lagi di laporan lengkap</p>}
          </section>
        );
      })}

      {isi.tabel.length > 0 && isi.catatan && <p className="text-ink-3">{isi.catatan}</p>}

      {ttd && (
        <footer className="mt-6 flex justify-end break-inside-avoid">
          <div className="flex w-56 flex-col items-center gap-14 text-center">
            <span>
              Mengetahui,
              <br />
              Pimpinan
            </span>
            <span className="w-full border-t border-ink pt-1">{penandatangan ?? "( ................................ )"}</span>
          </div>
        </footer>
      )}
    </article>
  );
}
