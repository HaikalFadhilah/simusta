/**
 * Data contoh untuk demo & pengujian. Semua orang di sini fiktif.
 * Jalankan: npm run db:seed   (menghapus data lama!)
 */
import { randomBytes } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaClient, type Asnaf, type JenisKelamin } from "@prisma/client";
import { jalankanPerhitungan } from "../src/lib/seleksi";

const db = new PrismaClient();

// PRNG deterministik supaya data seed selalu sama.
let benih = 20261128;
function acak() {
  benih = (benih * 1664525 + 1013904223) % 4294967296;
  return benih / 4294967296;
}
const pilih = <T,>(a: readonly T[]) => a[Math.floor(acak() * a.length)];
const antara = (min: number, max: number) => Math.floor(acak() * (max - min + 1)) + min;

const NAMA_P = ["Siti Aminah", "Nur Hasanah", "Lilis Suryani", "Wulan Sari", "Euis Komalasari", "Dewi Lestari", "Rini Handayani", "Sri Mulyani", "Yuyun Yuningsih", "Ani Rohani", "Imas Masitoh", "Tuti Alawiyah", "Neneng Hasanah", "Fatimah Azzahra", "Sumiati", "Rohayati", "Kokom Komariah", "Iis Aisyah", "Mursidah", "Nurlela", "Ratna Sari", "Ijah Khodijah", "Halimah", "Maryam", "Juhaeni", "Sukaesih", "Elis Nurhayati", "Atikah", "Nining Kurniasih", "Popon Rosmiati"];
const NAMA_L = ["Dedi Kurniawan", "Rahmat Hidayat", "Agus Salim", "Bambang Prasetyo", "Yusuf Maulana", "Asep Saepudin", "Ujang Supriatna", "Endang Suherman", "Dadang Hermawan", "Ahmad Fauzan", "Mulyadi", "Sarifudin", "Jajang Nurjaman", "Hendra Gunawan", "Supriyadi", "Komarudin", "Wawan Setiawan", "Iwan Ridwan", "Nanang Kosim", "Cecep Rahmat", "Rudi Hartono", "Suryana", "Tatang Sutisna", "Odih Supardi", "Encep Sobari", "Maman Abdurahman", "Usep Saefullah", "Dodi Irawan", "Engkos Kosasih", "Udin Samsudin"];

const WILAYAH: [string, string[]][] = [
  ["Pamulang", ["Pamulang Barat", "Pamulang Timur", "Benda Baru", "Pondok Benda", "Kedaung", "Bambu Apus"]],
  ["Ciputat", ["Cipayung", "Sawah Lama", "Serua", "Jombang"]],
  ["Serpong", ["Ciater", "Rawa Buntu", "Lengkong Gudang"]],
  ["Serpong Utara", ["Jelupang", "Pakualam", "Pondok Jagung"]],
  ["Setu", ["Babakan", "Kademangan"]],
];
const JALAN = ["Jl. Kemiri Raya", "Jl. Siliwangi", "Gg. Masjid", "Jl. Pajajaran", "Jl. Raya Puspiptek", "Gg. Melati", "Jl. Merpati", "Jl. Kenanga"];
const ASNAF_BOBOT: Asnaf[] = ["FAKIR", "FAKIR", "FAKIR", "MISKIN", "MISKIN", "MISKIN", "GHARIMIN", "IBNU_SABIL", "MUALAF", "FISABILILLAH"];

const PDF_CONTOH = Buffer.from("%PDF-1.4\n% dokumen contoh (seed)\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");

function kategoriPenghasilan(rp: number) {
  if (rp < 1_000_000) return 1;
  if (rp <= 2_000_000) return 2;
  if (rp <= 3_000_000) return 3;
  if (rp <= 4_000_000) return 4;
  return 5;
}
function kategoriTanggungan(n: number) {
  if (n <= 1) return 1;
  if (n === 2) return 2;
  if (n === 3) return 3;
  if (n <= 5) return 4;
  return 5;
}

