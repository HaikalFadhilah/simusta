"use client";

import { useAksi } from "@/components/klien";
import { tombol } from "@/components/ui";
import { hapusPendaftarLalu } from "../actions";

export function TombolHapusDetail({ id, nama }: { id: number; nama: string }) {
  const [, aksi] = useAksi(hapusPendaftarLalu);
  return (
    <form action={aksi}>
      <input type="hidden" name="ids" value={id} />
      <button
        type="submit"
        className={tombol("danger", "md", "w-full")}
        onClick={(e) => {
          if (!confirm(`Hapus ${nama}? Penilaian dan dokumennya ikut terhapus.`)) e.preventDefault();
        }}
      >
        Hapus
      </button>
    </form>
  );
}
