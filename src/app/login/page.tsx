import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { penggunaSaatIni } from "@/lib/auth";
import { LogoMark } from "@/components/logo";
import { FormMasuk } from "./form-masuk";

export const metadata: Metadata = { title: "Masuk" };

export default async function HalamanMasuk() {
  if (await penggunaSaatIni()) redirect("/dashboard");

  return (
    <main className="grid min-h-dvh bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Kolom formulir */}
      <div className="flex flex-col px-6 py-8 sm:px-12 lg:px-16">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2.5" aria-label="SIMUSTA — beranda">
            <LogoMark className="h-9 w-auto" />
            <span className="text-[15px] font-semibold tracking-tight text-ink">SIMUSTA</span>
          </Link>
          <span className="h-8 w-px bg-line-strong" aria-hidden />
          <Image src="/landing/logo-baznas.png" alt="BAZNAS" width={278} height={210} className="h-10 w-auto" priority />
        </div>

        <div className="hero-masuk mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 py-16">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">Masuk ke SIMUSTA</h1>
            <p className="text-sm text-ink-3">Gunakan akun petugas yang telah terdaftar.</p>
          </div>
          <FormMasuk />
        </div>

        <div className="flex items-center justify-between gap-4 text-[13px] text-ink-4">
          <Link href="/" className="inline-flex items-center gap-1 hover:text-ink">
            <ChevronLeft className="size-4" aria-hidden /> Beranda
          </Link>
          <span>© 2026 SIMUSTA · BAZNAS</span>
        </div>
      </div>

      {/* Panel foto (desktop) */}
      <div className="hero-foto relative isolate hidden overflow-hidden bg-hutan lg:block">
        <Image
          src="/landing/penyaluran-bantuan.jpg"
          alt="Amil BAZNAS menyerahkan bantuan langsung ke rumah warga"
          fill
          sizes="55vw"
          priority
          className="-z-10 object-cover object-[60%_40%] saturate-[.82] contrast-[1.04]"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#00261a]/95 via-[#00261a]/45 to-[#00261a]/20" aria-hidden />
        <div className="hero-masuk flex h-full flex-col justify-end gap-4 p-14 text-white">
          <p className="text-[13px] font-semibold tracking-wide text-emas">Badan Amil Zakat Nasional</p>
          <p className="max-w-md text-[32px]/[1.2] font-semibold tracking-tight">Amanah, transparan, dan tepat sasaran.</p>
          <p className="max-w-sm text-[15px]/7 text-white/75">Sistem seleksi penerima manfaat BAZNAS.</p>
        </div>
      </div>
    </main>
  );
}
