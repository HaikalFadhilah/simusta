import type { Metadata } from "next";
import { Pencil } from "lucide-react";
import { wajibMasuk } from "@/lib/auth";
import { boleh } from "@/lib/rbac";
import { db } from "@/lib/db";
import { Modal } from "@/components/klien";
import { Kartu, KepalaHalaman, Kode, Kosong, NavTab, tombol } from "@/components/ui";
import { FormSub, TombolHapusSub } from "./klien";

export const metadata: Metadata = { title: "Skala nilai" };

export default async function HalamanSub({ searchParams }: { searchParams: Promise<{ k?: string }> }) {
  const user = await wajibMasuk();
  const kelola = boleh(user.role, "kriteria:kelola");
  const { k } = await searchParams;

  const kriteria = await db.kriteria.findMany({ orderBy: [{ urutan: "asc" }, { kode: "asc" }], include: { _count: { select: { subKriteria: true } } } });
  if (kriteria.length === 0) {
    return (
      <>
        <KepalaHalaman judul="Skala nilai" />
        <Kosong judul="Belum ada kriteria" deskripsi="Tambahkan kriteria dulu di menu Kriteria & bobot." />
      </>
    );
  }

  const dipilih = kriteria.find((x) => x.id === Number(k)) ?? kriteria[0];
  const skala = await db.subKriteria.findMany({ where: { kriteriaId: dipilih.id }, orderBy: { nilai: "asc" }, include: { _count: { select: { penilaian: true } } } });
  const nilaiSaran = (skala.at(-1)?.nilai ?? 0) + 1;

  return (
    <>
      <KepalaHalaman judul="Skala nilai" meta="Mengubah kondisi pendaftar menjadi angka untuk setiap kriteria." />

      <div className="flex flex-col gap-6">
        <NavTab
          label="Pilih kriteria"
          item={kriteria.map((x) => ({
            href: `/sub-kriteria?k=${x.id}`,
            label: (
              <>
                <Kode className="text-inherit">{x.kode}</Kode> {x.nama.split(" ")[0]}
              </>
            ),
            jumlah: x._count.subKriteria,
            aktif: x.id === dipilih.id,
          }))}
        />

        <Kartu
          id="skala"
          judul={
            <>
              <Kode className="text-base text-ink">{dipilih.kode}</Kode> {dipilih.nama}
            </>
          }
          deskripsi={dipilih.jenis === "COST" ? "Cost: nilai kecil berarti lebih diprioritaskan." : "Benefit: nilai besar berarti lebih diprioritaskan."}
          aksi={
            kelola && (
              <Modal label="Tambah skala" kelasPemicu={tombol("secondary", "sm")} judul={`Tambah skala ${dipilih.kode}`}>
                <FormSub kriteriaId={dipilih.id} nilaiSaran={nilaiSaran} />
              </Modal>
            )
          }
          rapat
        >
          {skala.length === 0 ? (
            <Kosong judul="Belum ada skala" deskripsi="Tanpa skala, pendaftar tidak bisa dinilai pada kriteria ini." />
          ) : (
            <table className="tabel">
              <thead>
                <tr>
                  <th scope="col" className="w-16 text-right">Nilai</th>
                  <th scope="col">Keterangan</th>
                  <th scope="col" className="text-right">Dipakai</th>
                  {kelola && <th scope="col" className="w-24"><span className="sr-only">Aksi</span></th>}
                </tr>
              </thead>
              <tbody>
                {skala.map((s) => (
                  <tr key={s.id}>
                    <td className="angka text-base font-semibold">{s.nilai}</td>
                    <td>{s.keterangan}</td>
                    <td className="angka text-ink-3">{s._count.penilaian} pendaftar</td>
                    {kelola && (
                      <td>
                        <div className="flex items-center justify-end">
                          <Modal
                            label={<Pencil className="size-4" />}
                            judulPemicu="Ubah skala"
                            kelasPemicu="inline-flex size-9 items-center justify-center rounded-md text-ink-3 hover:bg-ink/5 hover:text-ink"
                            judul={`Ubah skala ${dipilih.kode}`}
                          >
                            <FormSub kriteriaId={dipilih.id} awal={{ id: s.id, keterangan: s.keterangan, nilai: s.nilai }} />
                          </Modal>
                          <TombolHapusSub id={s.id} dipakai={s._count.penilaian} />
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Kartu>
      </div>
    </>
  );
}
