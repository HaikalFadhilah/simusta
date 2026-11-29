import type { Metadata } from "next";
import { wajibMasuk } from "@/lib/auth";
import { boleh } from "@/lib/rbac";
import { db } from "@/lib/db";
import { Modal } from "@/components/klien";
import { KepalaHalaman, Kosong, tombol } from "@/components/ui";
import { EditorBobot, FormKriteria, type BarisKriteria } from "./klien";

export const metadata: Metadata = { title: "Kriteria & bobot" };

export default async function HalamanKriteria() {
  const user = await wajibMasuk();
  const kelola = boleh(user.role, "kriteria:kelola");

  const data = await db.kriteria.findMany({
    orderBy: [{ urutan: "asc" }, { kode: "asc" }],
    include: { _count: { select: { subKriteria: true, penilaian: true } } },
  });
  const kriteria: BarisKriteria[] = data.map((k) => ({
    id: k.id,
    kode: k.kode,
    nama: k.nama,
    jenis: k.jenis,
    bobot: k.bobot,
    keterangan: k.keterangan,
    jumlahSkala: k._count.subKriteria,
    jumlahPenilaian: k._count.penilaian,
  }));

  return (
    <>
      <KepalaHalaman
        judul="Kriteria & bobot"
        meta={`${kriteria.length} kriteria${kelola ? "" : " · hanya admin yang dapat mengubah"}`}
        aksi={
          kelola && (
            <Modal label="Tambah kriteria" kelasPemicu={tombol("primary")} judul="Tambah kriteria">
              <FormKriteria />
            </Modal>
          )
        }
      />
      {kriteria.length === 0 ? <Kosong judul="Belum ada kriteria" deskripsi="Tambahkan kriteria penilaian beserta bobotnya." /> : <EditorBobot kriteria={kriteria} bolehUbah={kelola} />}
    </>
  );
}
