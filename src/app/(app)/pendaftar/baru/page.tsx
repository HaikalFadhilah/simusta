import type { Metadata } from "next";
import { wajibIzin } from "@/lib/auth";
import { daftarKecamatan } from "@/lib/pendaftar";
import { periodeAktif } from "@/lib/seleksi";
import { Kartu, KepalaHalaman, Kosong, LinkTombol } from "@/components/ui";
import { FormPendaftar } from "../form-pendaftar";

export const metadata: Metadata = { title: "Tambah pendaftar" };

export default async function HalamanTambah() {
  await wajibIzin("pendaftar:kelola");
  const periode = await periodeAktif();
  if (!periode || periode.finalizedAt) {
    return (
      <Kosong
        judul={periode ? "Periode sudah difinalisasi" : "Belum ada periode aktif"}
        deskripsi="Pendaftar baru hanya bisa ditambahkan ke periode aktif yang belum difinalisasi."
        aksi={<LinkTombol href="/periode" varian="primary">Buka periode</LinkTombol>}
      />
    );
  }

  return (
    <>
      <KepalaHalaman kembali={{ href: "/pendaftar", label: "Pendaftar" }} judul="Tambah pendaftar" meta={`Masuk ke periode ${periode.nama}`} />
      <Kartu>
      <FormPendaftar
        batal="/pendaftar"
        kecamatan={await daftarKecamatan()}
        awal={{
          nik: "",
          noKk: "",
          nama: "",
          tempatLahir: "",
          tanggalLahir: "",
          jenisKelamin: "",
          noHp: "",
          alamat: "",
          kelurahan: "",
          kecamatan: "",
          kota: "Tangerang Selatan",
          asnaf: "",
          jumlahTanggungan: 0,
          penghasilan: 0,
          dokumen: {},
        }}
      />
      </Kartu>
    </>
  );
}
