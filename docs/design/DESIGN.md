# DESIGN.md v2 — SIMUSTA BAZNAS

Versi 2 menggantikan v1 (28 Nov 2026). v1 dinilai "AI slop": semua isi dibungkus kartu, ikon dalam kotak berwarna di setiap statistik, badge pill bertitik di mana-mana, dan hierarki yang datar.

## 1. Referensi

Screenshot ada di `references-v2/`.

| Referensi | Dipakai untuk |
|---|---|
| [Catalyst](https://catalyst-demo.tailwindui.com/) — UI kit resmi tim Tailwind (01–05) | Bahasa visual: shell sidebar + **satu panel konten putih**, statistik bergaris atas, tabel tanpa wadah, *description list* untuk detail, form dua kolom, tombol & badge |
| [Alberta Workspace](https://design.alberta.ca/examples/workspace/) — pola kerja petugas pemerintah (06) | Arsitektur informasi: dashboard = antrean kerja, halaman indeks = memindai & memilih berkas, halaman berkas = bertindak |
| [MoJ Case List](https://design-patterns.service.justice.gov.uk/pages/case-list/) (07) | Kolom pertama = nama sebagai tautan; aksi di baris dibatasi, tindakan utama di halaman detail |

Yang **tidak** diambil: tile KPI pastel Alberta, foto/avatar, mode gelap.

## 2. Prinsip

1. **Tanpa kartu kecuali benar-benar objek terpisah.** Halaman dibagi dengan judul bagian + garis tipis, bukan kotak. Kotak hanya untuk dialog, menu, pratinjau kertas, dan zona unggah.
2. **Hierarki dari tipografi.** Judul halaman kecil dan tegas (20px), angka penting besar (30px). Warna tidak dipakai untuk menandai kepentingan.
3. **Netral dulu, warna punya arti.** UI berwarna zinc. Hijau BAZNAS hanya untuk aksi utama, tautan, dan navigasi aktif. Hijau/merah/kuning hanya untuk status. Emas hanya untuk garis batas kuota.
4. **Tidak ada ikon dekoratif.** Ikon dipakai di navigasi dan di tombol yang butuh penjelas. Tidak ada ikon di depan judul atau di dalam kotak berwarna.
5. **Pekerjaan dulu.** Dashboard dibuka dengan apa yang harus dikerjakan, baru angka.

## 3. Token

### Warna

| Token | Hex | Peran |
|---|---|---|
| `canvas` | `#F4F4F5` | Latar sidebar & di luar panel (desktop) |
| `surface` | `#FFFFFF` | Panel konten, dialog |
| `subtle` | `#FAFAFA` | Kepala tabel padat, baris disorot |
| `line` | `#E4E4E7` | Garis pemisah, batas tabel |
| `line-strong` | `#D4D4D8` | Batas input |
| `ink` | `#09090B` | Teks utama |
| `ink-2` | `#3F3F46` | Teks sekunder kuat |
| `ink-3` | `#52525B` | Label, kepala tabel, meta (7,7:1 di putih, 7,1:1 di canvas) |
| `ink-4` | `#71717A` | Teks bantu di atas putih saja (4,8:1) |
| `brand` | `#005331` | Tombol utama, tautan, indikator nav aktif |
| `brand-hover` | `#00422A` | |
| `brand-soft` | `#E3F1E8` | Badge "final", sorotan baris terpilih |
| `gold` | `#E0A800` | Garis batas kuota saja |

Status (badge): sukses `#1B7A3A`/`#E6F4EA`, bahaya `#B42318`/`#FDECEC`, peringatan `#8A6100`/`#FFF1C2`, netral `#3F3F46`/`#F4F4F5`.

### Tipografi — Inter (angka tabular)

| Peran | Ukuran / tinggi baris | Berat |
|---|---|---|
| Judul halaman | 20/28 (24/32 di HP) | 600 |
| Judul bagian | 16/24 | 600 |
| Angka statistik | 30/36 | 600 |
| Teks UI, isi tabel | 14/20 | 400 |
| Label, kepala tabel | 14/20 | 500, `ink-3` |
| Kecil | 12/16 | 500 |

JetBrains Mono hanya untuk NIK dan kode kriteria. Tidak ada teks huruf kapital semua.

### Bentuk

Radius 8px (tombol, input, panel), 6px (badge). Garis 1px. Bayangan hanya untuk dialog & menu. Tinggi kontrol 36px (40px di HP). Spasi kelipatan 4.

## 4. Pola

- **Shell**: sidebar 256px di atas `canvas`, konten di panel putih dengan sudut 8px dan garis tipis (inset). HP: bilah atas + drawer, konten penuh tanpa panel.
- **Kepala halaman**: judul + aksi sejajar. Tautan kembali kecil di atas judul untuk halaman detail. Tanpa breadcrumb panjang.
- **Statistik**: grid tanpa kotak, tiap statistik diberi garis atas, label, angka besar, keterangan kecil.
- **Tabel**: langsung di panel, garis antar baris, kepala `ink-3` 14/500, baris ±52px. Kolom pertama = tautan ke detail. Angka rata kanan.
- **Daftar (HP)**: baris bergaris, judul + satu baris meta + badge di kanan. Bukan kartu.
- **Detail**: description list dua kolom (label kiri, nilai kanan) dengan garis antar baris.
- **Form**: tiap bagian = judul + penjelasan di kiri, isian di kanan. Bagian dipisah garis. Aksi di akhir, rata kanan.
- **Badge**: teks kecil di latar lembut, sudut 6px, tanpa titik.
- **Tab**: teks dengan garis bawah 2px pada yang aktif.

## 5. Larangan

Kartu bertumpuk, ikon dalam kotak berwarna, gradien, bayangan pada konten, badge bertitik, chip medali emas, teks kapital semua, emoji, ilustrasi, avatar inisial di setiap baris, warna dekoratif.
