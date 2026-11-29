"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import ExcelJS from "exceljs";
import { db } from "@/lib/db";
import { pastikanIzin } from "@/lib/auth";
import { catatLog } from "@/lib/audit";
import { GalatBisnis, galatUmum, galatZod, nilaiForm, teks, type HasilAksi } from "@/lib/aksi";
import { DOKUMEN_LABEL, parseTanggalInput } from "@/lib/format";
import { ASNAF, JENIS_DOKUMEN, KOLOM_IMPOR, normalisasiHp, skemaPendaftar } from "@/lib/pendaftar";
import { pastikanBelumFinal, periodeAktif } from "@/lib/seleksi";
import { adaFile, hapusDokumen, simpanDokumen, type FileTersimpan } from "@/lib/upload";

function bacaForm(fd: FormData) {
  return {
    nik: teks(fd, "nik").replace(/\D/g, ""),
    noKk: teks(fd, "noKk").replace(/\D/g, ""),
    nama: teks(fd, "nama").replace(/\s+/g, " "),
    tempatLahir: teks(fd, "tempatLahir"),
    tanggalLahir: teks(fd, "tanggalLahir"),
    jenisKelamin: teks(fd, "jenisKelamin"),
    noHp: normalisasiHp(teks(fd, "noHp")),
    alamat: teks(fd, "alamat"),
    kelurahan: teks(fd, "kelurahan"),
    kecamatan: teks(fd, "kecamatan"),
    kota: teks(fd, "kota"),
    asnaf: teks(fd, "asnaf"),
    jumlahTanggungan: teks(fd, "jumlahTanggungan"),
    penghasilan: teks(fd, "penghasilan").replace(/\D/g, ""),
  };
}

export async function simpanPendaftar(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  const tersimpan: FileTersimpan[] = [];
  let tujuan: string;
  try {
    const user = await pastikanIzin("pendaftar:kelola");
    const id = Number(fd.get("id")) || null;

    const hasil = skemaPendaftar.safeParse(bacaForm(fd));
    if (!hasil.success) return galatZod(hasil.error, fd);
    const d = hasil.data;

    const lama = id ? await db.pendaftar.findUnique({ where: { id }, include: { periode: true, dokumen: true } }) : null;
    if (id && !lama) throw new GalatBisnis("Pendaftar tidak ditemukan.");
    const periode = lama?.periode ?? (await periodeAktif());
    if (!periode) throw new GalatBisnis("Belum ada periode aktif. Aktifkan periode dulu.");
    pastikanBelumFinal(periode);

    const kembar = await db.pendaftar.findFirst({ where: { periodeId: periode.id, nik: d.nik, ...(id ? { NOT: { id } } : {}) } });
    if (kembar) return { ok: false, pesan: "Periksa kembali isian yang ditandai.", galat: { nik: `NIK ini sudah terdaftar di periode ${periode.nama}.` }, nilai: nilaiForm(fd) };

    // Validasi & simpan file dulu; kalau DB gagal, file dihapus lagi.
    const dok: { jenis: (typeof JENIS_DOKUMEN)[number]; file: FileTersimpan }[] = [];
    for (const jenis of JENIS_DOKUMEN) {
      const f = fd.get(`dok_${jenis}`);
      if (adaFile(f)) {
        try {
          const s = await simpanDokumen(f, DOKUMEN_LABEL[jenis]);
          tersimpan.push(s);
          dok.push({ jenis, file: s });
        } catch (e) {
          if (e instanceof GalatBisnis) return { ok: false, pesan: "Periksa kembali dokumen yang diunggah.", galat: { [`dok_${jenis}`]: e.message }, nilai: nilaiForm(fd) };
          throw e;
        }
      }
    }

    const data = {
      ...d,
      noHp: d.noHp ?? null,
      tanggalLahir: parseTanggalInput(d.tanggalLahir),
    };

    const kunciLama: string[] = [];
    const simpan = await db.$transaction(async (tx) => {
      const row = id
        ? await tx.pendaftar.update({ where: { id }, data })
        : await tx.pendaftar.create({ data: { ...data, periodeId: periode.id, createdById: user.id } });

      for (const { jenis, file } of dok) {
        const ada = lama?.dokumen.find((x) => x.jenis === jenis);
        if (ada) kunciLama.push(ada.storageKey);
        await tx.dokumen.upsert({
          where: { pendaftarId_jenis: { pendaftarId: row.id, jenis } },
          create: { pendaftarId: row.id, jenis, ...file, status: "MENUNGGU" },
          update: { ...file, status: "MENUNGGU" },
        });
      }
      await catatLog(
        {
          userId: user.id,
          kategori: "PENDAFTAR",
          deskripsi: id ? `mengubah data pendaftar ${d.nama}` : `menambah pendaftar ${d.nama} ke periode ${periode.nama}`,
          entitas: "pendaftar",
          entitasId: row.id,
          detail: dok.length ? { dokumen: dok.map((x) => x.jenis) } : undefined,
        },
        tx,
      );
      return row;
    });
    for (const k of kunciLama) await hapusDokumen(k);
    revalidatePath("/", "layout");
    tujuan = `/pendaftar/${simpan.id}?pesan=pendaftar-disimpan`;
  } catch (e) {
    for (const f of tersimpan) await hapusDokumen(f.storageKey);
    return galatUmum(e, fd);
  }
  redirect(tujuan);
}

