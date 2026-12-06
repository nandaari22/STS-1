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
(4, '19930715 202221 1 005', 'Ahmad Fauzi, S.Pd.', 'L', 'Ilmu Pengetahuan Sosial (IPS)', '0819-7721-5408', 'ahmad.fauzi@smpn1nusantara.sch.id', 'PPPK'),
(5, '19890910 201504 2 007', 'Nadia Permata Sari, S.Pd.', 'P', 'Bahasa Inggris', '0812-7745-8901', 'nadia.permata@smpn1nusantara.sch.id', 'PNS'),
(6, '19950128 202321 1 002', 'Dimas Prasetyo, S.Kom.', 'L', 'Informatika', '0857-1120-9432', 'dimas.prasetyo@smpn1nusantara.sch.id', 'PPPK');

-- Data awal tabel `kelas`
INSERT INTO `kelas` (`id`, `nama_kelas`, `tingkat`, `wali_kelas_id`, `ruang`, `kapasitas`, `tahun_ajaran`) VALUES
(1, 'VII-A', 7, 1, 'R.101', 32, '2026/2027'),
(2, 'VII-B', 7, 4, 'R.102', 32, '2026/2027'),
(3, 'VIII-A', 8, 2, 'R.201', 32, '2026/2027'),
(4, 'VIII-B', 8, 5, 'R.202', 32, '2026/2027'),
(5, 'IX-A', 9, 3, 'R.301', 32, '2026/2027');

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
(4, '262707004', '0134829104', 'Daffa Rizky Maulana', 'L', 'Depok', '2014-01-30', 1, 'Taufik Maulana', 'Jl. Percetakan Negara No. 12, Jakarta Pusat', 'Aktif'),
(5, '262707005', '0134829105', 'Elsa Nabila Khairunnisa', 'P', 'Bogor', '2014-06-19', 1, 'Sudirman', 'Jl. Johar Baru II No. 4, Jakarta Pusat', 'Aktif'),
(6, '262707006', '0134829106', 'Fajar Nugroho Saputra', 'L', 'Jakarta', '2014-04-11', 1, 'Agus Saputra', 'Jl. Cempaka Putih Tengah No. 21, Jakarta Pusat', 'Aktif'),
(7, '262707007', '0134829107', 'Gita Savitri Maharani', 'P', 'Tangerang', '2014-03-17', 2, 'Wahyu Maharani', 'Jl. Tanah Abang III No. 15, Jakarta Pusat', 'Aktif'),
(8, '262707008', '0134829108', 'Hafiz Ramadhan Putra', 'L', 'Jakarta', '2014-07-25', 2, 'Zulkifli Putra', 'Jl. Kebon Sirih Barat No. 9, Jakarta Pusat', 'Aktif'),
(9, '262707009', '0134829109', 'Intan Permata Cahyani', 'P', 'Bandung', '2014-09-02', 2, 'Dedi Cahyani', 'Jl. Raden Saleh No. 33, Jakarta Pusat', 'Aktif'),
(10, '262707010', '0134829110', 'Jihan Aulia Zahra', 'P', 'Jakarta', '2014-11-12', 2, 'Rahmat Hidayat', 'Jl. Gunung Sahari IV No. 11, Jakarta Pusat', 'Aktif'),
(11, '262707011', '0134829111', 'Kevin Alexander Wijaya', 'L', 'Jakarta', '2014-05-28', 2, 'Haryanto Wijaya', 'Jl. Mangga Besar VIII No. 5, Jakarta Barat', 'Aktif'),
(12, '252608001', '0124829201', 'Larasati Ayuningtyas', 'P', 'Yogyakarta', '2013-02-14', 3, 'Prabowo Kusumo', 'Jl. Teuku Umar No. 22, Jakarta Pusat', 'Aktif'),
(13, '252608002', '0124829202', 'Muhammad Raihan Hakim', 'L', 'Jakarta', '2013-04-08', 3, 'Lukman Hakim', 'Jl. Matraman Raya No. 41, Jakarta Timur', 'Aktif'),
(14, '252608003', '0124829203', 'Nayla Azzahra Putri', 'P', 'Jakarta', '2013-07-19', 3, 'Faisal Rahman', 'Jl. Pramuka Sari No. 16, Jakarta Pusat', 'Aktif'),
(15, '252608004', '0124829204', 'Oktavianus Dimas Surya', 'L', 'Semarang', '2013-10-05', 3, 'Yohanes Surya', 'Jl. Letjen Suprapto No. 27, Jakarta Pusat', 'Aktif'),
(16, '252608005', '0124829205', 'Putri Salsabila Azis', 'P', 'Jakarta', '2013-01-23', 3, 'Abdul Azis', 'Jl. Paseban Timur No. 8, Jakarta Pusat', 'Aktif'),
(17, '252608006', '0124829206', 'Qonita Nurul Izzah', 'P', 'Depok', '2013-03-29', 4, 'Ridwan Kamiluddin', 'Jl. Utan Kayu No. 19, Jakarta Timur', 'Aktif'),
(18, '252608007', '0124829207', 'Raka Pratama Yudha', 'L', 'Jakarta', '2013-06-11', 4, 'Teguh Yudha', 'Jl. Kemayoran Gempol No. 14, Jakarta Pusat', 'Aktif'),
(19, '252608008', '0124829208', 'Siti Rahmawati Nuraini', 'P', 'Bekasi', '2013-08-21', 4, 'Mulyono', 'Jl. Serdang Baru No. 30, Jakarta Pusat', 'Aktif'),
(20, '252608009', '0124829209', 'Tegar Firmansyah', 'L', 'Jakarta', '2013-09-15', 4, 'Suharto', 'Jl. Cempaka Baru No. 3, Jakarta Pusat', 'Aktif'),
(21, '242509001', '0114829301', 'Umar Faruq Al-Ghifari', 'L', 'Jakarta', '2012-01-18', 5, 'Hasyim Asyari', 'Jl. Diponegoro No. 50, Jakarta Pusat', 'Aktif'),
(22, '242509002', '0114829302', 'Vania Marshanda Putri', 'P', 'Jakarta', '2012-05-07', 5, 'Rudi Hartono', 'Jl. Proklamasi No. 12, Jakarta Pusat', 'Aktif'),
(23, '242509003', '0114829303', 'Wildan Syahputra', 'L', 'Surabaya', '2012-03-24', 5, 'Eko Syahputra', 'Jl. Tambak No. 25, Jakarta Pusat', 'Aktif'),
(24, '242509004', '0114829304', 'Zahra Amelia Kartika', 'P', 'Jakarta', '2012-07-11', 5, 'Surya Kartika', 'Jl. Pegangsaan Timur No. 6, Jakarta Pusat', 'Aktif');

