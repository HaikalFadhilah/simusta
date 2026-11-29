# SIMUSTA — Sistem Informasi Seleksi Mustahik BAZNAS (Metode SAW)

Sistem seleksi penerima bantuan sosial berbasis web dengan metode **Simple Additive Weighting (SAW)**, studi kasus BAZNAS.
Tugas mata kuliah Rekayasa Perangkat Lunak. Semua data contoh di aplikasi ini fiktif.

## Fitur

| Modul | Isi |
|---|---|
| Login & peran | Admin, Amil, Pimpinan. Hak akses dicek di server pada setiap aksi, bukan hanya disembunyikan di UI |
| Dashboard | KPI, sebaran skor V, komposisi asnaf, 10 peringkat teratas, daftar "perlu tindakan" |
| Periode seleksi | CRUD periode, kuota penerima, satu periode aktif, tahapan Pendaftaran → Penilaian → Perhitungan → Finalisasi |
| Kriteria & bobot | CRUD kriteria (benefit/cost), edit bobot langsung, validasi total 100% |
| Sub-kriteria | Skala nilai per kriteria; skala yang sudah dipakai tidak bisa dihapus |
| Data pendaftar | CRUD, filter/cari/paginasi, unggah KTP/KK/SKTM, impor & ekspor Excel, hapus massal |
| Penilaian | Matriks nilai semua pendaftar × kriteria, simpan sekaligus |
| Perhitungan SAW | Langkah lengkap: matriks X → normalisasi R → nilai V → peringkat, bisa disalin/diekspor |
| Hasil seleksi | Ranking, garis batas kuota, perubahan peringkat, ubah status manual (wajib alasan), finalisasi oleh Pimpinan |
| Laporan | Rekap, daftar penerima, detail perhitungan, data pendaftar. Format Excel atau cetak/PDF |
| Pengguna | Tambah akun, ubah peran, atur ulang kata sandi, nonaktifkan |
| Log aktivitas | Jejak semua perubahan untuk audit |

Tampilan responsif: sidebar penuh (≥1280px) → rail ikon (tablet) → drawer (HP). Tabel daftar berubah jadi kartu di HP.

## Teknologi

Next.js 16 (App Router, server actions) · React 19 · TypeScript · Prisma 6 · MySQL 8 · Tailwind CSS v4 · ExcelJS · Vitest.
Desain mengikuti [`docs/design/DESIGN.md`](docs/design/DESIGN.md).

## Menjalankan

Prasyarat: Node.js 20+ dan MySQL 8.

```bash
npm install
cp .env.example .env          # isi DATABASE_URL, SHADOW_DATABASE_URL, SESSION_SECRET
npx prisma migrate deploy     # buat tabel
npm run db:seed               # data contoh (MENGHAPUS data lama)
npm run dev                   # http://localhost:3000
```

Buat database & user MySQL lebih dulu, contoh:

```sql
CREATE DATABASE baznas_saw CHARACTER SET utf8mb4;
CREATE DATABASE baznas_saw_shadow;
CREATE USER 'baznas'@'localhost' IDENTIFIED BY 'ganti-kata-sandi';
GRANT ALL ON baznas_saw.* TO 'baznas'@'localhost';
GRANT ALL ON baznas_saw_shadow.* TO 'baznas'@'localhost';
```

