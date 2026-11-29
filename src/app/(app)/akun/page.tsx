import type { Metadata } from "next";
import { wajibMasuk } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/format";
import { BarisDeskripsi, DaftarDeskripsi, Kartu, KepalaHalaman } from "@/components/ui";
import { FormSandi } from "./form-sandi";

export const metadata: Metadata = { title: "Akun" };

export default async function HalamanAkun() {
  const user = await wajibMasuk();
  return (
    <>
      <KepalaHalaman judul="Akun" />
      <Kartu id="profil" judul="Profil">
        <DaftarDeskripsi>
          <BarisDeskripsi label="Nama"><span className="font-medium">{user.nama}</span></BarisDeskripsi>
          <BarisDeskripsi label="Email">{user.email}</BarisDeskripsi>
          <BarisDeskripsi label="Peran">{ROLE_LABEL[user.role]}</BarisDeskripsi>
        </DaftarDeskripsi>
      </Kartu>
      <Kartu id="sandi" judul="Ubah kata sandi" deskripsi="Semua sesi lain akan keluar setelah kata sandi diganti." className="max-w-xl">
        <FormSandi />
      </Kartu>
    </>
  );
}