async function main() {
  console.log("Menghapus data lama…");
  await db.auditLog.deleteMany();
  await db.riwayatLaporan.deleteMany();
  await db.hasilSeleksi.deleteMany();
  await db.perhitungan.deleteMany();
  await db.penilaian.deleteMany();
  await db.dokumen.deleteMany();
  await db.pendaftar.deleteMany();
  await db.subKriteria.deleteMany();
  await db.kriteria.deleteMany();
  await db.periode.deleteMany();
  await db.user.deleteMany();

  console.log("Akun…");
  const akun = [
    { nama: "Rina Marlina", email: "admin@simusta.id", sandi: "Admin#2026", role: "ADMIN" as const },
    { nama: "Ahmad Fauzi", email: "amil@simusta.id", sandi: "Amil#2026", role: "AMIL" as const },
    { nama: "H. Sulaiman", email: "pimpinan@simusta.id", sandi: "Pimpinan#2026", role: "PIMPINAN" as const },
    { nama: "Nadia Hapsari", email: "nadia@simusta.id", sandi: "Amil#2026", role: "AMIL" as const },
  ];
  const user: Record<string, number> = {};
  for (const a of akun) {
    const u = await db.user.create({
      data: { nama: a.nama, email: a.email, role: a.role, passwordHash: await bcrypt.hash(a.sandi, 10) },
    });
    user[a.role === "AMIL" && user.AMIL ? "AMIL2" : a.role] = u.id;
  }

  console.log("Kriteria & sub-kriteria…");
  const daftarKriteria = [
    {
      kode: "C1", nama: "Penghasilan per bulan", bobot: 30, jenis: "COST" as const,
      keterangan: "Total pendapatan tetap dan tidak tetap rumah tangga",
      skala: ["< Rp 1.000.000", "Rp 1.000.000 – 2.000.000", "Rp 2.000.001 – 3.000.000", "Rp 3.000.001 – 4.000.000", "> Rp 4.000.000"],
    },
    {
      kode: "C2", nama: "Jumlah tanggungan", bobot: 25, jenis: "BENEFIT" as const,
      keterangan: "Anggota keluarga yang ditanggung kepala keluarga",
      skala: ["0–1 orang", "2 orang", "3 orang", "4–5 orang", "> 5 orang"],
    },
    {
      kode: "C3", nama: "Status tempat tinggal", bobot: 20, jenis: "BENEFIT" as const,
      keterangan: "Kepemilikan dan kelayakan hunian",
      skala: ["Milik sendiri, layak", "Milik sendiri, tidak layak", "Menumpang keluarga", "Sewa / kontrak", "Tidak punya tempat tinggal tetap"],
    },
    {
      kode: "C4", nama: "Pekerjaan kepala keluarga", bobot: 15, jenis: "BENEFIT" as const,
      keterangan: "Stabilitas pekerjaan utama kepala keluarga",
      skala: ["Pegawai tetap", "Wiraswasta", "Buruh / karyawan kontrak", "Pekerja serabutan", "Tidak bekerja"],
    },
    {
      kode: "C5", nama: "Kondisi kesehatan/disabilitas", bobot: 10, jenis: "BENEFIT" as const,
      keterangan: "Anggota keluarga dengan disabilitas atau sakit kronis",
      skala: ["Sehat", "Sakit ringan", "Lansia", "Sakit kronis", "Disabilitas"],
    },
  ];
  const kriteria: { id: number; kode: string; sub: { id: number; nilai: number }[] }[] = [];
  for (const [i, k] of daftarKriteria.entries()) {
    const row = await db.kriteria.create({
      data: {
        kode: k.kode, nama: k.nama, bobot: k.bobot, jenis: k.jenis, keterangan: k.keterangan, urutan: i + 1,
        subKriteria: { create: k.skala.map((s, j) => ({ keterangan: s, nilai: j + 1 })) },
      },
      include: { subKriteria: true },
    });
    kriteria.push({ id: row.id, kode: row.kode, sub: row.subKriteria.map((s) => ({ id: s.id, nilai: s.nilai })) });
  }
  const subUntuk = (kode: string, nilai: number) => kriteria.find((k) => k.kode === kode)!.sub.find((s) => s.nilai === nilai)!.id;

  console.log("Periode…");
  const lalu = await db.periode.create({
    data: { nama: "Idul Adha 1447 H", tanggalMulai: new Date("2026-05-10T00:00:00Z"), tanggalSelesai: new Date("2026-06-20T00:00:00Z"), kuota: 12, status: "AKTIF" },
  });
  const draft = await db.periode.create({
    data: { nama: "Awal Tahun 2027", tanggalMulai: new Date("2027-01-02T00:00:00Z"), tanggalSelesai: new Date("2027-01-20T00:00:00Z"), kuota: 30, status: "DRAFT", catatan: "Sasaran: keluarga dengan anak usia sekolah." },
  });

  // File dokumen lama ikut dihapus supaya tidak ada berkas yatim.
  await rm(path.join(process.cwd(), "storage", "dokumen"), { recursive: true, force: true });
  await mkdir(path.join(process.cwd(), "storage", "dokumen"), { recursive: true });

  async function buatPendaftar(periodeId: number, jumlah: number, opsi: { belumLengkap: number; tanpaKk: number; hariBaru: number }) {
    const dipakai = new Set<string>();
    for (let i = 0; i < jumlah; i++) {
      const perempuan = acak() < 0.55;
      let nama = pilih(perempuan ? NAMA_P : NAMA_L);
      while (dipakai.has(nama)) nama = pilih(perempuan ? NAMA_P : NAMA_L);
      dipakai.add(nama);

      const [kecamatan, kels] = pilih(WILAYAH);
      const kelurahan = pilih(kels);
      const tanggungan = antara(1, 7);
      const penghasilan = Math.round((acak() < 0.6 ? antara(300, 1900) : antara(1900, 4800)) / 50) * 50_000;
      const nik = `3674${String(antara(1, 7)).padStart(2, "0")}${String(antara(1, 28)).padStart(2, "0")}${String(antara(1, 12)).padStart(2, "0")}${antara(60, 99)}${String(i + 1).padStart(4, "0")}`;

      const dibuat = new Date(Date.now() - (i < opsi.hariBaru ? antara(0, 6) : antara(8, 40)) * 86400000);
      const p = await db.pendaftar.create({
        data: {
          periodeId,
          nik,
          noKk: `3674${String(antara(10, 99))}${String(antara(1000000000, 9999999999)).slice(0, 10)}`,
          nama,
          tempatLahir: pilih(["Tangerang", "Jakarta", "Bogor", "Serang", "Lebak", "Cianjur"]),
          tanggalLahir: new Date(`${antara(1955, 1998)}-${String(antara(1, 12)).padStart(2, "0")}-${String(antara(1, 28)).padStart(2, "0")}T00:00:00Z`),
          jenisKelamin: (perempuan ? "P" : "L") as JenisKelamin,
          noHp: `8${antara(11, 99)}${antara(10000000, 99999999)}`,
          alamat: `${pilih(JALAN)} No. ${antara(1, 120)}, RT ${String(antara(1, 9)).padStart(3, "0")}/RW ${String(antara(1, 12)).padStart(3, "0")}`,
          kelurahan,
          kecamatan,
          kota: "Tangerang Selatan",
          asnaf: pilih(ASNAF_BOBOT),
          jumlahTanggungan: tanggungan,
          penghasilan,
          createdById: user.AMIL,
          createdAt: dibuat,
        },
      });

      // Penilaian: C1 & C2 diturunkan dari data asli; sisanya hasil survei (acak).
      const nilai: Record<string, number> = {
        C1: kategoriPenghasilan(penghasilan),
        C2: kategoriTanggungan(tanggungan),
        C3: antara(1, 5),
        C4: penghasilan < 1_000_000 ? antara(3, 5) : antara(1, 4),
        C5: pilih([1, 1, 2, 3, 4, 5]),
      };
      const kodeDinilai = i >= jumlah - opsi.belumLengkap ? ["C1", "C2", "C3"].slice(0, antara(1, 3)) : ["C1", "C2", "C3", "C4", "C5"];
      await db.penilaian.createMany({
        data: kodeDinilai.map((kode) => ({
          pendaftarId: p.id,
          kriteriaId: kriteria.find((k) => k.kode === kode)!.id,
          subKriteriaId: subUntuk(kode, nilai[kode]),
          updatedById: user.AMIL,
        })),
      });

      // Dokumen contoh (file PDF kecil). Beberapa sengaja belum unggah KK.
      const jenisDok = i < opsi.tanpaKk ? (["KTP", "SKTM"] as const) : (["KTP", "KK", "SKTM"] as const);
      for (const jenis of jenisDok) {
        const key = `${randomBytes(16).toString("hex")}.pdf`;
        await writeFile(path.join(process.cwd(), "storage", "dokumen", key), PDF_CONTOH);
        await db.dokumen.create({
          data: {
            pendaftarId: p.id,
            jenis,
            namaFile: `${jenis.toLowerCase()}_${nama.toLowerCase().replace(/[^a-z]+/g, "_")}.pdf`,
            storageKey: key,
            mime: "application/pdf",
            ukuran: PDF_CONTOH.length,
            status: jenis === "SKTM" && acak() < 0.2 ? "PERLU_DICEK" : "TERVERIFIKASI",
          },
        });
      }
    }
  }

  console.log("Pendaftar periode lalu…");
  await buatPendaftar(lalu.id, 30, { belumLengkap: 0, tanpaKk: 0, hariBaru: 0 });
  await jalankanPerhitungan(lalu.id, user.AMIL);
  await db.periode.update({ where: { id: lalu.id }, data: { status: "SELESAI", finalizedAt: new Date("2026-06-18T09:00:00Z"), finalizedById: user.PIMPINAN } });

  console.log("Periode aktif + pendaftar…");
  const aktif = await db.periode.create({
    data: { nama: "Ramadan 1448 H", tanggalMulai: new Date("2027-02-01T00:00:00Z"), tanggalSelesai: new Date("2027-03-15T00:00:00Z"), kuota: 15, status: "AKTIF", catatan: "Bantuan sembako dan biaya hidup menjelang Ramadan." },
  });
  await buatPendaftar(aktif.id, 48, { belumLengkap: 6, tanpaKk: 3, hariBaru: 9 });
  await jalankanPerhitungan(aktif.id, user.AMIL);

  await db.auditLog.createMany({
    data: [
      { userId: user.ADMIN, kategori: "PERIODE", deskripsi: `membuat periode ${draft.nama}`, entitas: "periode", entitasId: draft.id },
      { userId: user.ADMIN, kategori: "KRITERIA", deskripsi: "menetapkan bobot awal C1–C5 (30/25/20/15/10)", detail: { C1: 30, C2: 25, C3: 20, C4: 15, C5: 10 } },
    ],
  });

  const ringkas = await db.pendaftar.count();
  console.log(`Selesai. ${ringkas} pendaftar.`);
  console.log("Akun demo:");
  for (const a of akun.slice(0, 3)) console.log(`  ${a.role.padEnd(9)} ${a.email}  /  ${a.sandi}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