export async function hapusPendaftar(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const user = await pastikanIzin("pendaftar:kelola");
    const ids = String(fd.get("ids") ?? "")
      .split(",")
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0);
    if (ids.length === 0) return { ok: false, pesan: "Tidak ada pendaftar yang dipilih." };

    const daftar = await db.pendaftar.findMany({ where: { id: { in: ids } }, include: { periode: true, dokumen: true } });
    for (const p of daftar) pastikanBelumFinal(p.periode);

    await db.$transaction(async (tx) => {
      await tx.pendaftar.deleteMany({ where: { id: { in: daftar.map((p) => p.id) } } });
      await catatLog(
        {
          userId: user.id,
          kategori: "PENDAFTAR",
          deskripsi: daftar.length === 1 ? `menghapus pendaftar ${daftar[0].nama}` : `menghapus ${daftar.length} pendaftar`,
          detail: { nama: daftar.map((p) => p.nama) },
        },
        tx,
      );
    });
    for (const p of daftar) for (const d of p.dokumen) await hapusDokumen(d.storageKey);
    revalidatePath("/", "layout");
    return { ok: true, pesan: daftar.length === 1 ? "Pendaftar dihapus." : `${daftar.length} pendaftar dihapus.` };
  } catch (e) {
    return galatUmum(e, fd);
  }
}

export async function hapusPendaftarLalu(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  const hasil = await hapusPendaftar(_, fd);
  if (!hasil.ok) return hasil;
  redirect("/pendaftar?pesan=pendaftar-dihapus");
}

export async function unggahDokumen(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  let simpan: FileTersimpan | null = null;
  try {
    const user = await pastikanIzin("pendaftar:kelola");
    const pendaftarId = Number(fd.get("pendaftarId"));
    const jenis = teks(fd, "jenis") as (typeof JENIS_DOKUMEN)[number];
    if (!JENIS_DOKUMEN.includes(jenis)) throw new GalatBisnis("Jenis dokumen tidak valid.");
    const f = fd.get("file");
    if (!adaFile(f)) return { ok: false, pesan: "Pilih file terlebih dulu." };

    const p = await db.pendaftar.findUnique({ where: { id: pendaftarId }, include: { periode: true, dokumen: true } });
    if (!p) throw new GalatBisnis("Pendaftar tidak ditemukan.");
    pastikanBelumFinal(p.periode);

    simpan = await simpanDokumen(f, DOKUMEN_LABEL[jenis]);
    const lama = p.dokumen.find((d) => d.jenis === jenis);
    await db.dokumen.upsert({
      where: { pendaftarId_jenis: { pendaftarId, jenis } },
      create: { pendaftarId, jenis, ...simpan, status: "MENUNGGU" },
      update: { ...simpan, status: "MENUNGGU" },
    });
    simpan = null;
    if (lama) await hapusDokumen(lama.storageKey);
    await catatLog({ userId: user.id, kategori: "PENDAFTAR", deskripsi: `mengunggah ${DOKUMEN_LABEL[jenis]} untuk ${p.nama}`, entitas: "pendaftar", entitasId: p.id });
    revalidatePath(`/pendaftar/${pendaftarId}`);
    return { ok: true, pesan: `${DOKUMEN_LABEL[jenis]} terunggah.` };
  } catch (e) {
    if (simpan) await hapusDokumen(simpan.storageKey);
    return galatUmum(e, fd);
  }
}

