<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';
require_teacher();

$pdo = get_pdo();
ensure_users_table($pdo);

$schoolProfile = get_school_profile($pdo);
$activeMenu = 'pengaturan';
$pageTitle = 'Pengaturan & Sandi';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? 'save_settings';

    if ($action === 'change_admin_password') {
        $oldPass = (string) ($_POST['old_password'] ?? '');
        $newPass = (string) ($_POST['new_password'] ?? '');
        $confirmPass = (string) ($_POST['confirm_password'] ?? '');

        if ($oldPass === '' || $newPass === '' || $confirmPass === '') {
            set_flash('error', 'Semua kolom sandi Admin wajib diisi.');
        } elseif (strlen($newPass) < 4) {
            set_flash('error', 'Sandi baru Admin minimal 4 karakter.');
        } elseif ($newPass !== $confirmPass) {
            set_flash('error', 'Konfirmasi sandi baru Admin tidak cocok.');
        } else {
            $stmt = $pdo->prepare("SELECT * FROM users WHERE username = 'admin' LIMIT 1");
            $stmt->execute();
            $uRow = $stmt->fetch();
            if ($uRow && password_verify($oldPass, (string) $uRow['password_hash'])) {
                $newHash = password_hash($newPass, PASSWORD_DEFAULT);
                $upd = $pdo->prepare("UPDATE users SET password_hash = ? WHERE username = 'admin'");
                $upd->execute([$newHash]);
                set_flash('success', 'Kata sandi akun Administrator berhasil diperbarui!');
            } else {
                set_flash('error', 'Kata sandi lama Administrator salah.');
            }
        }
        redirect_to('pengaturan.php');
    }

    if ($action === 'change_guru_password') {
        $oldPass = (string) ($_POST['old_password'] ?? '');
        $newPass = (string) ($_POST['new_password'] ?? '');
        $confirmPass = (string) ($_POST['confirm_password'] ?? '');

        if ($oldPass === '' || $newPass === '' || $confirmPass === '') {
            set_flash('error', 'Semua kolom sandi Guru wajib diisi.');
        } elseif (strlen($newPass) < 4) {
            set_flash('error', 'Sandi baru Guru minimal 4 karakter.');
        } elseif ($newPass !== $confirmPass) {
            set_flash('error', 'Konfirmasi sandi baru Guru tidak cocok.');
        } else {
            $stmt = $pdo->prepare("SELECT * FROM users WHERE username = 'guru' LIMIT 1");
            $stmt->execute();
            $uRow = $stmt->fetch();
            if ($uRow && password_verify($oldPass, (string) $uRow['password_hash'])) {
                $newHash = password_hash($newPass, PASSWORD_DEFAULT);
                $upd = $pdo->prepare("UPDATE users SET password_hash = ? WHERE username = 'guru'");
                $upd->execute([$newHash]);
                set_flash('success', 'Kata sandi akun Guru berhasil diperbarui!');
            } else {
                set_flash('error', 'Kata sandi lama Guru salah.');
            }
        }
        redirect_to('pengaturan.php');
    }

    if ($action === 'save_app_config') {
        $appName = trim((string) ($_POST['app_name'] ?? ''));
        $namaSekolah = trim((string) ($_POST['nama_sekolah'] ?? ''));
        $appLogo = trim((string) ($_POST['app_logo'] ?? ''));
        $stmt = $pdo->prepare('UPDATE sekolah SET app_name = ?, nama_sekolah = ?, app_logo = ? WHERE id = 1');
        $stmt->execute([
            $appName !== '' ? $appName : 'SiSTS SMP',
            $namaSekolah !== '' ? $namaSekolah : ($schoolProfile['nama_sekolah'] ?: 'SMP Negeri 1 Nusantara'),
            $appLogo,
        ]);
        set_flash('success', 'Pengaturan identitas sekolah, nama, dan logo aplikasi berhasil disimpan!');
        redirect_to('pengaturan.php');
    }

    if ($action === 'download_backup') {
        $payload = [
            'format' => 'sists-smp-mysql-backup-v1',
            'exported_at' => gmdate('c'),
            'sekolah' => $pdo->query('SELECT * FROM sekolah WHERE id = 1')->fetch() ?: null,
            'wali_kelas' => $pdo->query('SELECT * FROM wali_kelas ORDER BY id')->fetchAll(),
            'kelas' => $pdo->query('SELECT * FROM kelas ORDER BY id')->fetchAll(),
            'mapel' => $pdo->query('SELECT * FROM mapel ORDER BY urutan, id')->fetchAll(),
            'siswa' => $pdo->query('SELECT * FROM siswa ORDER BY id')->fetchAll(),
            'nilai_sts' => $pdo->query('SELECT * FROM nilai_sts ORDER BY id')->fetchAll(),
            'ketidakhadiran' => $pdo->query('SELECT * FROM ketidakhadiran ORDER BY siswa_id')->fetchAll(),
        ];
        $dateStr = date('Y-m-d');
        while (ob_get_level() > 0) {
            ob_end_clean();
        }
        header('Content-Type: application/json; charset=utf-8');
        header('Content-Disposition: attachment; filename="sists-smp-backup-' . $dateStr . '.json"');
        echo json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'restore_backup') {
        $file = $_FILES['backup_file'] ?? null;
        if (!is_array($file) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_uploaded_file((string) ($file['tmp_name'] ?? ''))) {
            set_flash('error', 'Gagal membaca file backup. Pastikan file JSON dipilih dengan benar.');
            redirect_to('pengaturan.php');
        }
        $rawJson = (string) file_get_contents((string) $file['tmp_name']);
        $parsed = json_decode($rawJson, true);
        if (!is_array($parsed)) {
            set_flash('error', 'Gagal memulihkan database: file bukan format JSON yang valid.');
            redirect_to('pengaturan.php');
        }

        $isMysqlFormat = isset($parsed['kelas'], $parsed['siswa'], $parsed['mapel'], $parsed['wali_kelas']);
        $isReactFormat = isset($parsed['classes'], $parsed['students'], $parsed['subjects'], $parsed['teachers']);

        if (!$isMysqlFormat && !$isReactFormat) {
            set_flash('error', 'Gagal memulihkan database: Format file JSON backup tidak valid untuk sistem SiSTS SMP.');
            redirect_to('pengaturan.php');
        }

        try {
            $pdo->exec('SET FOREIGN_KEY_CHECKS = 0');
            $pdo->beginTransaction();

            $pdo->exec('DELETE FROM ketidakhadiran');
            $pdo->exec('DELETE FROM nilai_sts');
            $pdo->exec('DELETE FROM siswa');
            $pdo->exec('DELETE FROM kelas');
            $pdo->exec('DELETE FROM mapel');
            $pdo->exec('DELETE FROM wali_kelas');

            if ($isMysqlFormat) {
                if (!empty($parsed['sekolah']) && is_array($parsed['sekolah'])) {
                    $s = $parsed['sekolah'];
                    $updSekolah = $pdo->prepare("
                        UPDATE sekolah SET
                          nama_sekolah = ?, npsn = ?, alamat = ?, kelurahan = ?, kecamatan = ?,
                          kota = ?, provinsi = ?, telepon = ?, email = ?,
                          kepala_sekolah = ?, nip_kepala_sekolah = ?, tahun_ajaran = ?,
                          semester = ?, tanggal_rapor = ?, hari_efektif = ?,
                          app_name = ?, app_logo = ?, logo_kiri = ?, logo_kanan = ?,
                          kop_baris1 = ?, kop_baris2 = ?, kop_baris3 = ?, kop_baris4 = ?,
                          kop_baris5 = ?, kop_baris6 = ?, kop_baris7 = ?, kop_styles = ?
                        WHERE id = 1
                    ");
                    $updSekolah->execute([
                        (string) ($s['nama_sekolah'] ?? $schoolProfile['nama_sekolah']),
                        (string) ($s['npsn'] ?? $schoolProfile['npsn']),
                        (string) ($s['alamat'] ?? $schoolProfile['alamat']),
                        (string) ($s['kelurahan'] ?? ''),
                        (string) ($s['kecamatan'] ?? $schoolProfile['kecamatan']),
                        (string) ($s['kota'] ?? $schoolProfile['kota']),
                        (string) ($s['provinsi'] ?? $schoolProfile['provinsi']),
                        (string) ($s['telepon'] ?? ''),
                        (string) ($s['email'] ?? ''),
                        (string) ($s['kepala_sekolah'] ?? $schoolProfile['kepala_sekolah']),
                        (string) ($s['nip_kepala_sekolah'] ?? ''),
                        (string) ($s['tahun_ajaran'] ?? $schoolProfile['tahun_ajaran']),
                        (($s['semester'] ?? 'Ganjil') === 'Genap') ? 'Genap' : 'Ganjil',
                        (string) ($s['tanggal_rapor'] ?? $schoolProfile['tanggal_rapor']),
                        (int) ($s['hari_efektif'] ?? 62),
                        (string) ($s['app_name'] ?? 'SiSTS SMP'),
                        (string) ($s['app_logo'] ?? ''),
                        (string) ($s['logo_kiri'] ?? ''),
                        (string) ($s['logo_kanan'] ?? ''),
                        (string) ($s['kop_baris1'] ?? ''),
                        (string) ($s['kop_baris2'] ?? ''),
                        (string) ($s['kop_baris3'] ?? ''),
                        (string) ($s['kop_baris4'] ?? ''),
                        (string) ($s['kop_baris5'] ?? ''),
                        (string) ($s['kop_baris6'] ?? ''),
                        (string) ($s['kop_baris7'] ?? ''),
                        is_array($s['kop_styles'] ?? null)
                            ? (json_encode($s['kop_styles']) ?: json_encode(default_kop_styles()))
                            : (string) ($s['kop_styles'] ?? json_encode(default_kop_styles())),
                    ]);
                }

                $insWali = $pdo->prepare('INSERT INTO wali_kelas (id, nip, nama, jenis_kelamin, mata_pelajaran_ampuan, telepon, email, status_kepegawaian) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
                foreach ($parsed['wali_kelas'] as $w) {
                    $insWali->execute([
                        (int) $w['id'],
                        (string) ($w['nip'] ?? ''),
                        (string) ($w['nama'] ?? ''),
                        (($w['jenis_kelamin'] ?? 'P') === 'L') ? 'L' : 'P',
                        (string) ($w['mata_pelajaran_ampuan'] ?? '-'),
                        (string) ($w['telepon'] ?? ''),
                        (string) ($w['email'] ?? ''),
                        in_array($w['status_kepegawaian'] ?? 'PNS', ['PNS', 'PPPK', 'GTY'], true) ? $w['status_kepegawaian'] : 'PNS',
                    ]);
                }

                $insKelas = $pdo->prepare('INSERT INTO kelas (id, nama_kelas, tingkat, wali_kelas_id, ruang, kapasitas, tahun_ajaran) VALUES (?, ?, ?, ?, ?, ?, ?)');
                foreach ($parsed['kelas'] as $k) {
                    $insKelas->execute([
                        (int) $k['id'],
                        (string) ($k['nama_kelas'] ?? ''),
                        (int) ($k['tingkat'] ?? 7),
                        isset($k['wali_kelas_id']) && $k['wali_kelas_id'] !== '' && (int) $k['wali_kelas_id'] > 0 ? (int) $k['wali_kelas_id'] : null,
                        (string) ($k['ruang'] ?? ''),
                        (int) ($k['kapasitas'] ?? 32),
                        (string) ($k['tahun_ajaran'] ?? $schoolProfile['tahun_ajaran']),
                    ]);
                }

                $insMapel = $pdo->prepare('INSERT INTO mapel (id, kode, nama, kelompok, kktp, urutan) VALUES (?, ?, ?, ?, ?, ?)');
                foreach ($parsed['mapel'] as $m) {
                    $insMapel->execute([
                        (int) $m['id'],
                        (string) ($m['kode'] ?? ''),
                        (string) ($m['nama'] ?? ''),
                        (($m['kelompok'] ?? '') === 'Muatan Lokal') ? 'Muatan Lokal' : 'Mata Pelajaran Wajib',
                        (int) ($m['kktp'] ?? 75),
                        (int) ($m['urutan'] ?? 1),
                    ]);
                }

                $insSiswa = $pdo->prepare('INSERT INTO siswa (id, nis, nisn, nama, jenis_kelamin, tempat_lahir, tanggal_lahir, kelas_id, nama_orang_tua, alamat, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
                foreach ($parsed['siswa'] as $st) {
                    $insSiswa->execute([
                        (int) $st['id'],
                        (string) ($st['nis'] ?? ''),
                        (string) ($st['nisn'] ?? ''),
                        (string) ($st['nama'] ?? ''),
                        (($st['jenis_kelamin'] ?? 'L') === 'P') ? 'P' : 'L',
                        (string) ($st['tempat_lahir'] ?? ''),
                        !empty($st['tanggal_lahir']) ? (string) $st['tanggal_lahir'] : null,
                        isset($st['kelas_id']) && $st['kelas_id'] !== '' && (int) $st['kelas_id'] > 0 ? (int) $st['kelas_id'] : null,
                        (string) ($st['nama_orang_tua'] ?? '-'),
                        (string) ($st['alamat'] ?? ''),
                        (($st['status'] ?? 'Aktif') === 'Mutasi') ? 'Mutasi' : 'Aktif',
                    ]);
                }

                $insNilai = $pdo->prepare('INSERT INTO nilai_sts (siswa_id, mapel_id, tp1, tp2, tp3, sts, deskripsi) VALUES (?, ?, ?, ?, ?, ?, ?)');
                foreach (($parsed['nilai_sts'] ?? []) as $n) {
                    $insNilai->execute([
                        (int) $n['siswa_id'],
                        (int) $n['mapel_id'],
                        isset($n['tp1']) && $n['tp1'] !== null ? (int) $n['tp1'] : null,
                        isset($n['tp2']) && $n['tp2'] !== null ? (int) $n['tp2'] : null,
                        isset($n['tp3']) && $n['tp3'] !== null ? (int) $n['tp3'] : null,
                        isset($n['sts']) && $n['sts'] !== null ? (int) $n['sts'] : null,
                        isset($n['deskripsi']) && $n['deskripsi'] !== null ? (string) $n['deskripsi'] : null,
                    ]);
                }

                $insAbsen = $pdo->prepare('INSERT INTO ketidakhadiran (siswa_id, sakit, izin, alpha, catatan_wali_kelas) VALUES (?, ?, ?, ?, ?)');
                foreach (($parsed['ketidakhadiran'] ?? []) as $a) {
                    $insAbsen->execute([
                        (int) $a['siswa_id'],
                        max(0, (int) ($a['sakit'] ?? 0)),
                        max(0, (int) ($a['izin'] ?? 0)),
                        max(0, (int) ($a['alpha'] ?? 0)),
                        (string) ($a['catatan_wali_kelas'] ?? ''),
                    ]);
                }
            } else {
                // Dukungan pemulihan dari file backup JSON aplikasi web (React)
                if (!empty($parsed['profile']) && is_array($parsed['profile'])) {
                    $p = $parsed['profile'];
                    $kop = $p['kopRapor'] ?? [];
                    $updSekolah = $pdo->prepare("
                        UPDATE sekolah SET
                          nama_sekolah = ?, kepala_sekolah = ?, nip_kepala_sekolah = ?,
                          tahun_ajaran = ?, semester = ?, tanggal_rapor = ?, hari_efektif = ?,
                          app_name = ?, app_logo = ?, logo_kiri = ?, logo_kanan = ?,
                          kop_baris1 = ?, kop_baris2 = ?, kop_baris3 = ?, kop_baris4 = ?,
                          kop_baris5 = ?, kop_baris6 = ?, kop_baris7 = ?, kop_styles = ?
                        WHERE id = 1
                    ");
                    $updSekolah->execute([
                        (string) ($p['namaSekolah'] ?? $schoolProfile['nama_sekolah']),
                        (string) ($p['kepalaSekolah'] ?? $schoolProfile['kepala_sekolah']),
                        (string) ($p['nipKepalaSekolah'] ?? $schoolProfile['nip_kepala_sekolah']),
                        (string) ($p['tahunAjaran'] ?? $schoolProfile['tahun_ajaran']),
                        (($p['semester'] ?? 'Ganjil') === 'Genap') ? 'Genap' : 'Ganjil',
                        (string) ($p['tanggalRapor'] ?? $schoolProfile['tanggal_rapor']),
                        (int) ($p['hariEfektif'] ?? 62),
                        (string) ($p['appName'] ?? 'SiSTS SMP'),
                        (string) ($p['appLogo'] ?? ''),
                        (string) ($p['logoKiri'] ?? ''),
                        (string) ($p['logoKanan'] ?? ''),
                        (string) ($kop['baris1'] ?? $schoolProfile['kop_baris1']),
                        (string) ($kop['baris2'] ?? $schoolProfile['kop_baris2']),
                        (string) ($kop['baris3'] ?? $schoolProfile['kop_baris3']),
                        (string) ($kop['baris4'] ?? $schoolProfile['kop_baris4']),
                        (string) ($kop['baris5'] ?? $schoolProfile['kop_baris5']),
                        (string) ($kop['baris6'] ?? $schoolProfile['kop_baris6']),
                        (string) ($kop['baris7'] ?? $schoolProfile['kop_baris7']),
                            !empty($kop['styles'])
                                ? (is_string($kop['styles']) ? $kop['styles'] : json_safe($kop['styles']))
                                : json_safe(default_kop_styles()),
                    ]);
                }

                $teacherIdMap = [];
                $insWali = $pdo->prepare('INSERT INTO wali_kelas (nip, nama, jenis_kelamin, mata_pelajaran_ampuan, telepon, email, status_kepegawaian) VALUES (?, ?, ?, ?, ?, ?, ?)');
                foreach ((is_array($parsed['teachers'] ?? null) ? $parsed['teachers'] : []) as $t) {
                    if (!is_array($t)) continue;
                    $statusRaw = (string) ($t['statusKepegawaian'] ?? 'PNS');
                    $insWali->execute([
                        (string) ($t['nip'] ?? ''),
                        (string) ($t['nama'] ?? ''),
                        (($t['jenisKelamin'] ?? 'P') === 'L') ? 'L' : 'P',
                        (string) ($t['mataPelajaranAmpuan'] ?? '-'),
                        (string) ($t['telepon'] ?? ''),
                        (string) ($t['email'] ?? ''),
                        in_array($statusRaw, ['PNS', 'PPPK', 'GTY'], true) ? $statusRaw : 'PNS',
                    ]);
                    $teacherIdMap[(string) ($t['id'] ?? '')] = (int) $pdo->lastInsertId();
                }

                $classIdMap = [];
                $insKelas = $pdo->prepare('INSERT INTO kelas (nama_kelas, tingkat, wali_kelas_id, ruang, kapasitas, tahun_ajaran) VALUES (?, ?, ?, ?, ?, ?)');
                foreach ((is_array($parsed['classes'] ?? null) ? $parsed['classes'] : []) as $c) {
                    if (!is_array($c)) continue;
                    $oldWaliId = (string) ($c['waliKelasId'] ?? '');
                    $mappedWaliId = (int) ($teacherIdMap[$oldWaliId] ?? 0);
                    $insKelas->execute([
                        (string) ($c['namaKelas'] ?? ''),
                        (int) ($c['tingkat'] ?? 7),
                        $mappedWaliId > 0 ? $mappedWaliId : null,
                        (string) ($c['ruang'] ?? ''),
                        (int) ($c['kapasitas'] ?? 32),
                        (string) ($c['tahunAjaran'] ?? $schoolProfile['tahun_ajaran']),
                    ]);
                    $classIdMap[(string) ($c['id'] ?? '')] = (int) $pdo->lastInsertId();
                }

                $subjectIdMap = [];
                $insMapel = $pdo->prepare('INSERT INTO mapel (kode, nama, kelompok, kktp, urutan) VALUES (?, ?, ?, ?, ?)');
                foreach ((is_array($parsed['subjects'] ?? null) ? $parsed['subjects'] : []) as $sub) {
                    if (!is_array($sub)) continue;
                    $insMapel->execute([
                        (string) ($sub['kode'] ?? ''),
                        (string) ($sub['nama'] ?? ''),
                        (($sub['kelompok'] ?? '') === 'Muatan Lokal') ? 'Muatan Lokal' : 'Mata Pelajaran Wajib',
                        (int) ($sub['kktp'] ?? 75),
                        (int) ($sub['urutan'] ?? 1),
                    ]);
                    $subjectIdMap[(string) ($sub['id'] ?? '')] = (int) $pdo->lastInsertId();
                }

                $studentIdMap = [];
                $insSiswa = $pdo->prepare('INSERT INTO siswa (nis, nisn, nama, jenis_kelamin, tempat_lahir, tanggal_lahir, kelas_id, nama_orang_tua, alamat, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
                foreach ((is_array($parsed['students'] ?? null) ? $parsed['students'] : []) as $st) {
                    if (!is_array($st)) continue;
                    $oldClassId = (string) ($st['kelasId'] ?? '');
                    $mappedClassId = (int) ($classIdMap[$oldClassId] ?? 0);
                    $insSiswa->execute([
                        (string) ($st['nis'] ?? ''),
                        (string) ($st['nisn'] ?? ''),
                        (string) ($st['nama'] ?? ''),
                        (($st['jenisKelamin'] ?? 'L') === 'P') ? 'P' : 'L',
                        (string) ($st['tempatLahir'] ?? ''),
                        !empty($st['tanggalLahir']) ? (string) $st['tanggalLahir'] : null,
                        $mappedClassId > 0 ? $mappedClassId : null,
                        (string) ($st['namaOrangTua'] ?? '-'),
                        (string) ($st['alamat'] ?? ''),
                        (($st['status'] ?? 'Aktif') === 'Mutasi') ? 'Mutasi' : 'Aktif',
                    ]);
                    $studentIdMap[(string) ($st['id'] ?? '')] = (int) $pdo->lastInsertId();
                }

                $insNilai = $pdo->prepare('INSERT INTO nilai_sts (siswa_id, mapel_id, tp1, tp2, tp3, sts, deskripsi) VALUES (?, ?, ?, ?, ?, ?, ?)');
                foreach ((is_array($parsed['grades'] ?? null) ? $parsed['grades'] : []) as $g) {
                    if (!is_array($g)) continue;
                    $sid = (int) ($studentIdMap[(string) ($g['studentId'] ?? '')] ?? 0);
                    $mid = (int) ($subjectIdMap[(string) ($g['subjectId'] ?? '')] ?? 0);
                    if ($sid > 0 && $mid > 0) {
                        $insNilai->execute([
                            $sid,
                            $mid,
                            isset($g['tp1']) && $g['tp1'] !== null ? (int) $g['tp1'] : null,
                            isset($g['tp2']) && $g['tp2'] !== null ? (int) $g['tp2'] : null,
                            isset($g['tp3']) && $g['tp3'] !== null ? (int) $g['tp3'] : null,
                            isset($g['nilai']) && $g['nilai'] !== null ? (int) $g['nilai'] : null,
                            isset($g['deskripsi']) && $g['deskripsi'] !== null ? (string) $g['deskripsi'] : null,
                        ]);
                    }
                }

                $insAbsen = $pdo->prepare('INSERT INTO ketidakhadiran (siswa_id, sakit, izin, alpha, catatan_wali_kelas) VALUES (?, ?, ?, ?, ?)');
                foreach ((is_array($parsed['attendance'] ?? null) ? $parsed['attendance'] : []) as $a) {
                    if (!is_array($a)) continue;
                    $sid = (int) ($studentIdMap[(string) ($a['studentId'] ?? '')] ?? 0);
                    if ($sid > 0) {
                        $insAbsen->execute([
                            $sid,
                            max(0, (int) ($a['sakit'] ?? 0)),
                            max(0, (int) ($a['izin'] ?? 0)),
                            max(0, (int) ($a['alpha'] ?? 0)),
                            (string) ($a['catatanWaliKelas'] ?? ''),
                        ]);
                    }
                }
            }

            if ($pdo->inTransaction()) {
                $pdo->commit();
            }
            $pdo->exec('SET FOREIGN_KEY_CHECKS = 1');
            set_flash('success', 'Database berhasil dipulihkan (Restore) dari file backup!');
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            $pdo->exec('SET FOREIGN_KEY_CHECKS = 1');
            set_flash('error', 'Gagal memulihkan database: ' . $e->getMessage());
        }
        redirect_to('pengaturan.php');
    }

    if ($action === 'reset_database') {
        try {
            $pdo->exec('SET FOREIGN_KEY_CHECKS = 0');
            $pdo->beginTransaction();

            $pdo->exec('DELETE FROM ketidakhadiran');
            $pdo->exec('DELETE FROM nilai_sts');
            $pdo->exec('DELETE FROM siswa');
            $pdo->exec('DELETE FROM kelas');
            $pdo->exec('DELETE FROM mapel');
            $pdo->exec('DELETE FROM wali_kelas');

            $pdo->exec("
                UPDATE sekolah SET
                  nama_sekolah = 'SMP Negeri 1 Nusantara',
                  npsn = '20532184',
                  alamat = 'Jl. Pendidikan No. 45',
                  kelurahan = 'Menteng',
                  kecamatan = 'Menteng',
                  kota = 'Kota Jakarta Pusat',
                  provinsi = 'DKI Jakarta',
                  telepon = '(021) 3190-4421',
                  email = 'akademik@smpn1nusantara.sch.id',
                  kepala_sekolah = 'Dr. Hendra Wijaya, M.Pd.',
                  nip_kepala_sekolah = '19710412 199802 1 003',
                  tahun_ajaran = '2026/2027',
                  semester = 'Ganjil',
                  tanggal_rapor = '19 Oktober 2026',
                  hari_efektif = 62,
                  app_name = 'SiSTS SMP',
                  app_logo = '',
                  logo_kiri = '',
                  logo_kanan = '',
                  kop_baris1 = 'PEMERINTAH DKI JAKARTA · DINAS PENDIDIKAN',
                  kop_baris2 = 'SMP NEGERI 1 NUSANTARA',
                  kop_baris3 = 'Jl. Pendidikan No. 45, Kec. Menteng, Kota Jakarta Pusat · NPSN: 20532184',
                  kop_baris4 = 'Telp. (021) 3190-4421 · Email: akademik@smpn1nusantara.sch.id',
                  kop_baris5 = '',
                  kop_baris6 = 'LAPORAN HASIL BELAJAR SUMATIF TENGAH SEMESTER (STS)',
                  kop_baris7 = 'Kurikulum Merdeka · Fase D (Tingkat SMP)',
                  kop_styles = '{\"baris1\":{\"bold\":true,\"italic\":false,\"fontSize\":12},\"baris2\":{\"bold\":true,\"italic\":false,\"fontSize\":20},\"baris3\":{\"bold\":false,\"italic\":false,\"fontSize\":12},\"baris4\":{\"bold\":false,\"italic\":false,\"fontSize\":11},\"baris5\":{\"bold\":false,\"italic\":false,\"fontSize\":11},\"baris6\":{\"bold\":true,\"italic\":false,\"fontSize\":15},\"baris7\":{\"bold\":false,\"italic\":false,\"fontSize\":12}}'
                WHERE id = 1
            ");

            $pdo->exec("
                INSERT INTO wali_kelas (id, nip, nama, jenis_kelamin, mata_pelajaran_ampuan, telepon, email, status_kepegawaian) VALUES
                (1, '19840517 201001 2 014', 'Dra. Sri Wahyuni, M.Pd.', 'P', 'Bahasa Indonesia', '0812-8834-1092', 'sri.wahyuni@smpn1nusantara.sch.id', 'PNS'),
                (2, '19881103 201403 1 008', 'Budi Santoso, S.Pd.', 'L', 'Matematika', '0813-4419-7720', 'budi.santoso@smpn1nusantara.sch.id', 'PNS'),
                (3, '19910224 201903 2 011', 'Rina Kusumawati, S.Si., M.Pd.', 'P', 'Ilmu Pengetahuan Alam (IPA)', '0856-9012-3341', 'rina.kusuma@smpn1nusantara.sch.id', 'PNS'),
                (4, '19930715 202221 1 005', 'Ahmad Fauzi, S.Pd.', 'L', 'Ilmu Pengetahuan Sosial (IPS)', '0819-7721-5408', 'ahmad.fauzi@smpn1nusantara.sch.id', 'PPPK')
            ");

            $pdo->exec("
                INSERT INTO kelas (id, nama_kelas, tingkat, wali_kelas_id, ruang, kapasitas, tahun_ajaran) VALUES
                (1, 'VII-A', 7, 1, 'R.101', 32, '2026/2027'),
                (2, 'VII-B', 7, 4, 'R.102', 32, '2026/2027'),
                (3, 'VIII-A', 8, 2, 'R.201', 32, '2026/2027'),
                (4, 'IX-A', 9, 3, 'R.301', 32, '2026/2027')
            ");

            $pdo->exec("
                INSERT INTO mapel (id, kode, nama, kelompok, kktp, urutan) VALUES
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
                (11, 'BDR', 'Bahasa Daerah (Muatan Lokal)', 'Muatan Lokal', 75, 11)
            ");

            $pdo->exec("
                INSERT INTO siswa (id, nis, nisn, nama, jenis_kelamin, tempat_lahir, tanggal_lahir, kelas_id, nama_orang_tua, alamat, status) VALUES
                (1, '262707001', '0134829101', 'Alya Putri Ramadhani', 'P', 'Jakarta', '2014-05-14', 1, 'Irwan Setiawan', 'Jl. Cikini Raya No. 18, Jakarta Pusat', 'Aktif'),
                (2, '262707002', '0134829102', 'Bagas Aditya Pratama', 'L', 'Bekasi', '2014-02-22', 1, 'Hendra Pratama', 'Jl. Salemba Tengah No. 7, Jakarta Pusat', 'Aktif'),
                (3, '262707003', '0134829103', 'Citra Dewi Anggraini', 'P', 'Jakarta', '2014-08-09', 1, 'Bambang Anggraini', 'Jl. Kramat Kwitang No. 29, Jakarta Pusat', 'Aktif'),
                (4, '262707007', '0134829107', 'Gita Savitri Maharani', 'P', 'Tangerang', '2014-03-17', 2, 'Wahyu Maharani', 'Jl. Tanah Abang III No. 15, Jakarta Pusat', 'Aktif'),
                (5, '252608001', '0124829201', 'Larasati Ayuningtyas', 'P', 'Yogyakarta', '2013-02-14', 3, 'Prabowo Kusumo', 'Jl. Teuku Umar No. 22, Jakarta Pusat', 'Aktif'),
                (6, '242509001', '0114829301', 'Umar Faruq Al-Ghifari', 'L', 'Jakarta', '2012-01-18', 4, 'Hasyim Asyari', 'Jl. Diponegoro No. 50, Jakarta Pusat', 'Aktif')
            ");

            $pdo->exec("
                INSERT INTO nilai_sts (siswa_id, mapel_id, tp1, tp2, tp3, sts) VALUES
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
                (2, 4, 65, 68, 67, 66)
            ");

            $pdo->exec("
                INSERT INTO ketidakhadiran (siswa_id, sakit, izin, alpha, catatan_wali_kelas) VALUES
                (1, 1, 0, 0, 'Prestasi akademik sangat stabil. Terus pertahankan semangat belajar dan partisipasi diskusi.'),
                (2, 0, 1, 0, 'Menunjukkan sikap belajar yang aktif, disiplin, dan bertanggung jawab di kelas.')
            ");

            $pdo->commit();
            $pdo->exec('SET FOREIGN_KEY_CHECKS = 1');
            set_flash('success', 'Database berhasil di-reset ke data awal.');
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            $pdo->exec('SET FOREIGN_KEY_CHECKS = 1');
            set_flash('error', 'Gagal me-reset database: ' . $e->getMessage());
        }
        redirect_to('pengaturan.php');
    }

}

$currentAppName = $schoolProfile['app_name'] ?: 'SiSTS SMP';
$currentSchoolName = $schoolProfile['nama_sekolah'] ?: 'SMP Negeri 1 Nusantara';
$currentAppLogo = (string) ($schoolProfile['app_logo'] ?? '');
require __DIR__ . '/includes/layout_top.php';
?>
<div class="space-y-6 max-w-4xl mx-auto">
  <!-- Header Banner (Sama dengan PengaturanAppView) -->
  <div class="rounded-xl bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 p-5 text-white shadow-sm">
    <div class="flex items-center gap-3">
      <div class="rounded-lg bg-white/15 p-2.5 shrink-0">
        <svg class="h-6 w-6 text-sky-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/>
        </svg>
      </div>
      <div>
        <h1 class="text-xl font-bold tracking-tight">Pengaturan Aplikasi, Sandi Terpisah &amp; Backup</h1>
        <p class="text-xs text-blue-100 mt-0.5">
          Kelola identitas aplikasi, ubah sandi akun Admin &amp; Guru secara terpisah, serta amankan data akademik.
        </p>
      </div>
    </div>
  </div>

  <!-- Section 1: Ganti Sandi Akun Admin & Guru secara Terpisah -->
  <div class="grid gap-6 md:grid-cols-2">
    <!-- Admin Password Form -->
    <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
      <div>
        <div class="flex items-center gap-2.5 mb-1">
          <svg class="h-5 w-5 text-blue-700 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"/>
          </svg>
          <h2 class="text-base font-semibold text-slate-900">Ganti Sandi Akun Admin</h2>
        </div>
        <p class="text-xs text-slate-500 mb-4">
          Ubah sandi untuk username <code class="bg-slate-100 px-1 rounded font-mono">admin</code>.
        </p>

        <form method="post" id="adminPassForm" class="space-y-3">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
          <input type="hidden" name="action" value="change_admin_password">
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Sandi Lama Admin</label>
            <input type="password" name="old_password" required placeholder="Sandi saat ini"
                   class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none">
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Sandi Baru Admin</label>
            <input type="password" name="new_password" required placeholder="Minimal 4 karakter"
                   class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none">
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Konfirmasi Sandi Baru Admin</label>
            <input type="password" name="confirm_password" required placeholder="Ulangi sandi baru"
                   class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none">
          </div>
        </form>
      </div>
      <div class="mt-5">
        <button type="submit" form="adminPassForm"
                class="w-full rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors">
          Perbarui Sandi Admin
        </button>
      </div>
    </div>

    <!-- Guru Password Form -->
    <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
      <div>
        <div class="flex items-center gap-2.5 mb-1">
          <svg class="h-5 w-5 text-amber-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"/>
          </svg>
          <h2 class="text-base font-semibold text-slate-900">Ganti Sandi Akun Guru</h2>
        </div>
        <p class="text-xs text-slate-500 mb-4">
          Ubah sandi untuk username <code class="bg-slate-100 px-1 rounded font-mono">guru</code>.
        </p>

        <form method="post" id="guruPassForm" class="space-y-3">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
          <input type="hidden" name="action" value="change_guru_password">
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Sandi Lama Guru</label>
            <input type="password" name="old_password" required placeholder="Sandi saat ini"
                   class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none">
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Sandi Baru Guru</label>
            <input type="password" name="new_password" required placeholder="Minimal 4 karakter"
                   class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none">
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Konfirmasi Sandi Baru Guru</label>
            <input type="password" name="confirm_password" required placeholder="Ulangi sandi baru"
                   class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none">
          </div>
        </form>
      </div>
      <div class="mt-5">
        <button type="submit" form="guruPassForm"
                class="w-full rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 transition-colors">
          Perbarui Sandi Guru
        </button>
      </div>
    </div>
  </div>

  <!-- Section 2: App Name & Logo Branding -->
  <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
    <h2 class="text-base font-semibold text-slate-900 mb-1">Identitas &amp; Logo Aplikasi</h2>
    <p class="text-xs text-slate-500 mb-5">
      Sesuaikan nama aplikasi dan nama identitas sekolah yang tampil di sidebar navigasi beserta logo/gambar lambang aplikasi.
    </p>

    <form method="post" class="space-y-4">
      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
      <input type="hidden" name="action" value="save_app_config">

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="space-y-3">
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1.5">
              Nama Aplikasi (Sidebar &amp; Header)
            </label>
            <input type="text" name="app_name" id="appNameInput" required
                   value="<?= e($currentAppName) ?>"
                   oninput="updateAppPreview()"
                   placeholder="Contoh: SiSTS SMP Negeri 1"
                   class="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none">
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1.5">
              Nama Identitas Sekolah
            </label>
            <input type="text" name="nama_sekolah" id="schoolNameInput" required
                   value="<?= e($currentSchoolName) ?>"
                   oninput="updateAppPreview()"
                   placeholder="Contoh: SMP Negeri 1 Nusantara"
                   class="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none">
          </div>
        </div>

        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1.5">
            URL Gambar Logo Aplikasi
          </label>
          <div class="flex items-center gap-2">
            <input type="text" name="app_logo" id="appLogoInput"
                   value="<?= e($currentAppLogo) ?>"
                   oninput="updateAppPreview()"
                   placeholder="https://example.com/logo-app.png"
                   class="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none">
            <button type="button" id="resetAppLogoBtn" onclick="resetAppLogo()"
                    class="<?= $currentAppLogo !== '' ? '' : 'hidden' ?> text-xs text-rose-600 hover:underline shrink-0 px-2">
              Reset
            </button>
          </div>
          <p class="mt-1 text-[11px] text-slate-500">
            Atau unggah file gambar logo lokal:
          </p>
          <input type="file" accept="image/*" onchange="handleAppLogoFile(this)"
                 class="mt-1 text-xs text-slate-600 file:mr-2 file:rounded file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100">
        </div>
      </div>

      <!-- Live Preview of App Branding -->
      <div class="rounded-lg border border-slate-200 bg-slate-50 p-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="text-xs font-medium text-slate-500 mb-2">Pratinjau Tampilan Sidebar:</p>
          <div class="flex items-center gap-3 rounded-lg bg-blue-950 text-white px-4 py-3 w-64 shadow-sm">
            <img id="appLogoPreviewImg" src="<?= e($currentAppLogo) ?>" alt="App Logo"
                 class="<?= $currentAppLogo !== '' ? '' : 'hidden' ?> h-7 w-7 object-contain rounded shrink-0 bg-white p-0.5">
            <div id="appLogoPreviewCrest" class="<?= $currentAppLogo !== '' ? 'hidden' : '' ?> rounded bg-white p-1 shrink-0 text-blue-950">
              <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" aria-hidden="true">
                <path d="M32 4L56 13V31C56 44.5 45.8 55.9 32 60C18.2 55.9 8 44.5 8 31V13L32 4Z" fill="#eff6ff" stroke="#1e3a8a" stroke-width="2.5" stroke-linejoin="round"/>
                <path d="M32 9.5L50.5 16.5V30.5C50.5 41.2 42.6 50.3 32 54C21.4 50.3 13.5 41.2 13.5 30.5V16.5L32 9.5Z" stroke="#2563eb" stroke-width="1.2" stroke-linejoin="round"/>
                <path d="M21 25C24.5 23.5 28.5 24 32 26.5C35.5 24 39.5 23.5 43 25V39.5C39.5 38 35.5 38.5 32 41C28.5 38.5 24.5 38 21 39.5V25Z" fill="#ffffff" stroke="#1e3a8a" stroke-width="2" stroke-linejoin="round"/>
                <path d="M32 26.5V41" stroke="#1e3a8a" stroke-width="1.8" stroke-linecap="round"/>
                <circle cx="32" cy="18.5" r="2.8" fill="#d97706"/>
                <path d="M26 46H38" stroke="#d97706" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </div>
            <div class="min-w-0">
              <p id="appNamePreviewText" class="text-sm font-bold tracking-tight truncate"><?= e($currentAppName) ?></p>
              <p id="schoolNamePreviewText" class="text-[10px] text-sky-200 truncate"><?= e($currentSchoolName) ?></p>
            </div>
          </div>
        </div>

        <button type="submit"
                class="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors self-start sm:self-end shrink-0">
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2zM17 21v-8H7v8M7 3v5h8"/>
          </svg>
          Simpan Identitas Aplikasi
        </button>
      </div>
    </form>
  </div>

  <!-- Section 3: Backup & Restore -->
  <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
    <h2 class="text-base font-semibold text-slate-900 mb-1">Backup &amp; Restore Database</h2>
    <p class="text-xs text-slate-500 mb-5">
      Amankan seluruh rekam data akademik (kelas, siswa, nilai TP &amp; STS, kehadiran) dengan mengunduh file cadangan (JSON) atau memulihkannya kembali.
    </p>

    <div class="grid grid-cols-1 gap-5 sm:grid-cols-2">
      <!-- Backup Card -->
      <div class="rounded-xl border border-blue-200 bg-blue-50/50 p-5 flex flex-col justify-between">
        <div>
          <div class="flex items-center gap-2 text-blue-900 font-semibold mb-2">
            <svg class="h-5 w-5 text-blue-700 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
            </svg>
            <span>Unduh Backup (Export)</span>
          </div>
          <p class="text-xs text-slate-600 leading-relaxed">
            Simpan file cadangan berformat JSON berisi seluruh database sekolah ke perangkat komputer Anda untuk arsip aman.
          </p>
        </div>
        <form method="post" class="mt-5">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
          <input type="hidden" name="action" value="download_backup">
          <button type="submit"
                  class="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors">
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
            </svg>
            Download Backup JSON
          </button>
        </form>
      </div>

      <!-- Restore Card -->
      <div class="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 flex flex-col justify-between">
        <div>
          <div class="flex items-center gap-2 text-emerald-900 font-semibold mb-2">
            <svg class="h-5 w-5 text-emerald-700 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>
            </svg>
            <span>Pulihkan Data (Restore)</span>
          </div>
          <p class="text-xs text-slate-600 leading-relaxed">
            Unggah file backup JSON sebelumnya untuk mengembalikan atau memperbarui database aplikasi secara instan.
          </p>
        </div>
        <form method="post" enctype="multipart/form-data" id="restoreBackupForm" class="mt-5">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
          <input type="hidden" name="action" value="restore_backup">
          <label class="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors cursor-pointer">
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>
            </svg>
            Pilih File Backup &amp; Restore
            <input type="file" name="backup_file" accept=".json,application/json" onchange="if(this.files.length) document.getElementById('restoreBackupForm').submit()" class="hidden">
          </label>
        </form>
      </div>
    </div>
  </div>

  <!-- Section 4: Reset Data Awal -->
  <div class="rounded-xl border border-rose-200 bg-white p-6 shadow-xs">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h2 class="text-base font-semibold text-rose-900">Reset Data Awal Pabrik</h2>
        <p class="text-xs text-slate-500 mt-0.5">
          Mengembalikan seluruh data kelas, siswa, nilai, dan kehadiran ke data contoh awal (seed data) bawaan aplikasi.
        </p>
      </div>
      <div id="resetPromptTrigger" class="shrink-0">
        <button type="button"
                onclick="document.getElementById('resetPromptTrigger').classList.add('hidden'); const box = document.getElementById('resetConfirmBox'); box.classList.remove('hidden'); box.classList.add('flex');"
                class="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors shrink-0">
          <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
          </svg>
          Reset ke Data Awal
        </button>
      </div>
      <div id="resetConfirmBox" class="hidden items-center gap-2 shrink-0">
        <button type="button"
                onclick="const box = document.getElementById('resetConfirmBox'); box.classList.add('hidden'); box.classList.remove('flex'); document.getElementById('resetPromptTrigger').classList.remove('hidden');"
                class="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
          Batal
        </button>
        <form method="post" class="inline">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
          <input type="hidden" name="action" value="reset_database">
          <button type="submit"
                  class="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700">
            Ya, Reset Sekarang
          </button>
        </form>
      </div>
    </div>
  </div>
</div>

<script>
function updateAppPreview() {
  const nameInput = document.getElementById('appNameInput');
  const schoolInput = document.getElementById('schoolNameInput');
  const logoInput = document.getElementById('appLogoInput');
  const namePreview = document.getElementById('appNamePreviewText');
  const schoolPreview = document.getElementById('schoolNamePreviewText');
  const imgPreview = document.getElementById('appLogoPreviewImg');
  const crestPreview = document.getElementById('appLogoPreviewCrest');
  const resetBtn = document.getElementById('resetAppLogoBtn');

  namePreview.textContent = (nameInput.value || '').trim() || 'SiSTS SMP';
  if (schoolPreview && schoolInput) {
    schoolPreview.textContent = (schoolInput.value || '').trim() || 'SMP Negeri 1 Nusantara';
  }
  const logoUrl = (logoInput.value || '').trim();
  if (logoUrl) {
    imgPreview.src = logoUrl;
    imgPreview.classList.remove('hidden');
    crestPreview.classList.add('hidden');
    resetBtn.classList.remove('hidden');
  } else {
    imgPreview.src = '';
    imgPreview.classList.add('hidden');
    crestPreview.classList.remove('hidden');
    resetBtn.classList.add('hidden');
  }
}

function resetAppLogo() {
  document.getElementById('appLogoInput').value = '';
  updateAppPreview();
}

function handleAppLogoFile(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    document.getElementById('appLogoInput').value = e.target.result;
    updateAppPreview();
  };
  reader.readAsDataURL(file);
}
</script>
<?php require __DIR__ . '/includes/layout_bottom.php'; ?>
