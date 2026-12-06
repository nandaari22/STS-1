# SiSTS SMP — Versi PHP Native & MySQL (Setiap Menu Terpisah)

Direktori utama aplikasi ini berisi sistem **SiSTS SMP (Sistem Penilaian Sumatif Tengah Semester)** versi **PHP 8+ & MySQL/MariaDB** dengan arsitektur halaman terpisah untuk setiap menu, siap dijalankan di **XAMPP**, **Laragon**, maupun **cPanel**.

## Struktur File (Setiap Menu Terpisah)
- `index.php` — Pengarah awal ke halaman login / dashboard
- `login.php` & `logout.php` — Portal masuk Guru/Operator dan Siswa
- `dashboard.php` — Menu Dashboard ringkasan akademik & progres nilai
- `data_kelas.php` — Menu Data Kelas (CRUD + Impor & Template Excel)
- `data_siswa.php` — Menu Data Siswa (Filter kelas + CRUD + Impor & Template Excel)
- `data_wali_kelas.php` — Menu Data Wali Kelas (CRUD + Impor & Template Excel)
- `input_nilai.php` — Menu Input Data Nilai STS (sorot merah `< 70`, status `Data belum tersimpan` / `Data tersimpan`, Impor Excel wajib sesuai mapel)
- `input_ketidakhadiran.php` — Menu Input Ketidakhadiran & Catatan Wali Kelas
- `cetak_rapor.php` — Menu Cetak Rapor STS (1 Siswa / Full 1 Kelas, A4 / F4, nilai angka hitam, Cetak & Simpan PDF)
- `pengaturan.php` — Menu Pengaturan Aplikasi, Logo, & Kop Rapor Baris 1–7
- `config/database.php` — Koneksi PDO MySQL + proteksi CSRF & escaping
- `includes/auth.php`, `includes/layout_top.php`, `includes/layout_bottom.php` — Sesi login dan tata letak bersama
- `database.sql` — Skema MySQL & data awal siap impor ke database `STS` (kompatibel penuh phpMyAdmin lokal & cPanel)

## Cara Menjalankan di Lokal (XAMPP / Laragon) & Hosting
1. Salin seluruh folder proyek ini ke direktori web server Anda (misal `C:\xampp\htdocs\sists` atau `C:\laragon\www\sists`).
2. Jalankan Apache dan MySQL.
3. Di **phpMyAdmin**, buat database baru bernama `STS` (collation `utf8mb4_unicode_ci`), klik database `STS` tersebut di sidebar kiri, lalu buka tab **Import**, pilih file `database.sql`, dan klik **Kirim / Go**.
4. Sesuaikan host, user, dan password MySQL di `config/database.php` jika diperlukan (bawaan: host `localhost`, database `STS`, user `root`, password kosong).
5. Buka browser ke `http://localhost/sists/`.
