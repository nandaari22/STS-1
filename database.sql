-- phpMyAdmin SQL Dump
-- SiSTS SMP (Sistem Penilaian Sumatif Tengah Semester)
-- Kompatibel penuh dengan phpMyAdmin, MySQL 5.7 / 8.0 / 8.4, MariaDB 10+, dan PHP 8.0 - 8.4
-- Petunjuk Impor:
-- 1. Buat database baru bernama `STS` di phpMyAdmin (collation: `utf8mb4_unicode_ci`)
-- 2. Klik/pilih database `STS` tersebut di sidebar kiri phpMyAdmin
-- 3. Buka tab Import -> Pilih file `database.sql` ini -> Klik Kirim / Go di bagian bawah

SET SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';
SET time_zone = '+00:00';
SET FOREIGN_KEY_CHECKS = 0;
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Hapus tabel lama jika sudah ada agar impor ulang bersih
DROP TABLE IF EXISTS `ketidakhadiran`;
DROP TABLE IF EXISTS `nilai_sts`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `siswa`;
DROP TABLE IF EXISTS `kelas`;
DROP TABLE IF EXISTS `mapel`;
DROP TABLE IF EXISTS `wali_kelas`;
DROP TABLE IF EXISTS `sekolah`;

-- Struktur tabel `sekolah`
CREATE TABLE `sekolah` (
  `id` int NOT NULL DEFAULT 1,
  `nama_sekolah` varchar(150) NOT NULL,
  `npsn` varchar(20) NOT NULL,
  `alamat` varchar(200) NOT NULL,
  `kelurahan` varchar(80) NOT NULL DEFAULT '',
  `kecamatan` varchar(80) NOT NULL,
  `kota` varchar(80) NOT NULL,
  `provinsi` varchar(80) NOT NULL,
  `telepon` varchar(30) DEFAULT '',
  `email` varchar(100) DEFAULT '',
  `kepala_sekolah` varchar(120) NOT NULL,
  `nip_kepala_sekolah` varchar(40) DEFAULT '',
  `tahun_ajaran` varchar(20) NOT NULL,
  `semester` enum('Ganjil','Genap') NOT NULL DEFAULT 'Ganjil',
  `tanggal_rapor` varchar(50) NOT NULL,
  `hari_efektif` int NOT NULL DEFAULT 62,
  `app_name` varchar(100) DEFAULT 'SiSTS SMP',
  `app_logo` mediumtext,
  `logo_kiri` mediumtext,
  `logo_kanan` mediumtext,
  `kop_baris1` varchar(255) DEFAULT '',
  `kop_baris2` varchar(255) DEFAULT '',
  `kop_baris3` varchar(255) DEFAULT '',
  `kop_baris4` varchar(255) DEFAULT '',
  `kop_baris5` varchar(255) DEFAULT '',
  `kop_baris6` varchar(255) DEFAULT '',
  `kop_baris7` varchar(255) DEFAULT '',
  `kop_styles` text,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Struktur tabel `users` (Akun Login Admin & Guru)
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(50) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('admin','guru') NOT NULL DEFAULT 'guru',
  `nama` varchar(120) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Struktur tabel `wali_kelas`
CREATE TABLE `wali_kelas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nip` varchar(40) DEFAULT '',
  `nama` varchar(120) NOT NULL,
  `jenis_kelamin` enum('L','P') NOT NULL DEFAULT 'P',
  `mata_pelajaran_ampuan` varchar(100) NOT NULL,
  `telepon` varchar(30) DEFAULT '',
  `email` varchar(100) DEFAULT '',
  `status_kepegawaian` enum('PNS','PPPK','GTY') NOT NULL DEFAULT 'PNS',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Struktur tabel `kelas`
CREATE TABLE `kelas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nama_kelas` varchar(20) NOT NULL,
  `tingkat` tinyint NOT NULL,
  `wali_kelas_id` int DEFAULT NULL,
  `ruang` varchar(20) DEFAULT '',
  `kapasitas` int NOT NULL DEFAULT 32,
  `tahun_ajaran` varchar(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_nama_kelas` (`nama_kelas`),
  KEY `idx_kelas_wali` (`wali_kelas_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Struktur tabel `siswa`
CREATE TABLE `siswa` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nis` varchar(20) NOT NULL,
  `nisn` varchar(20) NOT NULL,
  `nama` varchar(120) NOT NULL,
  `jenis_kelamin` enum('L','P') NOT NULL,
  `tempat_lahir` varchar(80) DEFAULT '',
  `tanggal_lahir` date DEFAULT NULL,
  `kelas_id` int DEFAULT NULL,
  `nama_orang_tua` varchar(120) NOT NULL,
  `alamat` varchar(255) DEFAULT '',
  `status` enum('Aktif','Mutasi') NOT NULL DEFAULT 'Aktif',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_siswa_nis` (`nis`),
  KEY `idx_siswa_kelas` (`kelas_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Struktur tabel `mapel`
CREATE TABLE `mapel` (
  `id` int NOT NULL AUTO_INCREMENT,
  `kode` varchar(10) NOT NULL,
  `nama` varchar(120) NOT NULL,
  `kelompok` enum('Mata Pelajaran Wajib','Muatan Lokal') NOT NULL DEFAULT 'Mata Pelajaran Wajib',
  `kktp` tinyint unsigned NOT NULL DEFAULT 75,
  `urutan` int NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mapel_kode` (`kode`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Struktur tabel `nilai_sts`
CREATE TABLE `nilai_sts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `siswa_id` int NOT NULL,
  `mapel_id` int NOT NULL,
  `tp1` tinyint unsigned DEFAULT NULL,
  `tp2` tinyint unsigned DEFAULT NULL,
  `tp3` tinyint unsigned DEFAULT NULL,
  `sts` tinyint unsigned DEFAULT NULL,
  `deskripsi` text,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_nilai_siswa_mapel` (`siswa_id`, `mapel_id`),
  KEY `idx_nilai_mapel` (`mapel_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Struktur tabel `ketidakhadiran`
CREATE TABLE `ketidakhadiran` (
  `siswa_id` int NOT NULL,
  `sakit` int NOT NULL DEFAULT 0,
  `izin` int NOT NULL DEFAULT 0,
  `alpha` int NOT NULL DEFAULT 0,
  `catatan_wali_kelas` text,
  PRIMARY KEY (`siswa_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Data awal tabel `sekolah`
INSERT INTO `sekolah` (
  `id`, `nama_sekolah`, `npsn`, `alamat`, `kelurahan`, `kecamatan`, `kota`, `provinsi`,
  `telepon`, `email`, `kepala_sekolah`, `nip_kepala_sekolah`, `tahun_ajaran`,
  `semester`, `tanggal_rapor`, `hari_efektif`, `app_name`,
  `kop_baris1`, `kop_baris2`, `kop_baris3`, `kop_baris4`, `kop_baris5`, `kop_baris6`, `kop_baris7`, `kop_styles`
) VALUES (
  1,
  'SMP Negeri 1 Nusantara',
  '20532184',
  'Jl. Pendidikan No. 45',
  'Menteng',
  'Menteng',
  'Kota Jakarta Pusat',
  'DKI Jakarta',
  '(021) 3190-4421',
  'akademik@smpn1nusantara.sch.id',
  'Dr. Hendra Wijaya, M.Pd.',
  '19710412 199802 1 003',
  '2026/2027',
  'Ganjil',
  '19 Oktober 2026',
  62,
  'SiSTS SMP',
  'PEMERINTAH DKI JAKARTA · DINAS PENDIDIKAN',
  'SMP NEGERI 1 NUSANTARA',
  'Jl. Pendidikan No. 45, Kec. Menteng, Kota Jakarta Pusat · NPSN: 20532184',
  'Telp. (021) 3190-4421 · Email: akademik@smpn1nusantara.sch.id',
  '',
  'LAPORAN HASIL BELAJAR SUMATIF TENGAH SEMESTER (STS)',
  'Kurikulum Merdeka · Fase D (Tingkat SMP)',
  '{"baris1":{"bold":true,"italic":false,"fontSize":12},"baris2":{"bold":true,"italic":false,"fontSize":20},"baris3":{"bold":false,"italic":false,"fontSize":12},"baris4":{"bold":false,"italic":false,"fontSize":11},"baris5":{"bold":false,"italic":false,"fontSize":11},"baris6":{"bold":true,"italic":false,"fontSize":15},"baris7":{"bold":false,"italic":false,"fontSize":12}}'
);

-- Data awal tabel `users` (Default: admin / admin123 | guru / guru123)
INSERT INTO `users` (`id`, `username`, `password_hash`, `role`, `nama`) VALUES
(1, 'admin', '$2y$10$ZIS5jVPwSukeF3s5ZazXXuySVvUIP6Fdc6mBjEIp80.2lGoZvg8Ty', 'admin', 'Administrator Utama'),
(2, 'guru', '$2y$10$zoK77DTnLPTQWT3gJGADWOeCMO6qkFZwKdlFqAFDOx3sDOMdeKlzK', 'guru', 'Guru Pengajar / Wali Kelas');

-- Data awal tabel `wali_kelas`
INSERT INTO `wali_kelas` (`id`, `nip`, `nama`, `jenis_kelamin`, `mata_pelajaran_ampuan`, `telepon`, `email`, `status_kepegawaian`) VALUES
(1, '19840517 201001 2 014', 'Dra. Sri Wahyuni, M.Pd.', 'P', 'Bahasa Indonesia', '0812-8834-1092', 'sri.wahyuni@smpn1nusantara.sch.id', 'PNS'),
(2, '19881103 201403 1 008', 'Budi Santoso, S.Pd.', 'L', 'Matematika', '0813-4419-7720', 'budi.santoso@smpn1nusantara.sch.id', 'PNS'),
(3, '19910224 201903 2 011', 'Rina Kusumawati, S.Si., M.Pd.', 'P', 'Ilmu Pengetahuan Alam (IPA)', '0856-9012-3341', 'rina.kusuma@smpn1nusantara.sch.id', 'PNS'),
(4, '19930715 202221 1 005', 'Ahmad Fauzi, S.Pd.', 'L', 'Ilmu Pengetahuan Sosial (IPS)', '0819-7721-5408', 'ahmad.fauzi@smpn1nusantara.sch.id', 'PPPK');

-- Data awal tabel `kelas`
INSERT INTO `kelas` (`id`, `nama_kelas`, `tingkat`, `wali_kelas_id`, `ruang`, `kapasitas`, `tahun_ajaran`) VALUES
(1, 'VII-A', 7, 1, 'R.101', 32, '2026/2027'),
(2, 'VII-B', 7, 4, 'R.102', 32, '2026/2027'),
(3, 'VIII-A', 8, 2, 'R.201', 32, '2026/2027'),
(4, 'IX-A', 9, 3, 'R.301', 32, '2026/2027');

-- Data awal tabel `mapel`
INSERT INTO `mapel` (`id`, `kode`, `nama`, `kelompok`, `kktp`, `urutan`) VALUES
(1, 'PAI', 'Pendidikan Agama dan Budi Pekerti', 'Mata Pelajaran Wajib', 78, 1),
(2, 'PPKn', 'Pendidikan Pancasila', 'Mata Pelajaran Wajib', 78, 2),
(3, 'BIN', 'Bahasa Indonesia', 'Mata Pelajaran Wajib', 75, 3),
(4, 'MTK', 'Matematika', 'Mata Pelajaran Wajib', 72, 4),
(5, 'IPA', 'Ilmu Pengetahuan Alam (IPA)', 'Mata Pelajaran Wajib', 74, 5),
(6, 'IPS', 'Ilmu Pengetahuan Sosial (IPS)', 'Mata Pelajaran Wajib', 75, 6),
(7, 'BIG', 'Bahasa Inggris', 'Mata Pelajaran Wajib', 74, 7),
(8, 'PJOK', 'Pendidikan Jasmani, Olahraga, dan Kesehatan', 'Mata Pelajaran Wajib', 78, 8),
(9, 'INF', 'Informatika', 'Mata Pelajaran Wajib', 75, 9),
(10, 'SBD', 'Seni Budaya dan Prakarya', 'Mata Pelajaran Wajib', 76, 10),
(11, 'BDR', 'Bahasa Daerah (Muatan Lokal)', 'Muatan Lokal', 75, 11);

-- Data awal tabel `siswa`
INSERT INTO `siswa` (`id`, `nis`, `nisn`, `nama`, `jenis_kelamin`, `tempat_lahir`, `tanggal_lahir`, `kelas_id`, `nama_orang_tua`, `alamat`, `status`) VALUES
(1, '262707001', '0134829101', 'Alya Putri Ramadhani', 'P', 'Jakarta', '2014-05-14', 1, 'Irwan Setiawan', 'Jl. Cikini Raya No. 18, Jakarta Pusat', 'Aktif'),
(2, '262707002', '0134829102', 'Bagas Aditya Pratama', 'L', 'Bekasi', '2014-02-22', 1, 'Hendra Pratama', 'Jl. Salemba Tengah No. 7, Jakarta Pusat', 'Aktif'),
(3, '262707003', '0134829103', 'Citra Dewi Anggraini', 'P', 'Jakarta', '2014-08-09', 1, 'Bambang Anggraini', 'Jl. Kramat Kwitang No. 29, Jakarta Pusat', 'Aktif'),
(4, '262707007', '0134829107', 'Gita Savitri Maharani', 'P', 'Tangerang', '2014-03-17', 2, 'Wahyu Maharani', 'Jl. Tanah Abang III No. 15, Jakarta Pusat', 'Aktif'),
(5, '252608001', '0124829201', 'Larasati Ayuningtyas', 'P', 'Yogyakarta', '2013-02-14', 3, 'Prabowo Kusumo', 'Jl. Teuku Umar No. 22, Jakarta Pusat', 'Aktif'),
(6, '242509001', '0114829301', 'Umar Faruq Al-Ghifari', 'L', 'Jakarta', '2012-01-18', 4, 'Hasyim Asyari', 'Jl. Diponegoro No. 50, Jakarta Pusat', 'Aktif');

-- Data awal tabel `nilai_sts`
INSERT INTO `nilai_sts` (`siswa_id`, `mapel_id`, `tp1`, `tp2`, `tp3`, `sts`) VALUES
(1, 1, 86, 88, 87, 86),
(1, 2, 84, 82, 85, 84),
(1, 3, 90, 88, 91, 90),
(1, 4, 68, 72, 70, 69),
(1, 5, 82, 84, 80, 83),
(1, 6, 85, 83, 86, 85),
(1, 7, 81, 79, 82, 80),
(1, 8, 88, 90, 89, 89),
(1, 9, 86, 85, 87, 86),
(1, 10, 84, 86, 85, 85),
(1, 11, 80, 82, 81, 81),
(2, 1, 82, 80, 84, 82),
(2, 2, 79, 81, 80, 80),
(2, 3, 75, 78, 76, 77),
(2, 4, 65, 68, 67, 66);

-- Data awal tabel `ketidakhadiran`
INSERT INTO `ketidakhadiran` (`siswa_id`, `sakit`, `izin`, `alpha`, `catatan_wali_kelas`) VALUES
(1, 1, 0, 0, 'Prestasi akademik sangat stabil. Terus pertahankan semangat belajar dan partisipasi diskusi.'),
(2, 0, 1, 0, 'Menunjukkan sikap belajar yang aktif, disiplin, dan bertanggung jawab di kelas.');

-- Penyesuaian AUTO_INCREMENT
ALTER TABLE `users` MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;
ALTER TABLE `wali_kelas` MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;
ALTER TABLE `kelas` MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;
ALTER TABLE `siswa` MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;
ALTER TABLE `mapel` MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;
ALTER TABLE `nilai_sts` MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

-- Relasi Foreign Key
ALTER TABLE `kelas`
  ADD CONSTRAINT `fk_kelas_wali` FOREIGN KEY (`wali_kelas_id`) REFERENCES `wali_kelas` (`id`) ON DELETE SET NULL;

ALTER TABLE `siswa`
  ADD CONSTRAINT `fk_siswa_kelas` FOREIGN KEY (`kelas_id`) REFERENCES `kelas` (`id`) ON DELETE SET NULL;

ALTER TABLE `nilai_sts`
  ADD CONSTRAINT `fk_nilai_siswa` FOREIGN KEY (`siswa_id`) REFERENCES `siswa` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_nilai_mapel` FOREIGN KEY (`mapel_id`) REFERENCES `mapel` (`id`) ON DELETE CASCADE;

ALTER TABLE `ketidakhadiran`
  ADD CONSTRAINT `fk_absen_siswa` FOREIGN KEY (`siswa_id`) REFERENCES `siswa` (`id`) ON DELETE CASCADE;

SET FOREIGN_KEY_CHECKS = 1;
