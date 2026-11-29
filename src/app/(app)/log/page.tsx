import type { Metadata } from "next";
import Link from "next/link";
import type { KategoriLog, Prisma } from "@prisma/client";
import { Search } from "lucide-react";
import { wajibIzin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatJam, formatTanggal, hariWib } from "@/lib/format";
import { buatQuery, Kartu, KepalaHalaman, Kosong, tombol } from "@/components/ui";

export const metadata: Metadata = { title: "Log aktivitas" };

const KATEGORI: Record<KategoriLog, string> = {
  PERIODE: "Periode",
  KRITERIA: "Kriteria & bobot",
  PENDAFTAR: "Data pendaftar",
  PENILAIAN: "Penilaian",
  PERHITUNGAN: "Perhitungan",
  HASIL: "Hasil seleksi",
  LAPORAN: "Laporan",
  AKUN: "Akun",
};

type Detail = Record<string, unknown> | null;

/** Perubahan dari detail { KODE: { dari, menjadi } } atau { dari, menjadi }. */
function Perubahan({ detail }: { detail: Detail }) {
  if (!detail || typeof detail !== "object") return null;
  const baris: [string, unknown, unknown][] = [];
  if ("dari" in detail && "menjadi" in detail) baris.push(["status", detail.dari, detail.menjadi]);
  for (const [k, v] of Object.entries(detail)) {
    if (v && typeof v === "object" && "dari" in v && "menjadi" in v) baris.push([k, (v as { dari: unknown }).dari, (v as { menjadi: unknown }).menjadi]);
  }
  if (baris.length === 0) return null;
  return (
    <dl className="grid w-fit grid-cols-[auto_auto_auto_auto] gap-x-3 gap-y-0.5 font-mono text-[12.5px]">
      {baris.map(([k, a, b]) => (
        <div key={k} className="contents">
          <dt className="text-ink-3">{k}</dt>
          <dd className="text-ink-3 line-through">{String(a)}</dd>
          <dd className="text-ink-4">→</dd>
          <dd className="font-medium text-ink">{String(b)}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function HalamanLog({ searchParams }: { searchParams: Promise<{ q?: string; user?: string; kat?: string; dari?: string; batas?: string }> }) {
  await wajibIzin("log:lihat");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const userId = Number(sp.user) || undefined;
  const kat = sp.kat && sp.kat in KATEGORI ? (sp.kat as KategoriLog) : undefined;
  const dari = /^\d{4}-\d{2}-\d{2}$/.test(sp.dari ?? "") ? sp.dari : undefined;
  const batas = Math.min(500, Math.max(30, Number(sp.batas) || 30));

  const where: Prisma.AuditLogWhereInput = {
    ...(q ? { deskripsi: { contains: q } } : {}),
    ...(userId ? { userId } : {}),
    ...(kat ? { kategori: kat } : {}),
    ...(dari ? { createdAt: { gte: new Date(`${dari}T00:00:00+07:00`) } } : {}),
  };

  const seminggu = new Date(Date.now() - 7 * 86400000);
  const [logs, total, pengguna, perKategori] = await Promise.all([
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, take: batas, include: { user: { select: { nama: true } } } }),
    db.auditLog.count({ where }),
    db.user.findMany({ orderBy: { nama: "asc" }, select: { id: true, nama: true } }),
    db.auditLog.groupBy({ by: ["kategori"], where: { createdAt: { gte: seminggu } }, _count: { _all: true }, orderBy: { _count: { kategori: "desc" } } }),
  ]);

  const hariIni = hariWib(new Date());
  const kemarin = hariWib(new Date(Date.now() - 86400000));
  const grup: { kunci: string; label: string; item: typeof logs }[] = [];
  for (const l of logs) {
    const k = hariWib(l.createdAt);
    let g = grup.at(-1);
    if (!g || g.kunci !== k) {
      g = { kunci: k, label: k === hariIni ? "Hari ini" : k === kemarin ? "Kemarin" : formatTanggal(new Date(`${k}T00:00:00Z`)), item: [] };
      grup.push(g);
    }
    g.item.push(l);
  }
  const kueri = { q: q || undefined, user: sp.user, kat, dari };
  const totalMinggu = perKategori.reduce((s, k) => s + k._count._all, 0);
  const teratas = perKategori
    .slice(0, 3)
    .map((k) => `${KATEGORI[k.kategori].toLowerCase()} ${k._count._all}`)
    .join(", ");

  return (
    <>
      <KepalaHalaman judul="Log aktivitas" meta={`${totalMinggu} aktivitas dalam 7 hari terakhir${teratas ? ` · terbanyak: ${teratas}` : ""}`} />

      <div className="flex flex-col gap-6">
        <Kartu>
        <form role="search" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
          <div className="relative lg:w-64">
            <label htmlFor="cari-log" className="sr-only">Cari aktivitas</label>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
            <input id="cari-log" name="q" type="search" defaultValue={q} placeholder="Cari aktivitas" className="kontrol pl-9" />
          </div>
          <select name="user" defaultValue={sp.user ?? ""} aria-label="Pengguna" className="kontrol lg:w-44">
            <option value="">Semua pengguna</option>
            {pengguna.map((u) => (
              <option key={u.id} value={u.id}>{u.nama}</option>
            ))}
          </select>
          <select name="kat" defaultValue={kat ?? ""} aria-label="Jenis aksi" className="kontrol lg:w-44">
            <option value="">Semua jenis</option>
            {(Object.keys(KATEGORI) as KategoriLog[]).map((k) => (
              <option key={k} value={k}>{KATEGORI[k]}</option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <label htmlFor="dari" className="shrink-0 text-sm text-ink-3">Sejak</label>
            <input id="dari" name="dari" type="date" defaultValue={dari} className="kontrol lg:w-40" />
          </div>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
            <button type="submit" className={tombol("secondary", "md", "flex-1 lg:flex-none")}>Terapkan</button>
            {(q || userId || kat || dari) && (
              <Link href="/log" className={tombol("ghost", "md", "flex-1 lg:flex-none")}>Hapus filter</Link>
            )}
          </div>
        </form>
        </Kartu>

        {grup.length === 0 ? (
          <Kartu><Kosong judul="Tidak ada aktivitas" deskripsi="Coba ubah filter." /></Kartu>
        ) : (
          <Kartu rapat>
            {grup.map((g) => (
              <section key={g.kunci} aria-labelledby={`hari-${g.kunci}`}>
                <h2 id={`hari-${g.kunci}`} className="border-b border-line bg-subtle px-5 py-2 text-xs font-medium tracking-wide text-ink-3 uppercase sm:px-6">{g.label}</h2>
                <ul className="divide-y divide-line">
                  {g.item.map((l) => {
                    const detail = l.detail as Detail;
                    const alasan = detail && typeof detail === "object" && typeof detail.alasan === "string" ? detail.alasan : null;
                    return (
                      <li key={l.id} className="grid grid-cols-[3.5rem_1fr] gap-x-4 gap-y-2 px-5 py-3.5 text-sm sm:grid-cols-[3.5rem_1fr_9rem] sm:px-6">
                        <time dateTime={l.createdAt.toISOString()} className="pt-px text-ink-3 tnum">{formatJam(l.createdAt)}</time>
                        <div className="flex min-w-0 flex-col gap-2">
                          <p>
                            <span className="font-medium">{l.user?.nama ?? "Sistem"}</span> <span className="text-ink-2">{l.deskripsi}</span>
                            {l.entitas === "pendaftar" && l.entitasId && (
                              <>
                                {" "}
                                <Link href={`/pendaftar/${l.entitasId}`} className="tautan">Lihat</Link>
                              </>
                            )}
                          </p>
                          {alasan && <p className="border-l-2 border-line-strong pl-3 text-ink-2">{alasan}</p>}
                          {l.kategori === "KRITERIA" && <Perubahan detail={detail} />}
                        </div>
                        <span className="col-start-2 text-ink-3 sm:col-start-3 sm:text-right">{KATEGORI[l.kategori]}</span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </Kartu>
        )}
        {logs.length < total && (
          <Link href={`/log${buatQuery(kueri, { batas: batas + 30 })}`} scroll={false} className={tombol("secondary", "md", "self-start")}>
            Muat {Math.min(30, total - logs.length)} lagi
          </Link>
        )}
      </div>
    </>
  );
}