`SESSION_SECRET` minimal 32 karakter acak:
`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

### Akun demo (dari seed)

| Peran | Email | Kata sandi |
|---|---|---|
| Admin | admin@simusta.id | Admin#2026 |
| Amil | amil@simusta.id | Amil#2026 |
| Pimpinan | pimpinan@simusta.id | Pimpinan#2026 |

Ganti kata sandi ini kalau aplikasi dipasang di luar komputer sendiri.

### Perintah lain

```bash
npm test            # unit test mesin SAW
npm run typecheck   # cek tipe TypeScript
npm run build       # build produksi
npm start           # jalankan hasil build
```

## Alur pemakaian

1. **Admin** membuat periode dan mengaktifkannya, lalu memeriksa kriteria, bobot, dan sub-kriteria.
2. **Amil** menambah pendaftar (manual atau impor Excel), mengunggah dokumen, lalu mengisi penilaian.
3. **Amil** menjalankan perhitungan SAW. Pendaftar yang nilainya belum lengkap tidak ikut dihitung.
4. **Pimpinan** memeriksa hasil. Bila perlu, status bisa diubah manual dengan alasan yang tercatat.
5. **Pimpinan** memfinalisasi hasil. Data periode itu terkunci, lalu laporan dicetak.

Finalisasi ditolak jika ada perubahan data (kriteria, skala, penilaian, pendaftar) setelah perhitungan terakhir, supaya yang dikunci selalu hasil yang terbaru.

## Metode SAW

1. **Matriks keputusan X**: nilai sub-kriteria tiap alternatif.
2. **Normalisasi R**
   - Benefit: `r = x / max(x)`
   - Cost: `r = min(x) / x`
3. **Nilai preferensi**: `V = Σ wⱼ · rᵢⱼ`, dengan `wⱼ = bobotⱼ / Σ bobot`.
4. **Peringkat** dari V terbesar. Peringkat 1 sampai kuota otomatis lolos.

Bila skor V sama persis, pemecah seri adalah kontribusi `w·r` pada kriteria berbobot terbesar, lalu kriteria berikutnya.

### Contoh hitungan manual (sama dengan unit test `src/lib/saw.test.ts`)

Bobot C1–C5 = 30, 25, 20, 15, 10 (C1 cost, sisanya benefit).

| | C1 | C2 | C3 | C4 | C5 |
|---|---|---|---|---|---|
| A1 | 1 | 4 | 4 | 4 | 5 |
| A2 | 2 | 5 | 3 | 5 | 4 |
| A3 | 1 | 5 | 5 | 4 | 4 |
| min / max | 1 / 2 | 4 / 5 | 3 / 5 | 4 / 5 | 4 / 5 |

- A1: r = (1/1, 4/5, 4/5, 4/5, 5/5) = (1; 0,8; 0,8; 0,8; 1) → V = 0,3 + 0,2 + 0,16 + 0,12 + 0,1 = **0,88**
- A2: r = (1/2, 5/5, 3/5, 5/5, 4/5) = (0,5; 1; 0,6; 1; 0,8) → V = 0,15 + 0,25 + 0,12 + 0,15 + 0,08 = **0,75**
- A3: r = (1, 1, 1, 0,8, 0,8) → V = 0,3 + 0,25 + 0,2 + 0,12 + 0,08 = **0,95**

Peringkat: A3 (0,95) → A1 (0,88) → A2 (0,75).

## Keamanan

- Kata sandi di-hash bcrypt. Sesi berupa cookie httpOnly yang ditandatangani HMAC. Sesi otomatis tidak berlaku setelah kata sandi diganti atau akun dinonaktifkan.
- Setiap server action dan route API memeriksa sesi + peran.
- Percobaan login dibatasi 5 kali gagal per 15 menit (per email + IP).
- File unggahan dicek dari isinya (bukan ekstensi), maks 2 MB, disimpan dengan nama acak di `storage/` (di luar folder publik), dan hanya bisa dibuka pengguna yang login.
- NIK disamarkan di daftar dan laporan. NIK lengkap hanya tampil untuk Admin di halaman detail.
- Hasil perhitungan disimpan sebagai snapshot (bobot, X, R, V), jadi hasil lama tetap bisa diaudit walau kriteria diubah kemudian.

## Struktur

```
prisma/            skema, migrasi, seed
src/lib/saw.ts     mesin SAW (fungsi murni + unit test)
src/lib/seleksi.ts menjalankan SAW ke database, periode aktif, dsb.
src/lib/auth.ts    sesi & pengecekan hak akses
src/app/(app)/     halaman aplikasi (dashboard, periode, kriteria, …)
src/app/api/       ekspor Excel, dokumen, template impor
src/app/cetak/     halaman cetak/PDF laporan
docs/design/       design system, prompt layar, referensi UI
```

## Keterbatasan

- PDF dibuat lewat dialog cetak browser ("Simpan sebagai PDF"), bukan generator PDF di server.
- Belum ada pengiriman email. Kata sandi sementara ditampilkan sekali ke admin untuk diserahkan langsung.
- Pembatas login disimpan di memori, cukup untuk satu server.
- Dokumen disimpan di folder lokal `storage/`. Untuk server sungguhan, folder ini perlu di-backup.
