import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { wajibIzin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatUkuran, keTanggalInput } from "@/lib/format";
import { Kartu, KepalaHalaman, Kosong, LinkTombol } from "@/components/ui";
import { FormPendaftar } from "../../form-pendaftar";
import { daftarKecamatan } from "@/lib/pendaftar";

export const metadata: Metadata = { title: "Ubah pendaftar" };

export default async function HalamanUbah({ params }: { params: Promise<{ id: string }> }) {
  await wajibIzin("pendaftar:kelola");
  const { id } = await params;
  const p = await db.pendaftar.findUnique({ where: { id: Number(id) || 0 }, include: { periode: true, dokumen: true } });
  if (!p) notFound();

  if (p.periode.finalizedAt || p.periode.status === "SELESAI") {
    return (
      <Kosong judul="Data terkunci" deskripsi={`Hasil periode ${p.periode.nama} sudah difinalisasi, data pendaftar tidak bisa diubah.`} aksi={<LinkTombol href={`/pendaftar/${p.id}`}>Kembali ke detail</LinkTombol>} />
    );
  }

  return (
    <>
      <KepalaHalaman kembali={{ href: `/pendaftar/${p.id}`, label: p.nama }} judul="Ubah data pendaftar" />
      <Kartu>
      <FormPendaftar
        batal={`/pendaftar/${p.id}`}
        kecamatan={await daftarKecamatan()}
        awal={{
          id: p.id,
          nik: p.nik,
          noKk: p.noKk,
          nama: p.nama,
          tempatLahir: p.tempatLahir,
          tanggalLahir: keTanggalInput(p.tanggalLahir),
          jenisKelamin: p.jenisKelamin,
          noHp: p.noHp ?? "",
          alamat: p.alamat,
          kelurahan: p.kelurahan,
          kecamatan: p.kecamatan,
          kota: p.kota,
          asnaf: p.asnaf,
          jumlahTanggungan: p.jumlahTanggungan,
          penghasilan: p.penghasilan,
          dokumen: Object.fromEntries(p.dokumen.map((d) => [d.jenis, { nama: d.namaFile, ukuran: formatUkuran(d.ukuran) }])),
        }}
      />
      </Kartu>
    </>
  );
}
