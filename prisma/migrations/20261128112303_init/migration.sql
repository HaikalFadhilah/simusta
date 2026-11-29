-- CreateTable
CREATE TABLE `User` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(100) NOT NULL,
    `email` VARCHAR(150) NOT NULL,
    `passwordHash` VARCHAR(100) NOT NULL,
    `role` ENUM('ADMIN', 'AMIL', 'PIMPINAN') NOT NULL,
    `aktif` BOOLEAN NOT NULL DEFAULT true,
    `lastLoginAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Periode` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(100) NOT NULL,
    `tanggalMulai` DATE NOT NULL,
    `tanggalSelesai` DATE NOT NULL,
    `kuota` INTEGER NOT NULL,
    `catatan` TEXT NULL,
    `status` ENUM('DRAFT', 'AKTIF', 'SELESAI') NOT NULL DEFAULT 'DRAFT',
    `finalizedAt` DATETIME(3) NULL,
    `finalizedById` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Kriteria` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kode` VARCHAR(10) NOT NULL,
    `nama` VARCHAR(100) NOT NULL,
    `bobot` DOUBLE NOT NULL,
    `jenis` ENUM('BENEFIT', 'COST') NOT NULL,
    `keterangan` VARCHAR(255) NULL,
    `urutan` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Kriteria_kode_key`(`kode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SubKriteria` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kriteriaId` INTEGER NOT NULL,
    `keterangan` VARCHAR(120) NOT NULL,
    `nilai` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `SubKriteria_kriteriaId_nilai_key`(`kriteriaId`, `nilai`),
    UNIQUE INDEX `SubKriteria_kriteriaId_keterangan_key`(`kriteriaId`, `keterangan`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Pendaftar` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `periodeId` INTEGER NOT NULL,
    `nik` VARCHAR(16) NOT NULL,
    `noKk` VARCHAR(16) NOT NULL,
    `nama` VARCHAR(100) NOT NULL,
    `tempatLahir` VARCHAR(60) NOT NULL,
    `tanggalLahir` DATE NOT NULL,
    `jenisKelamin` ENUM('L', 'P') NOT NULL,
    `noHp` VARCHAR(16) NULL,
    `alamat` TEXT NOT NULL,
    `kelurahan` VARCHAR(60) NOT NULL,
    `kecamatan` VARCHAR(60) NOT NULL,
    `kota` VARCHAR(60) NOT NULL,
    `asnaf` ENUM('FAKIR', 'MISKIN', 'AMIL', 'MUALAF', 'RIQAB', 'GHARIMIN', 'FISABILILLAH', 'IBNU_SABIL') NOT NULL,
    `jumlahTanggungan` INTEGER NOT NULL,
    `penghasilan` INTEGER NOT NULL,
    `createdById` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Pendaftar_periodeId_nama_idx`(`periodeId`, `nama`),
    UNIQUE INDEX `Pendaftar_periodeId_nik_key`(`periodeId`, `nik`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Dokumen` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pendaftarId` INTEGER NOT NULL,
    `jenis` ENUM('KTP', 'KK', 'SKTM') NOT NULL,
    `namaFile` VARCHAR(200) NOT NULL,
    `storageKey` VARCHAR(80) NOT NULL,
    `mime` VARCHAR(50) NOT NULL,
    `ukuran` INTEGER NOT NULL,
    `status` ENUM('MENUNGGU', 'TERVERIFIKASI', 'PERLU_DICEK') NOT NULL DEFAULT 'MENUNGGU',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Dokumen_storageKey_key`(`storageKey`),
    UNIQUE INDEX `Dokumen_pendaftarId_jenis_key`(`pendaftarId`, `jenis`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Penilaian` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pendaftarId` INTEGER NOT NULL,
    `kriteriaId` INTEGER NOT NULL,
    `subKriteriaId` INTEGER NOT NULL,
    `updatedById` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Penilaian_pendaftarId_kriteriaId_key`(`pendaftarId`, `kriteriaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Perhitungan` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `periodeId` INTEGER NOT NULL,
    `createdById` INTEGER NULL,
    `jumlahAlternatif` INTEGER NOT NULL,
    `dikecualikan` INTEGER NOT NULL,
    `snapshot` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Perhitungan_periodeId_createdAt_idx`(`periodeId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `HasilSeleksi` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `perhitunganId` INTEGER NOT NULL,
    `pendaftarId` INTEGER NOT NULL,
    `skor` DOUBLE NOT NULL,
    `peringkat` INTEGER NOT NULL,
    `statusOtomatis` ENUM('LOLOS', 'TIDAK_LOLOS') NOT NULL,
    `status` ENUM('LOLOS', 'TIDAK_LOLOS') NOT NULL,
    `override` BOOLEAN NOT NULL DEFAULT false,
    `alasanOverride` TEXT NULL,
    `overrideById` INTEGER NULL,
    `overrideAt` DATETIME(3) NULL,

    INDEX `HasilSeleksi_perhitunganId_peringkat_idx`(`perhitunganId`, `peringkat`),
    UNIQUE INDEX `HasilSeleksi_perhitunganId_pendaftarId_key`(`perhitunganId`, `pendaftarId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AuditLog` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NULL,
    `kategori` ENUM('PERIODE', 'KRITERIA', 'PENDAFTAR', 'PENILAIAN', 'PERHITUNGAN', 'HASIL', 'LAPORAN', 'AKUN') NOT NULL,
    `deskripsi` TEXT NOT NULL,
    `entitas` VARCHAR(30) NULL,
    `entitasId` INTEGER NULL,
    `detail` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AuditLog_createdAt_idx`(`createdAt`),
    INDEX `AuditLog_entitas_entitasId_idx`(`entitas`, `entitasId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RiwayatLaporan` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `jenis` ENUM('REKAP', 'PENERIMA', 'PERHITUNGAN', 'PENDAFTAR') NOT NULL,
    `format` ENUM('PDF', 'XLSX') NOT NULL,
    `periodeId` INTEGER NOT NULL,
    `userId` INTEGER NULL,
    `namaFile` VARCHAR(150) NOT NULL,
    `ukuran` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `RiwayatLaporan_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `SubKriteria` ADD CONSTRAINT `SubKriteria_kriteriaId_fkey` FOREIGN KEY (`kriteriaId`) REFERENCES `Kriteria`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Pendaftar` ADD CONSTRAINT `Pendaftar_periodeId_fkey` FOREIGN KEY (`periodeId`) REFERENCES `Periode`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Pendaftar` ADD CONSTRAINT `Pendaftar_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Dokumen` ADD CONSTRAINT `Dokumen_pendaftarId_fkey` FOREIGN KEY (`pendaftarId`) REFERENCES `Pendaftar`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Penilaian` ADD CONSTRAINT `Penilaian_pendaftarId_fkey` FOREIGN KEY (`pendaftarId`) REFERENCES `Pendaftar`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Penilaian` ADD CONSTRAINT `Penilaian_kriteriaId_fkey` FOREIGN KEY (`kriteriaId`) REFERENCES `Kriteria`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Penilaian` ADD CONSTRAINT `Penilaian_subKriteriaId_fkey` FOREIGN KEY (`subKriteriaId`) REFERENCES `SubKriteria`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Perhitungan` ADD CONSTRAINT `Perhitungan_periodeId_fkey` FOREIGN KEY (`periodeId`) REFERENCES `Periode`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Perhitungan` ADD CONSTRAINT `Perhitungan_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `HasilSeleksi` ADD CONSTRAINT `HasilSeleksi_perhitunganId_fkey` FOREIGN KEY (`perhitunganId`) REFERENCES `Perhitungan`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `HasilSeleksi` ADD CONSTRAINT `HasilSeleksi_pendaftarId_fkey` FOREIGN KEY (`pendaftarId`) REFERENCES `Pendaftar`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AuditLog` ADD CONSTRAINT `AuditLog_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RiwayatLaporan` ADD CONSTRAINT `RiwayatLaporan_periodeId_fkey` FOREIGN KEY (`periodeId`) REFERENCES `Periode`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RiwayatLaporan` ADD CONSTRAINT `RiwayatLaporan_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