-- Data awal tabel `nilai_sts`
INSERT INTO `nilai_sts` (`siswa_id`, `mapel_id`, `tp1`, `tp2`, `tp3`, `sts`, `deskripsi`) VALUES
(1, 1, 92, 92, 92, 94, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Agama dan Budi Pekerti serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(1, 2, 83, 83, 84, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Pancasila pada Sumatif Tengah Semester.'),
(1, 3, 95, 95, 97, 95, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Indonesia serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(1, 4, 86, 86, 84, 85, 'Menunjukkan penguasaan baik pada capaian pembelajaran Matematika pada Sumatif Tengah Semester.'),
(1, 5, 98, 98, 97, 96, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Ilmu Pengetahuan Alam (IPA) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(1, 6, 84, 84, 84, 86, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Sosial (IPS) pada Sumatif Tengah Semester.'),
(1, 7, 75, 75, 76, 76, 'Telah mencapai ketuntasan pada kompetensi dasar Bahasa Inggris, pertahankan ketelitian dan latihan mandiri.'),
(1, 8, 87, 87, 89, 87, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Jasmani, Olahraga, dan Kesehatan pada Sumatif Tengah Semester.'),
(1, 9, 78, 78, 76, 77, 'Telah mencapai ketuntasan pada kompetensi dasar Informatika, pertahankan ketelitian dan latihan mandiri.'),
(1, 10, 90, 90, 89, 88, 'Menunjukkan penguasaan baik pada capaian pembelajaran Seni Budaya dan Prakarya pada Sumatif Tengah Semester.'),
(1, 11, 76, 76, 76, 78, 'Telah mencapai ketuntasan pada kompetensi dasar Bahasa Daerah (Muatan Lokal), pertahankan ketelitian dan latihan mandiri.'),
(2, 1, 79, 80, 79, 80, 'Telah mencapai ketuntasan pada kompetensi dasar Pendidikan Agama dan Budi Pekerti, pertahankan ketelitian dan latihan mandiri.'),
(2, 2, 91, 92, 92, 91, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Pancasila serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(2, 3, 82, 83, 79, 81, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Indonesia pada Sumatif Tengah Semester.'),
(2, 4, 94, 90, 92, 92, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Matematika serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(2, 5, 78, 80, 78, 79, 'Telah mencapai ketuntasan pada kompetensi dasar Ilmu Pengetahuan Alam (IPA), pertahankan ketelitian dan latihan mandiri.'),
(2, 6, 91, 89, 90, 90, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Ilmu Pengetahuan Sosial (IPS) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(2, 7, 83, 82, 85, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Inggris pada Sumatif Tengah Semester.'),
(2, 8, 96, 94, 95, 95, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Jasmani, Olahraga, dan Kesehatan serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(2, 9, 85, 84, 83, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Informatika pada Sumatif Tengah Semester.'),
(2, 10, 79, 81, 80, 80, 'Telah mencapai ketuntasan pada kompetensi dasar Seni Budaya dan Prakarya, pertahankan ketelitian dan latihan mandiri.'),
(2, 11, 92, 90, 91, 91, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Daerah (Muatan Lokal) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(3, 1, 86, 88, 87, 86, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Agama dan Budi Pekerti pada Sumatif Tengah Semester.'),
(3, 2, 84, 82, 85, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Pancasila pada Sumatif Tengah Semester.'),
(3, 3, 90, 88, 91, 90, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Indonesia serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(3, 4, 68, 72, 70, 69, 'Memerlukan bimbingan lanjutan pada materi esensial Matematika untuk mencapai kriteria ketuntasan minimal (72).'),
(3, 5, 82, 84, 80, 83, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Alam (IPA) pada Sumatif Tengah Semester.'),
(3, 6, 85, 83, 86, 85, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Sosial (IPS) pada Sumatif Tengah Semester.'),
(3, 7, 81, 79, 82, 80, 'Telah mencapai ketuntasan pada kompetensi dasar Bahasa Inggris, pertahankan ketelitian dan latihan mandiri.'),
(3, 8, 88, 90, 89, 89, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Jasmani, Olahraga, dan Kesehatan pada Sumatif Tengah Semester.'),
(3, 9, 86, 85, 87, 86, 'Menunjukkan penguasaan baik pada capaian pembelajaran Informatika pada Sumatif Tengah Semester.'),
(3, 10, 84, 86, 85, 85, 'Menunjukkan pengوasaan baik pada capaian pembelajaran Seni Budaya dan Prakarya pada Sumatif Tengah Semester.'),
(3, 11, 80, 82, 81, 'Telah mencapai ketuntasan pada kompetensi dasar Bahasa Daerah (Muatan Lokal), pertahankan ketelitian dan latihan mandiri.'),
(4, 1, 93, 91, 92, 92, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Agama dan Budi Pekerti serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(4, 2, 80, 82, 81, 81, 'Telah mencapai ketuntasan pada kompetensi dasar Pendidikan Pancasila, pertahankan ketelitian dan latihan mandiri.'),
(4, 3, 87, 85, 86, 86, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Indonesia pada Sumatif Tengah Semester.'),
(4, 4, 75, 77, 76, 76, 'Telah mencapai ketuntasan pada kompetensi dasar Matematika, pertahankan ketelitian dan latihan mandiri.'),
(4, 5, 89, 88, 90, 89, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Alam (IPA) pada Sumatif Tengah Semester.'),
(4, 6, 82, 81, 83, 82, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Sosial (IPS) pada Sumatif Tengah Semester.'),
(4, 7, 95, 93, 94, 94, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Inggris serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(4, 8, 84, 86, 85, 85, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Jasmani, Olahraga, dan Kesehatan pada Sumatif Tengah Semester.'),
(4, 9, 79, 81, 80, 80, 'Telah mencapai ketuntasan pada kompetensi dasar Informatika, pertahankan ketelitian dan latihan mandiri.'),
(4, 10, 91, 89, 90, 90, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Seni Budaya dan Prakarya serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(4, 11, 83, 85, 84, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Daerah (Muatan Lokal) pada Sumatif Tengah Semester.'),
(5, 1, 81, 83, 82, 82, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Agama dan Budi Pekerti pada Sumatif Tengah Semester.'),
(5, 2, 94, 92, 93, 93, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Pancasila serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(5, 3, 76, 78, 77, 77, 'Telah mencapai ketuntasan pada kompetensi dasar Bahasa Indonesia, pertahankan ketelitian dan latihan mandiri.'),
(5, 4, 88, 86, 87, 87, 'Menunjukkan penguasaan baik pada capaian pembelajaran Matematika pada Sumatif Tengah Semester.'),
(5, 5, 81, 83, 82, 82, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Alam (IPA) pada Sumatif Tengah Semester.'),
(5, 6, 93, 91, 92, 92, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Ilmu Pengetahuan Sosial (IPS) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(5, 7, 85, 84, 86, 85, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Inggris pada Sumatif Tengah Semester.'),
(5, 8, 79, 81, 80, 80, 'Telah mencapai ketuntasan pada kompetensi dasar Pendidikan Jasmani, Olahraga, dan Kesehatan, pertahankan ketelitian dan latihan mandiri.'),
(5, 9, 90, 88, 89, 89, 'Menunjukkan penguasaan baik pada capaian pembelajaran Informatika pada Sumatif Tengah Semester.'),
(5, 10, 83, 85, 84, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Seni Budaya dan Prakarya pada Sumatif Tengah Semester.'),
(5, 11, 95, 93, 94, 94, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Daerah (Muatan Lokal) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(6, 1, 88, 86, 87, 87, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Agama dan Budi Pekerti pada Sumatif Tengah Semester.'),
(6, 2, 79, 81, 80, 80, 'Telah mencapai ketuntasan pada kompetensi dasar Pendidikan Pancasila, pertahankan ketelitian dan latihan mandiri.'),
(6, 3, 92, 90, 91, 91, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Indonesia serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(6, 4, 84, 82, 83, 83, 'Menunjukkan penguasaan baik pada capaian pembelajaran Matematika pada Sumatif Tengah Semester.'),
(6, 5, 96, 94, 95, 95, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Ilmu Pengetahuan Alam (IPA) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(6, 6, 81, 83, 82, 82, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Sosial (IPS) pada Sumatif Tengah Semester.'),
(6, 7, 88, 87, 89, 88, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Inggris pada Sumatif Tengah Semester.'),
(6, 8, 75, 77, 76, 76, 'Telah mencapai ketuntasan pada kompetensi dasar Pendidikan Jasmani, Olahraga, dan Kesehatan, pertahankan ketelitian dan latihan mandiri.'),
(6, 9, 83, 85, 84, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Informatika pada Sumatif Tengah Semester.'),
(6, 10, 90, 88, 89, 89, 'Menunjukkan penguasaan baik pada capaian pembelajaran Seni Budaya dan Prakarya pada Sumatif Tengah Semester.'),
(6, 11, 82, 84, 83, 83, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Daerah (Muatan Lokal) pada Sumatif Tengah Semester.'),
(7, 1, 75, 77, 76, 76, 'Telah mencapai ketuntasan pada kompetensi dasar Pendidikan Agama dan Budi Pekerti, pertahankan ketelitian dan latihan mandiri.'),
(7, 2, 90, 88, 89, 89, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Pancasila pada Sumatif Tengah Semester.'),
(7, 3, 83, 81, 82, 82, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Indonesia pada Sumatif Tengah Semester.'),
(7, 4, 95, 93, 94, 94, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Matematika serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(7, 5, 80, 82, 81, 81, 'Telah mencapai ketuntasan pada kompetensi dasar Ilmu Pengetahuan Alam (IPA), pertahankan ketelitian dan latihan mandiri.'),
(7, 6, 87, 85, 86, 86, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Sosial (IPS) pada Sumatif Tengah Semester.'),
(7, 7, 92, 90, 91, 91, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Inggris serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(7, 8, 84, 82, 83, 83, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Jasmani, Olahraga, dan Kesehatan pada Sumatif Tengah Semester.'),
(7, 9, 78, 80, 79, 79, 'Telah mencapai ketuntasan pada kompetensi dasar Informatika, pertahankan ketelitian dan latihan mandiri.'),
(7, 10, 89, 87, 88, 88, 'Menunjukkan penguasaan baik pada capaian pembelajaran Seni Budaya dan Prakarya pada Sumatif Tengah Semester.'),
(7, 11, 81, 83, 82, 82, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Daerah (Muatan Lokal) pada Sumatif Tengah Semester.'),
(8, 1, 89, 87, 88, 88, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Agama dan Budi Pekerti pada Sumatif Tengah Semester.'),
(8, 2, 82, 84, 83, 83, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Pancasila pada Sumatif Tengah Semester.'),
(8, 3, 95, 93, 94, 94, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Indonesia serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(8, 4, 76, 78, 77, 77, 'Telah mencapai ketuntasan pada kompetensi dasar Matematika, pertahankan ketelitian dan latihan mandiri.'),
(8, 5, 88, 86, 87, 87, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Alam (IPA) pada Sumatif Tengah Semester.'),
(8, 6, 81, 83, 82, 82, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Sosial (IPS) pada Sumatif Tengah Semester.'),
(8, 7, 90, 88, 89, 89, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Inggris pada Sumatif Tengah Semester.'),
(8, 8, 93, 91, 92, 92, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Jasmani, Olahraga, dan Kesehatan serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(8, 9, 84, 82, 83, 83, 'Menunjukkan penguasaan baik pada capaian pembelajaran Informatika pada Sumatif Tengah Semester.'),
(8, 10, 79, 81, 80, 80, 'Telah mencapai ketuntasan pada kompetensi dasar Seni Budaya dan Prakarya, pertahankan ketelitian dan latihan mandiri.'),
(8, 11, 91, 89, 90, 90, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Daerah (Muatan Lokal) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(9, 1, 82, 84, 83, 83, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Agama dan Budi Pekerti pada Sumatif Tengah Semester.'),
(9, 2, 91, 89, 90, 90, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Pancasila serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(9, 3, 79, 81, 80, 80, 'Telah mencapai ketuntasan pada kompetensi dasar Bahasa Indonesia, pertahankan ketelitian dan latihan mandiri.'),
(9, 4, 86, 84, 85, 85, 'Menunjukkan penguasaan baik pada capaian pembelajaran Matematika pada Sumatif Tengah Semester.'),
(9, 5, 93, 91, 92, 92, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Ilmu Pengetahuan Alam (IPA) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(9, 6, 80, 82, 81, 'Telah mencapai ketuntasan pada kompetensi dasar Ilmu Pengetahuan Sosial (IPS), pertahankan ketelitian dan latihan mandiri.'),
(9, 7, 87, 85, 86, 86, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Inggris pada Sumatif Tengah Semester.'),
(9, 8, 94, 92, 93, 93, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Jasmani, Olahraga, dan Kesehatan serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(9, 9, 81, 83, 82, 82, 'Menunjukkan penguasaan baik pada capaian pembelajaran Informatika pada Sumatif Tengah Semester.'),
(9, 10, 88, 86, 87, 87, 'Menunjukkan penguasaan baik pada capaian pembelajaran Seni Budaya dan Prakarya pada Sumatif Tengah Semester.'),
(9, 11, 92, 90, 91, 91, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Daerah (Muatan Lokal) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(10, 1, 90, 88, 89, 89, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Agama dan Budi Pekerti pada Sumatif Tengah Semester.'),
(10, 2, 83, 85, 84, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Pancasila pada Sumatif Tengah Semester.'),
(10, 3, 95, 93, 94, 94, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Indonesia serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(10, 4, 78, 80, 79, 79, 'Telah mencapai ketuntasan pada kompetensi dasar Matematika, pertahankan ketelitian dan latihan mandiri.'),
(10, 5, 85, 83, 84, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Alam (IPA) pada Sumatif Tengah Semester.'),
(10, 6, 91, 89, 90, 90, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Ilmu Pengetahuan Sosial (IPS) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(10, 7, 82, 84, 83, 83, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Inggris pada Sumatif Tengah Semester.'),
(10, 8, 89, 87, 88, 88, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Jasmani, Olahraga, dan Kesehatan pada Sumatif Tengah Semester.'),
(10, 9, 80, 82, 81, 'Telah mencapai ketuntasan pada kompetensi dasar Informatika, pertahankan ketelitian dan latihan mandiri.'),
(10, 10, 93, 91, 92, 92, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Seni Budaya dan Prakarya serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(10, 11, 84, 82, 83, 'Telah mencapai ketuntasan pada kompetensi dasar Bahasa Daerah (Muatan Lokal), pertahankan ketelitian dan latihan mandiri.'),
(11, 1, 76, 78, 77, 77, 'Telah mencapai ketuntasan pada kompetensi dasar Pendidikan Agama dan Budi Pekerti, pertahankan ketelitian dan latihan mandiri.'),
(11, 2, 89, 87, 88, 88, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Pancasila pada Sumatif Tengah Semester.'),
(11, 3, 82, 84, 83, 83, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Indonesia pada Sumatif Tengah Semester.'),
(11, 4, 94, 92, 93, 93, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Matematika serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(11, 5, 81, 83, 82, 'Telah mencapai ketuntasan pada kompetensi dasar Ilmu Pengetahuan Alam (IPA), pertahankan ketelitian dan latihan mandiri.'),
(11, 6, 88, 86, 87, 87, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Sosial (IPS) pada Sumatif Tengah Semester.'),
(11, 7, 91, 89, 90, 90, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Inggris serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(11, 8, 83, 85, 84, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Jasmani, Olahraga, dan Kesehatan pada Sumatif Tengah Semester.'),
(11, 9, 79, 81, 80, 'Telah mencapai ketuntasan pada kompetensi dasar Informatika, pertahankan ketelitian dan latihan mandiri.'),
(11, 10, 90, 88, 89, 89, 'Menunjukkan penguasaan baik pada capaian pembelajaran Seni Budaya dan Prakarya pada Sumatif Tengah Semester.'),
(11, 11, 85, 83, 84, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Daerah (Muatan Lokal) pada Sumatif Tengah Semester.'),
(12, 1, 87, 85, 86, 86, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Agama dan Budi Pekerti pada Sumatif Tengah Semester.'),
(12, 2, 80, 82, 81, 'Telah mencapai ketuntasan pada kompetensi dasar Pendidikan Pancasila, pertahankan ketelitian dan latihan mandiri.'),
(12, 3, 93, 91, 92, 92, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Indonesia serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(12, 4, 75, 77, 76, 'Telah mencapai ketuntasan pada kompetensi dasar Matematika, pertahankan ketelitian dan latihan mandiri.'),
(12, 5, 89, 87, 88, 88, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Alam (IPA) pada Sumatif Tengah Semester.'),
(12, 6, 82, 84, 83, 83, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Sosial (IPS) pada Sumatif Tengah Semester.'),
(12, 7, 88, 86, 87, 87, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Inggris pada Sumatif Tengah Semester.'),
(12, 8, 95, 93, 94, 94, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Jasmani, Olahraga, dan Kesehatan serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(12, 9, 81, 83, 82, 'Telah mencapai ketuntasan pada kompetensi dasar Informatika, pertahankan ketelitian dan latihan mandiri.'),
(12, 10, 78, 80, 79, 79, 'Telah mencapai ketuntasan pada kompetensi dasar Seni Budaya dan Prakarya, pertahankan ketelitian dan latihan mandiri.'),
(12, 11, 90, 88, 89, 89, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Daerah (Muatan Lokal) pada Sumatif Tengah Semester.'),
(13, 1, 81, 83, 82, 82, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Agama dan Budi Pekerti pada Sumatif Tengah Semester.'),
(13, 2, 92, 90, 91, 91, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Pancasila serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(13, 3, 79, 81, 80, 'Telah mencapai ketuntasan pada kompetensi dasar Bahasa Indonesia, pertahankan ketelitian dan latihan mandiri.'),
(13, 4, 86, 84, 85, 'Telah mencapai ketuntasan pada kompetensi dasar Matematika, pertahankan ketelitian dan latihan mandiri.'),
(13, 5, 94, 92, 93, 93, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Ilmu Pengetahuan Alam (IPA) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(13, 6, 80, 82, 81, 'Telah mencapai ketuntasan pada kompetensi dasar Ilmu Pengetahuan Sosial (IPS), pertahankan ketelitian dan latihan mandiri.'),
(13, 7, 88, 86, 87, 'Telah mencapai ketuntasan pada kompetensi dasar Bahasa Inggris, pertahankan ketelitian dan latihan mandiri.'),
(13, 8, 76, 78, 77, 'Telah mencapai ketuntasan pada kompetensi dasar Pendidikan Jasmani, Olahraga, dan Kesehatan, pertahankan ketelitian dan latihan mandiri.'),
(13, 9, 83, 85, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Informatika pada Sumatif Tengah Semester.'),
(13, 10, 90, 88, 89, 'Menunjukkan penguasaan baik pada capaian pembelajaran Seni Budaya dan Prakarya pada Sumatif Tengah Semester.'),
(13, 11, 82, 84, 83, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Daerah (Muatan Lokal) pada Sumatif Tengah Semester.'),
(14, 1, 91, 89, 90, 90, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Agama dan Budi Pekerti serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(14, 2, 84, 86, 85, 85, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Pancasila pada Sumatif Tengah Semester.'),
(14, 3, 96, 94, 95, 95, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Indonesia serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(14, 4, 79, 81, 80, 80, 'Telah mencapai ketuntasan pada kompetensi dasar Matematika, pertahankan ketelitian dan latihan mandiri.'),
(14, 5, 87, 85, 86, 86, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Alam (IPA) pada Sumatif Tengah Semester.'),
(14, 6, 93, 91, 92, 92, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Ilmu Pengetahuan Sosial (IPS) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(14, 7, 85, 83, 84, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Inggris pada Sumatif Tengah Semester.'),
(14, 8, 90, 88, 89, 89, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Jasmani, Olahraga, dan Kesehatan pada Sumatif Tengah Semester.'),
(14, 9, 81, 83, 82, 82, 'Menunjukkan penguasaan baik pada capaian pembelajaran Informatika pada Sumatif Tengah Semester.'),
(14, 10, 94, 92, 93, 93, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Seni Budaya dan Prakarya serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(14, 11, 86, 84, 85, 85, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Daerah (Muatan Lokal) pada Sumatif Tengah Semester.'),
(15, 1, 78, 80, 79, 79, 'Telah mencapai ketuntasan pada kompetensi dasar Pendidikan Agama dan Budi Pekerti, pertahankan ketelitian dan latihan mandiri.'),
(15, 2, 91, 89, 90, 90, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Pancasila serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(15, 3, 83, 85, 84, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Indonesia pada Sumatif Tengah Semester.'),
(15, 4, 95, 93, 94, 94, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Matematika serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(15, 5, 80, 82, 81, 81, 'Telah mencapai ketuntasan pada kompetensi dasar Ilmu Pengetahuan Alam (IPA), pertahankan ketelitian dan latihan mandiri.'),
(15, 6, 88, 86, 87, 87, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Sosial (IPS) pada Sumatif Tengah Semester.'),
(15, 7, 92, 90, 91, 91, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Inggris serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(15, 8, 84, 82, 83, 83, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Jasmani, Olahraga, dan Kesehatan pada Sumatif Tengah Semester.'),
(15, 9, 77, 79, 78, 78, 'Telah mencapai ketuntasan pada kompetensi dasar Informatika, pertahankan ketelitian dan latihan mandiri.'),
(15, 10, 90, 88, 89, 89, 'Menunjukkan penguasaan baik pada capaian pembelajaran Seni Budaya dan Prakarya pada Sumatif Tengah Semester.'),
(15, 11, 82, 84, 83, 83, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Daerah (Muatan Lokal) pada Sumatif Tengah Semester.'),
(16, 1, 89, 87, 88, 88, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Agama dan Budi Pekerti pada Sumatif Tengah Semester.'),
(16, 2, 81, 83, 82, 82, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Pancasila pada Sumatif Tengah Semester.'),
(16, 3, 94, 92, 93, 93, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Indonesia serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(16, 4, 76, 78, 77, 77, 'Telah mencapai ketuntasan pada kompetensi dasar Matematika, pertahankan ketelitian dan latihan mandiri.'),
(16, 5, 87, 85, 86, 86, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Alam (IPA) pada Sumatif Tengah Semester.'),
(16, 6, 80, 82, 81, 'Telah mencapai ketuntasan pada kompetensi dasar Ilmu Pengetahuan Sosial (IPS), pertahankan ketelitian dan latihan mandiri.'),
(16, 7, 89, 87, 88, 88, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Inggris pada Sumatif Tengah Semester.'),
(16, 8, 92, 90, 91, 91, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Jasmani, Olahraga, dan Kesehatan serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(16, 9, 83, 85, 84, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Informatika pada Sumatif Tengah Semester.'),
(16, 10, 78, 80, 79, 79, 'Telah mencapai ketuntasan pada kompetensi dasar Seni Budaya dan Prakarya, pertahankan ketelitian dan latihan mandiri.'),
(16, 11, 91, 89, 90, 90, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Daerah (Muatan Lokal) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(17, 1, 83, 85, 84, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Agama dan Budi Pekerti pada Sumatif Tengah Semester.'),
(17, 2, 90, 88, 89, 89, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Pancasila pada Sumatif Tengah Semester.'),
(17, 3, 78, 80, 79, 79, 'Telah mencapai ketuntasan pada kompetensi dasar Bahasa Indonesia, pertahankan ketelitian dan latihan mandiri.'),
(17, 4, 87, 85, 86, 86, 'Menunjukkan penguasaan baik pada capaian pembelajaran Matematika pada Sumatif Tengah Semester.'),
(17, 5, 94, 92, 93, 93, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Ilmu Pengetahuan Alam (IPA) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(17, 6, 81, 83, 82, 82, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Sosial (IPS) pada Sumatif Tengah Semester.'),
(17, 7, 88, 86, 87, 87, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Inggris pada Sumatif Tengah Semester.'),
(17, 8, 95, 93, 94, 94, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Jasmani, Olahraga, dan Kesehatan serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(17, 9, 82, 84, 83, 83, 'Menunjukkan penguasaan baik pada capaian pembelajaran Informatika pada Sumatif Tengah Semester.'),
(17, 10, 89, 87, 88, 88, 'Menunjukkan penguasaan baik pada capaian pembelajaran Seni Budaya dan Prakarya pada Sumatif Tengah Semester.'),
(17, 11, 93, 91, 92, 92, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Daerah (Muatan Lokal) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(18, 1, 91, 89, 90, 90, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Agama dan Budi Pekerti serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(18, 2, 82, 84, 83, 83, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Pancasila pada Sumatif Tengah Semester.'),
(18, 3, 96, 94, 95, 95, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Indonesia serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(18, 4, 77, 79, 78, 78, 'Telah mencapai ketuntasan pada kompetensi dasar Matematika, pertahankan ketelitian dan latihan mandiri.'),
(18, 5, 86, 84, 85, 85, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Alam (IPA) pada Sumatif Tengah Semester.'),
(18, 6, 92, 90, 91, 91, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Ilmu Pengetahuan Sosial (IPS) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(18, 7, 84, 82, 83, 'Telah mencapai ketuntasan pada kompetensi dasar Bahasa Inggris, pertahankan ketelitian dan latihan mandiri.'),
(18, 8, 91, 89, 90, 90, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Jasmani, Olahraga, dan Kesehatan serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(18, 9, 80, 82, 81, 'Telah mencapai ketuntasan pada kompetensi dasar Informatika, pertahankan ketelitian dan latihan mandiri.'),
(18, 10, 95, 93, 94, 94, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Seni Budaya dan Prakarya serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(18, 11, 85, 83, 84, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Daerah (Muatan Lokal) pada Sumatif Tengah Semester.'),
(19, 1, 77, 79, 78, 78, 'Telah mencapai ketuntasan pada kompetensi dasar Pendidikan Agama dan Budi Pekerti, pertahankan ketelitian dan latihan mandiri.'),
(19, 2, 92, 90, 91, 91, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Pancasila serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(19, 3, 84, 82, 83, 83, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Indonesia pada Sumatif Tengah Semester.'),
(19, 4, 93, 91, 92, 92, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Matematika serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(19, 5, 80, 82, 81, 'Telah mencapai ketuntasan pada kompetensi dasar Ilmu Pengetahuan Alam (IPA), pertahankan ketelitian dan latihan mandiri.'),
(19, 6, 89, 87, 88, 88, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Sosial (IPS) pada Sumatif Tengah Semester.'),
(19, 7, 94, 92, 93, 93, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Inggris serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(19, 8, 82, 84, 83, 'Telah mencapai ketuntasan pada kompetensi dasar Pendidikan Jasmani, Olahraga, dan Kesehatan, pertahankan ketelitian dan latihan mandiri.'),
(19, 9, 76, 78, 77, 77, 'Telah mencapai ketuntasan pada kompetensi dasar Informatika, pertahankan ketelitian dan latihan mandiri.'),
(19, 10, 89, 87, 88, 88, 'Menunjukkan penguasaan baik pada capaian pembelajaran Seni Budaya dan Prakarya pada Sumatif Tengah Semester.'),
(19, 11, 81, 83, 82, 82, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Daerah (Muatan Lokal) pada Sumatif Tengah Semester.'),
(20, 1, 88, 86, 87, 87, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Agama dan Budi Pekerti pada Sumatif Tengah Semester.'),
(20, 2, 80, 82, 81, 'Telah mencapai ketuntasan pada kompetensi dasar Pendidikan Pancasila, pertahankan ketelitian dan latihan mandiri.'),
(20, 3, 95, 93, 94, 94, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Indonesia serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(20, 4, 75, 77, 76, 'Telah mencapai ketuntasan pada kompetensi dasar Matematika, pertahankan ketelitian dan latihan mandiri.'),
(20, 5, 86, 84, 85, 85, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Alam (IPA) pada Sumatif Tengah Semester.'),
(20, 6, 91, 89, 90, 90, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Ilmu Pengetahuan Sosial (IPS) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(20, 7, 82, 84, 83, 'Telah mencapai ketuntasan pada kompetensi dasar Bahasa Inggris, pertahankan ketelitian dan latihan mandiri.'),
(20, 8, 93, 91, 92, 92, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Jasmani, Olahraga, dan Kesehatan serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(20, 9, 83, 85, 84, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Informatika pada Sumatif Tengah Semester.'),
(20, 10, 79, 81, 80, 80, 'Telah mencapai ketuntasan pada kompetensi dasar Seni Budaya dan Prakarya, pertahankan ketelitian dan latihan mandiri.'),
(20, 11, 92, 90, 91, 91, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Daerah (Muatan Lokal) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(21, 1, 82, 84, 83, 83, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Agama dan Budi Pekerti pada Sumatif Tengah Semester.'),
(21, 2, 91, 89, 90, 90, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Pancasila serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(21, 3, 79, 81, 80, 'Telah mencapai ketuntasan pada kompetensi dasar Bahasa Indonesia, pertahankan ketelitian dan latihan mandiri.'),
(21, 4, 88, 86, 87, 87, 'Menunjukkan penguasaan baik pada capaian pembelajaran Matematika pada Sumatif Tengah Semester.'),
(21, 5, 95, 93, 94, 94, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Ilmu Pengetahuan Alam (IPA) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(21, 6, 81, 83, 82, 'Telah mencapai ketuntasan pada kompetensi dasar Ilmu Pengetahuan Sosial (IPS), pertahankan ketelitian dan latihan mandiri.'),
(21, 7, 89, 87, 88, 88, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Inggris pada Sumatif Tengah Semester.'),
(21, 8, 94, 92, 93, 93, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Jasmani, Olahraga, dan Kesehatan serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(21, 9, 83, 85, 84, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Informatika pada Sumatif Tengah Semester.'),
(21, 10, 90, 88, 89, 89, 'Menunjukkan penguasaan baik pada capaian pembelajaran Seni Budaya dan Prakarya pada Sumatif Tengah Semester.'),
(21, 11, 93, 91, 92, 92, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Daerah (Muatan Lokal) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(22, 1, 90, 88, 89, 89, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Agama dan Budi Pekerti pada Sumatif Tengah Semester.'),
(22, 2, 84, 86, 85, 85, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Pancasila pada Sumatif Tengah Semester.'),
(22, 3, 96, 94, 95, 95, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Indonesia serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(22, 4, 79, 81, 80, 'Telah mencapai ketuntasan pada kompetensi dasar Matematika, pertahankan ketelitian dan latihan mandiri.'),
(22, 5, 88, 86, 87, 87, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Alam (IPA) pada Sumatif Tengah Semester.'),
(22, 6, 92, 90, 91, 91, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Ilmu Pengetahuan Sosial (IPS) serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(22, 7, 85, 83, 84, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Inggris pada Sumatif Tengah Semester.'),
(22, 8, 91, 89, 90, 90, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Jasmani, Olahraga, dan Kesehatan serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(22, 9, 82, 84, 83, 83, 'Menunjukkan penguasaan baik pada capaian pembelajaran Informatika pada Sumatif Tengah Semester.'),
(22, 10, 94, 92, 93, 93, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Seni Budaya dan Prakarya serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(22, 11, 86, 84, 85, 85, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Daerah (Muatan Lokal) pada Sumatif Tengah Semester.'),
(23, 1, 78, 80, 79, 79, 'Telah mencapai ketuntasan pada kompetensi dasar Pendidikan Agama dan Budi Pekerti, pertahankan ketelitian dan latihan mandiri.'),
(23, 2, 93, 91, 92, 92, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Pancasila serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(23, 3, 83, 85, 84, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Indonesia pada Sumatif Tengah Semester.'),
(23, 4, 95, 93, 94, 94, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Matematika serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(23, 5, 81, 83, 82, 'Telah mencapai ketuntasan pada kompetensi dasar Ilmu Pengetahuan Alam (IPA), pertahankan ketelitian dan latihan mandiri.'),
(23, 6, 89, 87, 88, 88, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Sosial (IPS) pada Sumatif Tengah Semester.'),
(23, 7, 92, 90, 91, 91, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Inggris serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(23, 8, 96, 93, 93, 94, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Pendidikan Jasmani, Olahraga, dan Kesehatan serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(23, 9, 82, 84, 85, 84, 'Menunjukkan penguasaan baik pada capaian pembelajaran Informatika pada Sumatif Tengah Semester.'),
(23, 10, 94, 96, 93, 95, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Seni Budaya dan Prakarya serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(23, 11, 85, 87, 85, 85, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Daerah (Muatan Lokal) pada Sumatif Tengah Semester.'),
(24, 1, 88, 86, 88, 87, 'Menunjukkan penguasaan baik pada capaian pembelajaran Pendidikan Agama dan Budi Pekerti pada Sumatif Tengah Semester.'),
(24, 2, 70, 68, 66, 68, 'Memerlukan bimbingan lanjutan pada materi esensial Pendidikan Pancasila untuk mencapai kriteria ketuntasan minimal (78).'),
(24, 3, 86, 89, 88, 88, 'Menunjukkan penguasaan baik pada capaian pembelajaran Bahasa Indonesia pada Sumatif Tengah Semester.'),
(24, 4, 69, 72, 72, 70, 'Memerlukan bimbingan lanjutan pada materi esensial Matematika untuk mencapai kriteria ketuntasan minimal (72).'),
(24, 5, 89, 87, 88, 89, 'Menunjukkan penguasaan baik pada capaian pembelajaran Ilmu Pengetahuan Alam (IPA) pada Sumatif Tengah Semester.'),
(24, 6, 80, 78, 80, 79, 'Telah mencapai ketuntasan pada kompetensi dasar Ilmu Pengetahuan Sosial (IPS), pertahankan ketelitian dan latihan mandiri.'),
(24, 7, 92, 90, 88, 90, 'Menunjukkan penguasaan sangat baik dan konsisten pada materi Bahasa Inggris serta mampu mengaplikasikan konsep dalam pemecahan masalah.'),
(24, 8, 78, 81, 80, 80, 'Telah mencapai ketuntasan pada kompetensi dasar Pendidikan Jasmani, Olahraga, dan Kesehatan, pertahankan ketelitian dan latihan mandiri.');

-- Data awal tabel `ketidakhadiran`
INSERT INTO `ketidakhadiran` (`siswa_id`, `sakit`, `izin`, `alpha`, `catatan_wali_kelas`) VALUES
(1, 1, 1, 0, 'Prestasi akademik sangat stabil. Terus pertahankan semangat belajar dan partisipasi diskusi.'),
(2, 0, 0, 0, 'Menunjukkan sikap belajar yang aktif, disiplin, dan bertanggung jawab di kelas.'),
(3, 0, 0, 0, 'Menunjukkan sikap belajar yang aktif, disiplin, dan bertanggung jawab di kelas.'),
(4, 0, 0, 0, 'Prestasi akademik sangat stabil. Terus pertahankan semangat belajar dan partisipasi diskusi.'),
(5, 1, 0, 0, 'Menunjukkan sikap belajar yang aktif, disiplin, dan bertanggung jawab di kelas.'),
(6, 0, 1, 1, 'Perlu meningkatkan kedisiplinan kehadiran serta komunikasi antara orang tua dan wali kelas.'),
(7, 0, 0, 0, 'Prestasi akademik sangat stabil. Terus pertahankan semangat belajar dan partisipasi diskusi.'),
(8, 2, 0, 0, 'Menunjukkan sikap belajar yang aktif, disiplin, dan bertanggung jawab di kelas.'),
(9, 1, 0, 0, 'Menunjukkan sikap belajar yang aktif, disiplin, dan bertanggung jawab di kelas.'),
(10, 0, 0, 0, 'Prestasi akademik sangat stabil. Terus pertahankan semangat belajar dan partisipasi diskusi.'),
(11, 0, 1, 0, 'Menunjukkan sikap belajar yang aktif, disiplin, dan bertanggung jawab di kelas.'),
(12, 0, 0, 0, 'Menunjukkan sikap belajar yang aktif, disiplin, dan bertanggung jawab di kelas.'),
(13, 1, 0, 0, 'Prestasi akademik sangat stabil. Terus pertahankan semangat belajar dan partisipasi diskusi.'),
(14, 0, 0, 0, 'Menunjukkan sikap belajar yang aktif, disiplin, dan bertanggung jawab di kelas.'),
(15, 2, 0, 0, 'Menunjukkan sikap belajar yang aktif, disiplin, dan bertanggung jawab di kelas.'),
(16, 0, 1, 1, 'Perlu meningkatkan kedisiplinan kehadiran serta komunikasi antara orang tua dan wali kelas.'),
(17, 1, 0, 0, 'Menunjukkan sikap belajar yang aktif, disiplin, dan bertanggung jawab di kelas.'),
(18, 0, 0, 0, 'Menunjukkan sikap belajar yang aktif, disiplin, dan bertanggung jawab di kelas.'),
(19, 0, 0, 0, 'Prestasi akademik sangat stabil. Terus pertahankan semangat belajar dan partisipasi diskusi.'),
(20, 0, 0, 0, 'Menunjukkan sikap belajar yang aktif, disiplin, dan bertanggung jawab di kelas.'),
(21, 1, 1, 0, 'Menunjukkan sikap belajar yang aktif, disiplin, dan bertanggung jawab di kelas.'),
(22, 2, 0, 0, 'Prestasi akademik sangat stabil. Terus pertahankan semangat belajar dan partisipasi diskusi.'),
(23, 0, 0, 0, 'Menunjukkan sikap belajar yang aktif, disiplin, dan bertanggung jawab di kelas.'),
(24, 0, 0, 0, 'Menunjukkan sikap belajar yang aktif, disiplin, dan bertanggung jawab di kelas.');

-- Penyesuaian AUTO_INCREMENT
ALTER TABLE `users` MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;
ALTER TABLE `wali_kelas` MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;
ALTER TABLE `kelas` MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;
ALTER TABLE `siswa` MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=25;
ALTER TABLE `mapel` MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;
ALTER TABLE `nilai_sts` MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=265;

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
