import type { Metadata } from "next";
import Link from "next/link";
import { wajibMasuk } from "@/lib/auth";
import { boleh } from "@/lib/rbac";
import { db } from "@/lib/db";
import { formatSkor, formatWaktu } from "@/lib/format";
import { totalBobotValid } from "@/lib/saw";
import { periodeAktif, perhitunganTerakhir, perluHitungUlang, ringkasanPenilaian, type SnapshotPerhitungan } from "@/lib/seleksi";
import { cx, Kartu, KepalaHalaman, Kode, Kosong, LinkTombol, Pemberitahuan, tombol } from "@/components/ui";
import { TombolHitung } from "./tombol-hitung";
import { TombolSalin } from "./salin";

export const metadata: Metadata = { title: "Perhitungan SAW" };

const BATAS = 8;
const d3 = (n: number) => formatSkor(n, 3);

function tsv(kepala: string[], baris: (string | number)[][]) {
  return [kepala, ...baris].map((r) => r.map((c) => (typeof c === "number" ? String(c).replace(".", ",") : c)).join("\t")).join("\n");
}

export default async function HalamanPerhitungan({ searchParams }: { searchParams: Promise<{ semua?: string }> }) {
  const user = await wajibMasuk();
  const { semua } = await searchParams;
  const periode = await periodeAktif();

  if (!periode) {
    return (
      <>
        <KepalaHalaman judul="Perhitungan SAW" />
        <Kosong judul="Belum ada periode aktif" aksi={<LinkTombol href="/periode" varian="primary">Buka periode</LinkTombol>} />
      </>
    );
  }

  const [kriteria, ringkas, ph] = await Promise.all([db.kriteria.findMany(), ringkasanPenilaian(periode.id), perhitunganTerakhir(periode.id)]);
  const bobotOk = totalBobotValid(kriteria.map((k) => k.bobot));
  const totalBobot = kriteria.reduce((s, k) => s + k.bobot, 0);
  const berubah = ph ? await perluHitungUlang(periode.id, ph.createdAt) : false;
  const oleh = ph?.createdById ? await db.user.findUnique({ where: { id: ph.createdById }, select: { nama: true } }) : null;
  const bolehHitung = boleh(user.role, "perhitungan:jalankan") && !periode.finalizedAt;

  const s = ph?.snapshot as SnapshotPerhitungan | undefined;
  const tampilSemua = semua === "1";
  const urutAlt = s ? [...s.alternatif].sort((a, b) => a.id - b.id) : [];
  const kodeAlt = new Map(urutAlt.map((a, i) => [a.id, `A${i + 1}`]));
  const potong = <T,>(arr: T[]) => (tampilSemua ? arr : arr.slice(0, BATAS));
  const tombolSemua =
    s && s.alternatif.length > BATAS ? (
      <p className="border-t border-line px-5 py-3 text-sm sm:px-6">
        <Link href={tampilSemua ? "/perhitungan" : "/perhitungan?semua=1"} scroll={false} className="tautan">
          {tampilSemua ? `Ringkas jadi ${BATAS} baris` : `Tampilkan semua ${s.alternatif.length} baris`}
        </Link>
      </p>
    ) : null;

  const thAlt = <th scope="col" className="sticky left-0 z-10 min-w-[180px] bg-subtle">Alternatif</th>;
  const tdAlt = (id: number, nama: string) => (
    <th scope="row" className="sticky left-0 z-10 bg-surface text-left font-normal">
      <span className="mr-2 text-ink-4 tnum">{kodeAlt.get(id)}</span>
      {nama}
    </th>
  );
  const cek = (ok: boolean, teks: React.ReactNode) => (
    <li className="flex items-baseline gap-2">
      <span className={cx("w-4 shrink-0 text-center font-semibold", ok ? "text-ok" : "text-warn")} aria-hidden>
        {ok ? "✓" : "!"}
      </span>
      <span className={ok ? "text-ink-2" : "font-medium text-warn"}>{teks}</span>
    </li>
  );

  return (
    <>
      <KepalaHalaman
        judul="Perhitungan SAW"
        meta={ph ? `${periode.nama} · ${s?.alternatif.length ?? 0} alternatif · ${kriteria.length} kriteria · dihitung ${formatWaktu(ph.createdAt)}${oleh ? ` oleh ${oleh.nama}` : ""}` : periode.nama}
        aksi={
          <>
            {s && (
              <a href={`/api/laporan?jenis=PERHITUNGAN&periode=${periode.id}`} className={tombol("secondary")}>
                Ekspor Excel
              </a>
            )}
            {bolehHitung && <TombolHitung periodeId={periode.id} ulang={Boolean(ph)} />}
          </>
        }
      />

      <Kartu id="cek" judul="Pemeriksaan data">
        <ul className="flex flex-col gap-2 text-sm">
          {cek(bobotOk, bobotOk ? "Total bobot kriteria 100%" : `Total bobot ${totalBobot.toLocaleString("id-ID")}%, harus 100%`)}
          {cek(ringkas.lengkap > 0, `${ringkas.lengkap} pendaftar bernilai lengkap dan ikut dihitung`)}
          {ringkas.belum > 0 &&
            cek(
              false,
              <>
                {ringkas.belum} pendaftar dikecualikan karena nilai belum lengkap.{" "}
                <Link href="/penilaian?filter=belum" className="underline">Lihat daftar</Link>
              </>,
            )}
        </ul>
        {berubah && !periode.finalizedAt && (
          <Pemberitahuan nada="warning" className="mt-4">
            Ada perubahan kriteria, skala, penilaian, atau pendaftar baru sejak perhitungan terakhir. Hasil di bawah belum memakai data terbaru.
          </Pemberitahuan>
        )}
      </Kartu>

      {!s ? (
        <Kartu>
          <Kosong
            judul="Belum ada perhitungan"
            deskripsi={bolehHitung ? "Jalankan perhitungan untuk melihat matriks keputusan, normalisasi, dan peringkat." : "Amil atau admin perlu menjalankan perhitungan."}
            aksi={bolehHitung && <TombolHitung periodeId={periode.id} />}
          />
        </Kartu>
      ) : (
        <>
          <Kartu
            id="x"
            judul="1. Matriks keputusan X"
            deskripsi="Nilai skala tiap alternatif pada setiap kriteria."
            aksi={<TombolSalin teks={tsv(["Alternatif", "Nama", ...s.kriteria.map((k) => k.kode)], urutAlt.map((a) => [kodeAlt.get(a.id)!, a.nama, ...a.x]))} />}
            rapat
          >
            <div className="overflow-x-auto">
              <table className="tabel">
                <thead>
                  <tr>
                    {thAlt}
                    {s.kriteria.map((k) => (
                      <th key={k.id} scope="col" className="text-right"><Kode className="text-ink-3">{k.kode}</Kode></th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {potong(urutAlt).map((a) => (
                    <tr key={a.id} className="[&>*]:py-2.5">
                      {tdAlt(a.id, a.nama)}
                      {a.x.map((v, j) => (
                        <td key={j} className="angka">{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                <tfoot className="text-ink-3">
                  {(["max", "min"] as const).map((m) => (
                    <tr key={m}>
                      <th scope="row" className="sticky left-0 border-t border-line bg-surface py-2.5 text-left font-medium">{m === "max" ? "Maks" : "Min"}</th>
                      {s.kriteria.map((k) => (
                        <td key={k.id} className="border-t border-line px-3 py-2.5 text-right tnum last:pr-5 sm:last:pr-6">{k[m]}</td>
                      ))}
                    </tr>
                  ))}
                </tfoot>
              </table>
            </div>
            {tombolSemua}
          </Kartu>

          <Kartu
            id="r"
            judul="2. Normalisasi R"
            deskripsi={
              <>
                Benefit <Kode>x / max</Kode>, cost <Kode>min / x</Kode>.
              </>
            }
            aksi={<TombolSalin teks={tsv(["Alternatif", "Nama", ...s.kriteria.map((k) => k.kode)], urutAlt.map((a) => [kodeAlt.get(a.id)!, a.nama, ...a.r.map((n) => Number(n.toFixed(3)))]))} />}
            rapat
          >
            <div className="overflow-x-auto">
              <table className="tabel">
                <thead>
                  <tr>
                    {thAlt}
                    {s.kriteria.map((k) => (
                      <th key={k.id} scope="col" className="text-right">
                        <Kode className="text-ink-3">{k.kode}</Kode>
                        <span className="block text-xs font-normal text-ink-4">{k.jenis === "BENEFIT" ? "x/max" : "min/x"}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {potong(urutAlt).map((a) => (
                    <tr key={a.id} className="[&>*]:py-2.5">
                      {tdAlt(a.id, a.nama)}
                      {a.r.map((v, j) => (
                        <td key={j} className="angka">{d3(v)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {tombolSemua}
          </Kartu>

          <Kartu
            id="v"
            judul="3. Nilai preferensi V"
            deskripsi={
              <>
                <Kode>V = Σ w × r</Kode>, w = {s.kriteria.map((k) => k.w.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 3 })).join(" · ")}. Diurutkan dari skor tertinggi.
              </>
            }
            aksi={<TombolSalin teks={tsv(["Peringkat", "Nama", ...s.kriteria.map((k) => `w·r ${k.kode}`), "V"], s.alternatif.map((a) => [a.peringkat, a.nama, ...a.wr.map((n) => Number(n.toFixed(3))), Number(a.v.toFixed(4))]))} />}
            rapat
          >
            <div className="overflow-x-auto">
              <table className="tabel">
                <thead>
                  <tr>
                    {thAlt}
                    {s.kriteria.map((k) => (
                      <th key={k.id} scope="col" className="text-right">
                        <span className="text-ink-4">w×r</span> <Kode className="text-ink-3">{k.kode}</Kode>
                      </th>
                    ))}
                    <th scope="col" className="text-right text-ink">V</th>
                  </tr>
                </thead>
                <tbody>
                  {potong(s.alternatif).map((a) => (
                    <tr key={a.id} className="[&>*]:py-2.5">
                      {tdAlt(a.id, a.nama)}
                      {a.wr.map((v, j) => (
                        <td key={j} className="angka text-ink-2">{d3(v)}</td>
                      ))}
                      <td className="angka font-semibold">{formatSkor(a.v)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {tombolSemua}
          </Kartu>

          <Kartu id="peringkat" judul="4. Peringkat" deskripsi="Lima teratas." aksi={<Link href="/hasil" className="tautan text-sm">Buka hasil seleksi</Link>}>
            <ol className="divide-y divide-line text-sm">
              {s.alternatif.slice(0, 5).map((a) => (
                <li key={a.id} className="flex items-center gap-4 py-3">
                  <span className={cx("w-6 tnum", a.peringkat <= 3 ? "font-semibold" : "text-ink-3")}>{a.peringkat}</span>
                  <Link href={`/pendaftar/${a.id}`} className="flex-1 truncate font-medium hover:underline">{a.nama}</Link>
                  <span className="font-medium tnum">{formatSkor(a.v)}</span>
                </li>
              ))}
            </ol>
            {s.dikecualikan.length > 0 && <p className="pt-3 text-sm text-ink-3">{s.dikecualikan.length} pendaftar dikecualikan saat perhitungan ini karena nilainya belum lengkap.</p>}
          </Kartu>
        </>
      )}
    </>
  );
}