export async function ubahStatusDokumen(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const user = await pastikanIzin("pendaftar:kelola");
    const id = Number(fd.get("id"));
    const status = teks(fd, "status");
    if (!["MENUNGGU", "TERVERIFIKASI", "PERLU_DICEK"].includes(status)) throw new GalatBisnis("Status tidak valid.");
    const d = await db.dokumen.findUnique({ where: { id }, include: { pendaftar: true } });
    if (!d) throw new GalatBisnis("Dokumen tidak ditemukan.");
    await db.dokumen.update({ where: { id }, data: { status: status as "MENUNGGU" | "TERVERIFIKASI" | "PERLU_DICEK" } });
    await catatLog({
      userId: user.id,
      kategori: "PENDAFTAR",
      deskripsi: `menandai ${DOKUMEN_LABEL[d.jenis]} ${d.pendaftar.nama} sebagai ${status === "TERVERIFIKASI" ? "terverifikasi" : status === "PERLU_DICEK" ? "perlu dicek" : "menunggu"}`,
      entitas: "pendaftar",
      entitasId: d.pendaftarId,
    });
    revalidatePath(`/pendaftar/${d.pendaftarId}`);
    return { ok: true, pesan: "Status dokumen diperbarui." };
  } catch (e) {
    return galatUmum(e, fd);
  }
}

// ── Impor Excel ───────────────────────────────────────

function nilaiSel(v: ExcelJS.CellValue): string {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object" && "text" in v) return String(v.text);
  if (typeof v === "object" && "result" in v) return String(v.result ?? "");
  return String(v).trim();
}

export async function imporExcel(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const user = await pastikanIzin("pendaftar:kelola");
    const periode = await periodeAktif();
    if (!periode) throw new GalatBisnis("Belum ada periode aktif.");
    pastikanBelumFinal(periode);

    const f = fd.get("file");
    if (!adaFile(f)) return { ok: false, pesan: "Pilih file Excel (.xlsx) terlebih dulu." };
    if (f.size > 5 * 1024 * 1024) return { ok: false, pesan: "File melebihi 5 MB." };
    const buf = Buffer.from(await f.arrayBuffer());
    if (buf.subarray(0, 2).toString("latin1") !== "PK") return { ok: false, pesan: "File harus berformat .xlsx." };

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as unknown as ArrayBuffer);
    const ws = wb.worksheets[0];
    if (!ws) return { ok: false, pesan: "Sheet pertama kosong." };

    const galat: string[] = [];
    const baris: ReturnType<typeof skemaPendaftar.parse>[] = [];
    const nikDiFile = new Set<string>();

    ws.eachRow((row, n) => {
      if (n === 1) return; // header
      const v = (i: number) => nilaiSel(row.getCell(i + 1).value);
      if (KOLOM_IMPOR.every((_, i) => !v(i))) return; // baris kosong
      const asnafMentah = v(11).toUpperCase().replace(/\s+/g, "_");
      const hasil = skemaPendaftar.safeParse({
        nik: v(0).replace(/\D/g, ""),
        noKk: v(1).replace(/\D/g, ""),
        nama: v(2),
        tempatLahir: v(3),
        tanggalLahir: v(4),
        jenisKelamin: v(5).toUpperCase(),
        noHp: normalisasiHp(v(6)),
        alamat: v(7),
        kelurahan: v(8),
        kecamatan: v(9),
        kota: v(10) || "Tangerang Selatan",
        asnaf: (ASNAF as readonly string[]).includes(asnafMentah) ? asnafMentah : v(11),
        jumlahTanggungan: v(12),
        penghasilan: v(13).replace(/\D/g, ""),
      });
      if (!hasil.success) {
        galat.push(`Baris ${n}: ${hasil.error.issues[0].message}`);
        return;
      }
      if (nikDiFile.has(hasil.data.nik)) {
        galat.push(`Baris ${n}: NIK ${hasil.data.nik} muncul dua kali di file.`);
        return;
      }
      nikDiFile.add(hasil.data.nik);
      baris.push(hasil.data);
    });

    if (baris.length === 0 && galat.length === 0) return { ok: false, pesan: "Tidak ada baris data di file." };
    const sudahAda = await db.pendaftar.findMany({ where: { periodeId: periode.id, nik: { in: baris.map((b) => b.nik) } }, select: { nik: true } });
    for (const s of sudahAda) galat.push(`NIK ${s.nik} sudah terdaftar di periode ini.`);
    if (galat.length > 0) {
      return { ok: false, pesan: `${galat.length} masalah ditemukan. Tidak ada data yang diimpor. ${galat.slice(0, 5).join(" · ")}${galat.length > 5 ? " · …" : ""}` };
    }

    await db.$transaction(async (tx) => {
      await tx.pendaftar.createMany({
        data: baris.map((b) => ({ ...b, noHp: b.noHp ?? null, tanggalLahir: parseTanggalInput(b.tanggalLahir), periodeId: periode.id, createdById: user.id })),
      });
      await catatLog({ userId: user.id, kategori: "PENDAFTAR", deskripsi: `mengimpor ${baris.length} pendaftar dari Excel ke periode ${periode.nama}` }, tx);
    });
    revalidatePath("/", "layout");
    return { ok: true, pesan: `${baris.length} pendaftar berhasil diimpor.` };
  } catch (e) {
    return galatUmum(e, fd);
  }
}
