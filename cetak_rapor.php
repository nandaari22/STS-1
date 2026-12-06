<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';
require_login();

$pdo = get_pdo();
$schoolProfile = get_school_profile($pdo);
$role = current_role();
$isStaff = ($role === 'admin' || $role === 'guru');

if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['action'] ?? '') === 'save_kop_settings') {
    verify_csrf();
    require_teacher();

    $newStyles = [];
    foreach (default_kop_styles() as $key => $def) {
        $newStyles[$key] = [
            'bold' => ($_POST["style_bold_{$key}"] ?? '0') === '1',
            'italic' => ($_POST["style_italic_{$key}"] ?? '0') === '1',
            'fontSize' => max(8, min(36, (int) ($_POST["style_size_{$key}"] ?? $def['fontSize']))),
        ];
    }

    $stmt = $pdo->prepare("
        UPDATE sekolah SET
          kepala_sekolah = ?, nip_kepala_sekolah = ?,
          tahun_ajaran = ?, semester = ?, tanggal_rapor = ?,
          logo_kiri = ?, logo_kanan = ?,
          kop_baris1 = ?, kop_baris2 = ?, kop_baris3 = ?, kop_baris4 = ?,
          kop_baris5 = ?, kop_baris6 = ?, kop_baris7 = ?, kop_styles = ?
        WHERE id = 1
    ");

    $stmt->execute([
        trim((string) ($_POST['kepala_sekolah'] ?? '')),
        trim((string) ($_POST['nip_kepala_sekolah'] ?? '')),
        trim((string) ($_POST['tahun_ajaran'] ?? '')),
        ($_POST['semester'] ?? 'Ganjil') === 'Genap' ? 'Genap' : 'Ganjil',
        trim((string) ($_POST['tanggal_rapor'] ?? '')),
        trim((string) ($_POST['logo_kiri'] ?? '')),
        trim((string) ($_POST['logo_kanan'] ?? '')),
        trim((string) ($_POST['kop_baris1'] ?? '')),
        trim((string) ($_POST['kop_baris2'] ?? '')),
        trim((string) ($_POST['kop_baris3'] ?? '')),
        trim((string) ($_POST['kop_baris4'] ?? '')),
        trim((string) ($_POST['kop_baris5'] ?? '')),
        trim((string) ($_POST['kop_baris6'] ?? '')),
        trim((string) ($_POST['kop_baris7'] ?? '')),
        json_encode($newStyles),
    ]);

    set_flash('success', 'Pengaturan kop sekolah & data rapor berhasil disimpan.');

    $qs = [];
    if (!empty($_POST['return_kelas_id'])) {
        $qs['kelas_id'] = (int) $_POST['return_kelas_id'];
    }
    if (!empty($_POST['return_scope']) && $_POST['return_scope'] === 'class') {
        $qs['scope'] = 'class';
    }
    if (!empty($_POST['return_siswa_id'])) {
        $qs['siswa_id'] = (int) $_POST['return_siswa_id'];
    }
    if (!empty($_POST['return_paper']) && $_POST['return_paper'] === 'F4') {
        $qs['paper'] = 'F4';
    }
    $target = 'cetak_rapor.php' . ($qs ? ('?' . http_build_query($qs)) : '');
    redirect_to($target);
}

$activeMenu = 'cetak-rapor';
$pageTitle = 'Cetak Rapor STS';

$classes = $pdo->query("
    SELECT k.*, w.nama AS nama_wali, w.nip AS nip_wali
    FROM kelas k
    LEFT JOIN wali_kelas w ON w.id = k.wali_kelas_id
    ORDER BY k.tingkat, k.nama_kelas
")->fetchAll();

$paperSize = ($_GET['paper'] ?? 'A4') === 'F4' ? 'F4' : 'A4';
$printScope = ($isStaff && ($_GET['scope'] ?? 'single') === 'class') ? 'class' : 'single';

if ($role === 'siswa') {
    $lockedStudentId = current_student_id();
    $stStmt = $pdo->prepare("
        SELECT s.*, k.nama_kelas, w.nama AS nama_wali, w.nip AS nip_wali
        FROM siswa s
        LEFT JOIN kelas k ON k.id = s.kelas_id
        LEFT JOIN wali_kelas w ON w.id = k.wali_kelas_id
        WHERE s.id = ?
    ");
    $stStmt->execute([$lockedStudentId]);
    $studentsToRender = $stStmt->fetchAll();
    $selectedKelasId = (int) ($studentsToRender[0]['kelas_id'] ?? 0);
    $selectedStudentId = (int) ($studentsToRender[0]['id'] ?? 0);
    $classStudents = $studentsToRender;
} else {
    $selectedKelasId = isset($_GET['kelas_id']) ? (int) $_GET['kelas_id'] : (int) ($classes[0]['id'] ?? 0);
    $stStmt = $pdo->prepare("
        SELECT s.*, k.nama_kelas, w.nama AS nama_wali, w.nip AS nip_wali
        FROM siswa s
        LEFT JOIN kelas k ON k.id = s.kelas_id
        LEFT JOIN wali_kelas w ON w.id = k.wali_kelas_id
        WHERE s.kelas_id = ? AND s.status = 'Aktif'
        ORDER BY s.nama
    ");
    $stStmt->execute([$selectedKelasId]);
    $classStudents = $stStmt->fetchAll();

    $selectedStudentId = isset($_GET['siswa_id']) ? (int) $_GET['siswa_id'] : (int) ($classStudents[0]['id'] ?? 0);
    if ($printScope === 'class') {
        $studentsToRender = $classStudents;
    } else {
        $found = array_values(array_filter($classStudents, static fn($s) => (int) $s['id'] === $selectedStudentId));
        if (!$found && count($classStudents) > 0) {
            $found = [$classStudents[0]];
            $selectedStudentId = (int) $classStudents[0]['id'];
        }
        $studentsToRender = $found;
    }
}

$subjects = $pdo->query('SELECT * FROM mapel ORDER BY urutan, id')->fetchAll();
$wajibSubjects = array_values(array_filter($subjects, static fn($m) => $m['kelompok'] === 'Mata Pelajaran Wajib'));
$mulokSubjects = array_values(array_filter($subjects, static fn($m) => $m['kelompok'] === 'Muatan Lokal'));

$gradesByStudent = [];
$absenByStudent = [];
if (count($studentsToRender) > 0) {
    $ids = array_map(static fn($s) => (int) $s['id'], $studentsToRender);
    $placeholders = implode(',', array_fill(0, count($ids), '?'));

    $gStmt = $pdo->prepare("SELECT * FROM nilai_sts WHERE siswa_id IN ({$placeholders})");
    $gStmt->execute($ids);
    foreach ($gStmt->fetchAll() as $g) {
        $gradesByStudent[(int) $g['siswa_id']][(int) $g['mapel_id']] = $g;
    }

    $aStmt = $pdo->prepare("SELECT * FROM ketidakhadiran WHERE siswa_id IN ({$placeholders})");
    $aStmt->execute($ids);
    foreach ($aStmt->fetchAll() as $a) {
        $absenByStudent[(int) $a['siswa_id']] = $a;
    }
}

$styles = $schoolProfile['kop_styles_array'];
$pageSizeCss = $paperSize === 'F4' ? '215mm 330mm' : '210mm 297mm';

// Siapkan payload JSON untuk generator Simpan PDF (jsPDF + AutoTable)
$pdfStudentsPayload = [];
foreach ($studentsToRender as $st) {
    $sid = (int) $st['id'];
    $att = $absenByStudent[$sid] ?? [
        'sakit' => 0,
        'izin' => 0,
        'alpha' => 0,
        'catatan_wali_kelas' => 'Menunjukkan sikap belajar yang baik dan disiplin.',
    ];
    $studentGrades = [];
    foreach ($subjects as $m) {
        $mid = (int) $m['id'];
        $g = $gradesByStudent[$sid][$mid] ?? null;
        $studentGrades[$mid] = [
            'tp1' => $g && $g['tp1'] !== null ? (int) $g['tp1'] : null,
            'tp2' => $g && $g['tp2'] !== null ? (int) $g['tp2'] : null,
            'tp3' => $g && $g['tp3'] !== null ? (int) $g['tp3'] : null,
            'sts' => $g && $g['sts'] !== null ? (int) $g['sts'] : null,
        ];
    }
    $pdfStudentsPayload[] = [
        'id' => $sid,
        'nama' => $st['nama'],
        'nis' => $st['nis'],
        'nisn' => $st['nisn'],
        'namaKelas' => $st['nama_kelas'] ?: '-',
        'waliNama' => $st['nama_wali'] ?: '........................................',
        'waliNip' => $st['nip_wali'] ?: '-',
        'attendance' => [
            'sakit' => (int) $att['sakit'],
            'izin' => (int) $att['izin'],
            'alpha' => (int) $att['alpha'],
            'catatan' => $att['catatan_wali_kelas'] ?: '-',
        ],
        'grades' => $studentGrades,
    ];
}

require __DIR__ . '/includes/layout_top.php';
?>
<script src="https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.4/dist/jspdf.plugin.autotable.min.js"></script>
<style>@media print { @page { size: <?= $pageSizeCss ?>; margin: 12mm 14mm; } }</style>

<div class="space-y-6 print:space-y-0">
  <div class="no-print rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
    <div class="h-1 bg-gradient-to-r from-indigo-500 via-blue-600 to-sky-500"></div>
    <div class="flex flex-col gap-4 px-5 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
      <div class="flex items-start gap-3.5 min-w-0">
        <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/80">
          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
        </div>
        <div class="min-w-0">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">Laporan Hasil Belajar</p>
          <h1 class="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Cetak Rapor STS</h1>
          <p class="mt-1 max-w-2xl text-xs sm:text-sm text-slate-600 leading-relaxed">
            Pratinjau dokumen resmi Rapor Sumatif Tengah Semester ukuran <?= e($paperSize === 'F4' ? 'F4 (215 × 330 mm)' : 'A4 (210 × 297 mm)') ?> untuk 1 siswa atau full 1 kelas.
          </p>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <?php if ($isStaff): ?>
          <button type="button" onclick="openKopModal()"
                  class="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0">
            <svg class="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M20 7h-9m3 10H5m12-10a3 3 0 11-6 0 3 3 0 016 0zM9 17a3 3 0 11-6 0 3 3 0 016 0z"/>
            </svg>
            Kop Sekolah
          </button>
        <?php endif; ?>
        <button type="button" onclick="window.print()" <?= count($studentsToRender) === 0 ? 'disabled' : '' ?>
                class="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3.5 py-2 text-xs sm:text-sm font-medium text-blue-800 hover:bg-blue-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0">
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6v-8z"/>
          </svg>
          <?= $printScope === 'class' ? 'Cetak 1 Kelas' : 'Cetak' ?>
        </button>
        <button type="button" onclick="exportPdfRapor()" <?= count($studentsToRender) === 0 ? 'disabled' : '' ?>
                class="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0">
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
            <path stroke-linecap="round" stroke-linejoin="round" d="M14 2v6h6M12 18v-6M9 15l3 3 3-3"/>
          </svg>
          <?= $printScope === 'class' ? 'Simpan PDF 1 Kelas (' . e($paperSize) . ')' : 'Simpan PDF (' . e($paperSize) . ')' ?>
        </button>
      </div>
    </div>
  </div>

  <!-- Filter Kontrol -->
  <form method="get" class="no-print rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-end gap-3">
    <?php if ($isStaff): ?>
      <div>
        <label class="block text-xs font-medium text-slate-500 mb-1">Kelas</label>
        <select name="kelas_id" onchange="this.form.submit()" class="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium">
          <?php foreach ($classes as $c): ?>
            <option value="<?= (int) $c['id'] ?>" <?= ($selectedKelasId === (int) $c['id']) ? 'selected' : '' ?>>Kelas <?= e($c['nama_kelas']) ?></option>
          <?php endforeach; ?>
        </select>
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-500 mb-1">Mode Cetak</label>
        <select name="scope" onchange="this.form.submit()" class="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium">
          <option value="single" <?= $printScope === 'single' ? 'selected' : '' ?>>1 Siswa</option>
          <option value="class" <?= $printScope === 'class' ? 'selected' : '' ?>>Full 1 Kelas (<?= count($classStudents) ?> Siswa)</option>
        </select>
      </div>
      <?php if ($printScope === 'single'): ?>
        <div>
          <label class="block text-xs font-medium text-slate-500 mb-1">Peserta Didik</label>
          <select name="siswa_id" onchange="this.form.submit()" class="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium min-w-[230px]">
            <?php foreach ($classStudents as $cs): ?>
              <option value="<?= (int) $cs['id'] ?>" <?= ($selectedStudentId === (int) $cs['id']) ? 'selected' : '' ?>>
                <?= e($cs['nama']) ?> (<?= e($cs['nis']) ?>)
              </option>
            <?php endforeach; ?>
          </select>
        </div>
      <?php endif; ?>
    <?php endif; ?>
    <div>
      <label class="block text-xs font-medium text-slate-500 mb-1">Ukuran Kertas</label>
      <select name="paper" onchange="this.form.submit()" class="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium">
        <option value="A4" <?= $paperSize === 'A4' ? 'selected' : '' ?>>A4 (210×297 mm)</option>
        <option value="F4" <?= $paperSize === 'F4' ? 'selected' : '' ?>>F4 (215×330 mm)</option>
      </select>
    </div>
  </form>

  <?php if (count($studentsToRender) === 0): ?>
    <div class="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
      Tidak ada siswa aktif pada kelas ini untuk dicetak rapornya.
    </div>
  <?php else: ?>
    <div class="space-y-8 print:space-y-0">
      <?php foreach ($studentsToRender as $idx => $student):
        $sid = (int) $student['id'];
        $att = $absenByStudent[$sid] ?? ['sakit' => 0, 'izin' => 0, 'alpha' => 0, 'catatan_wali_kelas' => 'Menunjukkan sikap belajar yang baik dan disiplin.'];
        $addBreak = $idx < count($studentsToRender) - 1;

        $sumTp1 = $cntTp1 = $sumTp2 = $cntTp2 = $sumTp3 = $cntTp3 = $sumSts = $cntSts = 0;
        foreach ($subjects as $m) {
            $g = $gradesByStudent[$sid][(int) $m['id']] ?? null;
            if (!$g) continue;
            if ($g['tp1'] !== null) { $sumTp1 += (int) $g['tp1']; $cntTp1++; }
            if ($g['tp2'] !== null) { $sumTp2 += (int) $g['tp2']; $cntTp2++; }
            if ($g['tp3'] !== null) { $sumTp3 += (int) $g['tp3']; $cntTp3++; }
            if ($g['sts'] !== null) { $sumSts += (int) $g['sts']; $cntSts++; }
        }
      ?>
      <div class="<?= $addBreak ? 'print-page-break' : '' ?>">
        <?php if (count($studentsToRender) > 1): ?>
          <div class="no-print mx-auto mb-2 flex max-w-[840px] items-center justify-between px-1 text-xs text-slate-500">
            <span class="font-medium text-slate-700">Halaman <?= $idx + 1 ?> dari <?= count($studentsToRender) ?> — <?= e($student['nama']) ?></span>
            <span class="font-mono"><?= e($paperSize) ?></span>
          </div>
        <?php endif; ?>

        <div class="mx-auto rounded-xl border border-slate-300 bg-white p-8 sm:p-10 shadow-sm text-black <?= $paperSize === 'F4' ? 'max-w-[840px] min-h-[1180px]' : 'max-w-[820px]' ?>">
          <!-- Kop Sekolah (Baris 1-5) -->
          <div class="flex items-center justify-between border-b-[3px] border-double border-black pb-3.5">
            <?php if (!empty($schoolProfile['logo_kiri'])): ?>
              <img src="<?= e($schoolProfile['logo_kiri']) ?>" alt="Logo Kiri" class="h-16 w-16 object-contain shrink-0">
            <?php else: ?>
              <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" class="h-16 w-16 shrink-0" aria-hidden="true">
                <path d="M32 4L56 13V31C56 44.5 45.8 55.9 32 60C18.2 55.9 8 44.5 8 31V13L32 4Z" fill="#eff6ff" stroke="#1e3a8a" stroke-width="2.5" stroke-linejoin="round"/>
                <path d="M32 9.5L50.5 16.5V30.5C50.5 41.2 42.6 50.3 32 54C21.4 50.3 13.5 41.2 13.5 30.5V16.5L32 9.5Z" stroke="#2563eb" stroke-width="1.2" stroke-linejoin="round"/>
                <path d="M21 25C24.5 23.5 28.5 24 32 26.5C35.5 24 39.5 23.5 43 25V39.5C39.5 38 35.5 38.5 32 41C28.5 38.5 24.5 38 21 39.5V25Z" fill="#ffffff" stroke="#1e3a8a" stroke-width="2" stroke-linejoin="round"/>
                <path d="M32 26.5V41" stroke="#1e3a8a" stroke-width="1.8" stroke-linecap="round"/>
                <circle cx="32" cy="18.5" r="2.8" fill="#d97706"/>
                <path d="M26 46H38" stroke="#d97706" stroke-width="2" stroke-linecap="round"/>
              </svg>
            <?php endif; ?>

            <div class="flex-1 text-center text-black space-y-0.5 px-3">
              <?php for ($i = 1; $i <= 5; $i++):
                $key = "baris{$i}";
                $txt = trim((string) ($schoolProfile["kop_{$key}"] ?? ''));
                if ($txt === '') continue;
                $st = $styles[$key];
              ?>
                <p style="font-weight:<?= $st['bold'] ? '700' : '400' ?>;font-style:<?= $st['italic'] ? 'italic' : 'normal' ?>;font-size:<?= (int) $st['fontSize'] ?>px;line-height:1.35;" class="text-black">
                  <?= e($txt) ?>
                </p>
              <?php endfor; ?>
            </div>

            <?php if (!empty($schoolProfile['logo_kanan'])): ?>
              <img src="<?= e($schoolProfile['logo_kanan']) ?>" alt="Logo Kanan" class="h-16 w-16 object-contain shrink-0">
            <?php else: ?>
              <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" class="h-16 w-16 shrink-0" aria-hidden="true">
                <path d="M32 4L56 13V31C56 44.5 45.8 55.9 32 60C18.2 55.9 8 44.5 8 31V13L32 4Z" fill="#eff6ff" stroke="#1e3a8a" stroke-width="2.5" stroke-linejoin="round"/>
                <path d="M32 9.5L50.5 16.5V30.5C50.5 41.2 42.6 50.3 32 54C21.4 50.3 13.5 41.2 13.5 30.5V16.5L32 9.5Z" stroke="#2563eb" stroke-width="1.2" stroke-linejoin="round"/>
                <path d="M21 25C24.5 23.5 28.5 24 32 26.5C35.5 24 39.5 23.5 43 25V39.5C39.5 38 35.5 38.5 32 41C28.5 38.5 24.5 38 21 39.5V25Z" fill="#ffffff" stroke="#1e3a8a" stroke-width="2" stroke-linejoin="round"/>
                <path d="M32 26.5V41" stroke="#1e3a8a" stroke-width="1.8" stroke-linecap="round"/>
                <circle cx="32" cy="18.5" r="2.8" fill="#d97706"/>
                <path d="M26 46H38" stroke="#d97706" stroke-width="2" stroke-linecap="round"/>
              </svg>
            <?php endif; ?>
          </div>

          <!-- Judul Dokumen (Baris 6-7) -->
          <div class="mt-4 text-center text-black space-y-0.5">
            <?php for ($i = 6; $i <= 7; $i++):
              $key = "baris{$i}";
              $txt = trim((string) ($schoolProfile["kop_{$key}"] ?? ''));
              if ($txt === '') continue;
              $st = $styles[$key];
            ?>
              <p style="font-weight:<?= $st['bold'] ? '700' : '400' ?>;font-style:<?= $st['italic'] ? 'italic' : 'normal' ?>;font-size:<?= (int) $st['fontSize'] ?>px;line-height:1.35;" class="text-black">
                <?= e($txt) ?>
              </p>
            <?php endfor; ?>
          </div>

          <!-- Identitas Peserta Didik -->
          <div class="mt-5 grid grid-cols-1 gap-x-8 gap-y-1 border-y border-black py-3 text-xs text-black sm:grid-cols-2 print:grid-cols-2">
            <table class="w-full border-collapse">
              <tbody>
                <tr><td class="w-[126px] py-0.5 font-medium">Nama Peserta Didik</td><td class="w-3 text-center font-bold">:</td><td class="py-0.5 pl-1 font-bold"><?= e($student['nama']) ?></td></tr>
                <tr><td class="py-0.5 font-medium">NIS / NISN</td><td class="text-center font-bold">:</td><td class="py-0.5 pl-1 font-mono"><?= e($student['nis']) ?> / <?= e($student['nisn']) ?></td></tr>
                <tr><td class="py-0.5 font-medium">Nama Sekolah</td><td class="text-center font-bold">:</td><td class="py-0.5 pl-1 font-medium"><?= e($schoolProfile['nama_sekolah']) ?></td></tr>
              </tbody>
            </table>
            <table class="w-full border-collapse">
              <tbody>
                <tr><td class="w-[116px] py-0.5 font-medium">Kelas / Fase</td><td class="w-3 text-center font-bold">:</td><td class="py-0.5 pl-1 font-bold"><?= e($student['nama_kelas'] ?: '-') ?> / Fase D</td></tr>
                <tr><td class="py-0.5 font-medium">Semester</td><td class="text-center font-bold">:</td><td class="py-0.5 pl-1 font-medium"><?= e($schoolProfile['semester']) ?></td></tr>
                <tr><td class="py-0.5 font-medium">Tahun Pelajaran</td><td class="text-center font-bold">:</td><td class="py-0.5 pl-1 font-mono"><?= e($schoolProfile['tahun_ajaran']) ?></td></tr>
              </tbody>
            </table>
          </div>

          <!-- Tabel Nilai (Seluruh angka berwarna hitam) -->
          <div class="mt-5">
            <h4 class="text-xs font-bold text-black mb-2">A. Capaian Nilai Tujuan Pembelajaran (TP) & Sumatif Tengah Semester (STS)</h4>
            <table class="w-full border-collapse border border-black text-xs text-black">
              <thead>
                <tr class="bg-slate-200/80 font-bold text-black">
                  <th class="border border-black px-2.5 py-2 text-center w-10">No</th>
                  <th class="border border-black px-3 py-2 text-left">Mata Pelajaran</th>
                  <th class="border border-black px-3 py-2 text-center w-20">TP 1</th>
                  <th class="border border-black px-3 py-2 text-center w-20">TP 2</th>
                  <th class="border border-black px-3 py-2 text-center w-20">TP 3</th>
                  <th class="border border-black px-3 py-2 text-center w-24">STS</th>
                </tr>
              </thead>
              <tbody>
                <tr><td colspan="6" class="border border-black bg-slate-100 px-3 py-1.5 font-bold text-black">Kelompok Mata Pelajaran Wajib</td></tr>
                <?php foreach ($wajibSubjects as $mIdx => $sub):
                  $g = $gradesByStudent[$sid][(int) $sub['id']] ?? null;
                ?>
                  <tr>
                    <td class="border border-black px-2.5 py-2 text-center font-mono text-black"><?= $mIdx + 1 ?></td>
                    <td class="border border-black px-3 py-2 font-medium text-black"><?= e($sub['nama']) ?></td>
                    <td class="border border-black px-3 py-2 text-center font-mono text-black"><?= ($g && $g['tp1'] !== null) ? (int) $g['tp1'] : '-' ?></td>
                    <td class="border border-black px-3 py-2 text-center font-mono text-black"><?= ($g && $g['tp2'] !== null) ? (int) $g['tp2'] : '-' ?></td>
                    <td class="border border-black px-3 py-2 text-center font-mono text-black"><?= ($g && $g['tp3'] !== null) ? (int) $g['tp3'] : '-' ?></td>
                    <td class="border border-black px-3 py-2 text-center font-mono font-bold text-black"><?= ($g && $g['sts'] !== null) ? (int) $g['sts'] : '-' ?></td>
                  </tr>
                <?php endforeach; ?>

                <?php if (count($mulokSubjects) > 0): ?>
                  <tr><td colspan="6" class="border border-black bg-slate-100 px-3 py-1.5 font-bold text-black">Muatan Lokal</td></tr>
                  <?php foreach ($mulokSubjects as $mIdx => $sub):
                    $g = $gradesByStudent[$sid][(int) $sub['id']] ?? null;
                  ?>
                    <tr>
                      <td class="border border-black px-2.5 py-2 text-center font-mono text-black"><?= count($wajibSubjects) + $mIdx + 1 ?></td>
                      <td class="border border-black px-3 py-2 font-medium text-black"><?= e($sub['nama']) ?></td>
                      <td class="border border-black px-3 py-2 text-center font-mono text-black"><?= ($g && $g['tp1'] !== null) ? (int) $g['tp1'] : '-' ?></td>
                      <td class="border border-black px-3 py-2 text-center font-mono text-black"><?= ($g && $g['tp2'] !== null) ? (int) $g['tp2'] : '-' ?></td>
                      <td class="border border-black px-3 py-2 text-center font-mono text-black"><?= ($g && $g['tp3'] !== null) ? (int) $g['tp3'] : '-' ?></td>
                      <td class="border border-black px-3 py-2 text-center font-mono font-bold text-black"><?= ($g && $g['sts'] !== null) ? (int) $g['sts'] : '-' ?></td>
                    </tr>
                  <?php endforeach; ?>
                <?php endif; ?>

                <tr class="bg-slate-100 font-bold text-black">
                  <td colspan="2" class="border border-black px-3 py-2 text-right">Rata-Rata Nilai</td>
                  <td class="border border-black px-3 py-2 text-center font-mono"><?= $cntTp1 > 0 ? number_format($sumTp1 / $cntTp1, 1) : '-' ?></td>
                  <td class="border border-black px-3 py-2 text-center font-mono"><?= $cntTp2 > 0 ? number_format($sumTp2 / $cntTp2, 1) : '-' ?></td>
                  <td class="border border-black px-3 py-2 text-center font-mono"><?= $cntTp3 > 0 ? number_format($sumTp3 / $cntTp3, 1) : '-' ?></td>
                  <td class="border border-black px-3 py-2 text-center font-mono"><?= $cntSts > 0 ? number_format($sumSts / $cntSts, 1) : '-' ?></td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Ketidakhadiran & Catatan Wali Kelas -->
          <div class="print-break-inside-avoid mt-5 grid grid-cols-1 gap-5 sm:grid-cols-12 print:grid-cols-12 text-xs text-black">
            <div class="sm:col-span-5 print:col-span-5">
              <h4 class="font-bold text-black mb-2">B. Ketidakhadiran</h4>
              <table class="w-full border-collapse border border-black text-black">
                <tbody>
                  <tr><td class="border border-black px-3 py-1.5 font-medium">Sakit</td><td class="border border-black px-3 py-1.5 text-right font-mono font-bold"><?= (int) $att['sakit'] ?> hari</td></tr>
                  <tr><td class="border border-black px-3 py-1.5 font-medium">Izin</td><td class="border border-black px-3 py-1.5 text-right font-mono font-bold"><?= (int) $att['izin'] ?> hari</td></tr>
                  <tr><td class="border border-black px-3 py-1.5 font-medium">Tanpa Keterangan (Alpha)</td><td class="border border-black px-3 py-1.5 text-right font-mono font-bold"><?= (int) $att['alpha'] ?> hari</td></tr>
                </tbody>
              </table>
            </div>
            <div class="sm:col-span-7 print:col-span-7 flex flex-col">
              <h4 class="font-bold text-black mb-2">C. Catatan Wali Kelas</h4>
              <div class="flex-1 border border-black p-3 leading-relaxed font-medium text-black">
                <?= e($att['catatan_wali_kelas'] ?: '-') ?>
              </div>
            </div>
          </div>

          <!-- Tanda Tangan -->
          <div class="print-break-inside-avoid mt-8 text-xs text-black space-y-7">
            <div class="grid grid-cols-2 gap-12 px-6">
              <div class="text-center">
                <p>Mengetahui,</p>
                <p class="font-semibold">Orang Tua / Wali Peserta Didik</p>
                <div class="h-16"></div>
                <p class="font-bold text-sm underline underline-offset-4">........................................</p>
              </div>
              <div class="text-center">
                <p><?= e($schoolProfile['kota']) ?>, <?= e($schoolProfile['tanggal_rapor']) ?></p>
                <p class="font-semibold">Wali Kelas <?= e($student['nama_kelas'] ?: '') ?></p>
                <div class="h-16"></div>
                <p class="font-bold text-sm underline underline-offset-4"><?= e($student['nama_wali'] ?: '........................................') ?></p>
                <p class="font-normal text-[11px] mt-0.5">NIP. <?= e($student['nip_wali'] ?: '-') ?></p>
              </div>
            </div>
            <div class="flex justify-center">
              <div class="text-center w-72">
                <p>Mengetahui,</p>
                <p class="font-semibold">Kepala Sekolah</p>
                <div class="h-16"></div>
                <p class="font-bold text-sm underline underline-offset-4"><?= e($schoolProfile['kepala_sekolah']) ?></p>
                <p class="font-normal text-[11px] mt-0.5">NIP. <?= e($schoolProfile['nip_kepala_sekolah']) ?></p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <?php endforeach; ?>
    </div>
  <?php endif; ?>
</div>

<script>
const RAPOR_PDF_DATA = {
  paperSize: <?= json_encode($paperSize) ?>,
  profile: <?= json_encode([
      'namaSekolah' => $schoolProfile['nama_sekolah'],
      'kota' => $schoolProfile['kota'],
      'tanggalRapor' => $schoolProfile['tanggal_rapor'],
      'semester' => $schoolProfile['semester'],
      'tahunAjaran' => $schoolProfile['tahun_ajaran'],
      'kepalaSekolah' => $schoolProfile['kepala_sekolah'],
      'nipKepalaSekolah' => $schoolProfile['nip_kepala_sekolah'],
      'logoKiri' => $schoolProfile['logo_kiri'] ?? '',
      'logoKanan' => $schoolProfile['logo_kanan'] ?? '',
      'kop' => [
          'baris1' => $schoolProfile['kop_baris1'] ?? '',
          'baris2' => $schoolProfile['kop_baris2'] ?? '',
          'baris3' => $schoolProfile['kop_baris3'] ?? '',
          'baris4' => $schoolProfile['kop_baris4'] ?? '',
          'baris5' => $schoolProfile['kop_baris5'] ?? '',
          'baris6' => $schoolProfile['kop_baris6'] ?? '',
          'baris7' => $schoolProfile['kop_baris7'] ?? '',
      ],
      'styles' => $styles,
  ]) ?>,
  wajibSubjects: <?= json_encode(array_map(static fn($m) => ['id' => (int) $m['id'], 'nama' => $m['nama']], $wajibSubjects)) ?>,
  mulokSubjects: <?= json_encode(array_map(static fn($m) => ['id' => (int) $m['id'], 'nama' => $m['nama']], $mulokSubjects)) ?>,
  students: <?= json_encode($pdfStudentsPayload) ?>
};

function getFontStyle(st) {
  if (st.bold && st.italic) return 'bolditalic';
  if (st.bold) return 'bold';
  if (st.italic) return 'italic';
  return 'normal';
}

function cleanTxt(str) {
  return String(str || '').replace(/[\u2014\u2013]/g, '-').replace(/\u2022/g, '\u00B7');
}

function rasterizeLogo(src) {
  return new Promise((resolve) => {
    if (!src) { resolve(null); return; }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = 192; c.height = 192;
        const ctx = c.getContext('2d');
        const r = Math.min(192 / img.width, 192 / img.height);
        const w = img.width * r, h = img.height * r;
        ctx.drawImage(img, (192 - w) / 2, (192 - h) / 2, w, h);
        resolve(c.toDataURL('image/png'));
      } catch { resolve(null); }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function exportPdfRapor() {
  const students = RAPOR_PDF_DATA.students;
  if (!students.length) return;

  const { jsPDF } = window.jspdf;
  const isF4 = RAPOR_PDF_DATA.paperSize === 'F4';
  const pageW = isF4 ? 215 : 210;
  const pageH = isF4 ? 330 : 297;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [pageW, pageH] });
  const marginX = 14;
  const contentW = pageW - marginX * 2;
  const centerX = pageW / 2;

  const [logoKiri, logoKanan] = await Promise.all([
    rasterizeLogo(RAPOR_PDF_DATA.profile.logoKiri),
    rasterizeLogo(RAPOR_PDF_DATA.profile.logoKanan)
  ]);

  const PT_TO_MM = 25.4 / 72;
  const PX_TO_PT = 0.7;
  const LINE_H = 1.35;
  const PARA_GAP = 0.5;

  function buildItems(keys, maxW) {
    const items = [];
    keys.forEach((k) => {
      const raw = (RAPOR_PDF_DATA.profile.kop[k] || '').trim();
      if (!raw) return;
      const st = RAPOR_PDF_DATA.profile.styles[k];
      const pt = Math.max(6, Math.min(22, st.fontSize * PX_TO_PT));
      const fontMm = pt * PT_TO_MM;
      const lineBoxH = fontMm * LINE_H;
      const style = getFontStyle(st);
      doc.setFont('helvetica', style);
      doc.setFontSize(pt);
      items.push({ lines: doc.splitTextToSize(cleanTxt(raw), maxW), pt, fontMm, lineBoxH, style });
    });
    return items;
  }

  function drawItems(items, startY) {
    let curY = startY;
    items.forEach((it, idx) => {
      if (idx > 0) curY += PARA_GAP;
      doc.setFont('helvetica', it.style);
      doc.setFontSize(it.pt);
      doc.setTextColor(0, 0, 0);
      it.lines.forEach((ln) => {
        const baselineY = curY + it.lineBoxH / 2 + it.fontMm * 0.34;
        doc.text(ln, centerX, baselineY, { align: 'center' });
        curY += it.lineBoxH;
      });
    });
    return curY;
  }

  students.forEach((student, sIdx) => {
    if (sIdx > 0) doc.addPage([pageW, pageH], 'portrait');

    let y = isF4 ? 13 : 11;
    const logoSize = 16;
    const textMaxW = contentW - (logoSize + 4) * 2;
    const kopItems = buildItems(['baris1', 'baris2', 'baris3', 'baris4', 'baris5'], textMaxW);
    const totalKopH = kopItems.reduce((a, it, i) => a + (i > 0 ? PARA_GAP : 0) + it.lines.length * it.lineBoxH, 0);
    const kopRowH = Math.max(logoSize, totalKopH);
    const kopEndY = y + kopRowH + 3.4;

    drawItems(kopItems, y + (kopRowH - totalKopH) / 2);
    const logoTop = y + (kopRowH - logoSize) / 2;
    if (logoKiri) doc.addImage(logoKiri, 'PNG', marginX, logoTop, logoSize, logoSize);
    if (logoKanan) doc.addImage(logoKanan, 'PNG', pageW - marginX - logoSize, logoTop, logoSize, logoSize);

    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.65);
    doc.line(marginX, kopEndY, pageW - marginX, kopEndY);
    doc.setLineWidth(0.25);
    doc.line(marginX, kopEndY + 1.1, pageW - marginX, kopEndY + 1.1);

    const titleStartY = kopEndY + 1.1 + 3.9;
    const titleItems = buildItems(['baris6', 'baris7'], contentW);
    const titleEndY = titleItems.length ? drawItems(titleItems, titleStartY) : titleStartY;

    y = titleEndY + 4.9;
    doc.setLineWidth(0.35);
    doc.line(marginX, y, pageW - marginX, y);
    y += 4.6;

    // Identitas
    const rX = marginX + contentW * 0.56;
    doc.setFontSize(8.5);
    const idRows = [
      ['Nama Peserta Didik', cleanTxt(student.nama), true, 'Kelas / Fase', `${student.namaKelas} / Fase D`, true],
      ['NIS / NISN', `${student.nis} / ${student.nisn}`, false, 'Semester', RAPOR_PDF_DATA.profile.semester, false],
      ['Nama Sekolah', cleanTxt(RAPOR_PDF_DATA.profile.namaSekolah), false, 'Tahun Pelajaran', RAPOR_PDF_DATA.profile.tahunAjaran, false],
    ];
    idRows.forEach((row) => {
      doc.setFont('helvetica', 'normal'); doc.text(row[0], marginX, y);
      doc.setFont('helvetica', 'bold'); doc.text(':', marginX + 34, y);
      doc.setFont('helvetica', row[2] ? 'bold' : 'normal'); doc.text(row[1], marginX + 36.5, y);

      doc.setFont('helvetica', 'normal'); doc.text(row[3], rX, y);
      doc.setFont('helvetica', 'bold'); doc.text(':', rX + 29, y);
      doc.setFont('helvetica', row[5] ? 'bold' : 'normal'); doc.text(row[4], rX + 31.5, y);
      y += isF4 ? 5.0 : 4.6;
    });
    doc.line(marginX, y - 1.3, pageW - marginX, y - 1.3);
    y += isF4 ? 6.5 : 5.5;

    doc.setFont('helvetica', 'bold'); doc.setFontSize(8.8);
    doc.text('A. Capaian Nilai Tujuan Pembelajaran (TP) & Sumatif Tengah Semester (STS)', marginX, y);
    y += 3;

    const allSubs = [...RAPOR_PDF_DATA.wajibSubjects, ...RAPOR_PDF_DATA.mulokSubjects];
    let s1=0, c1=0, s2=0, c2=0, s3=0, c3=0, ss=0, cs=0;
    allSubs.forEach((m) => {
      const g = student.grades[m.id];
      if (!g) return;
      if (g.tp1 !== null) { s1 += g.tp1; c1++; }
      if (g.tp2 !== null) { s2 += g.tp2; c2++; }
      if (g.tp3 !== null) { s3 += g.tp3; c3++; }
      if (g.sts !== null) { ss += g.sts; cs++; }
    });

    const body = [[{ content: 'Kelompok Mata Pelajaran Wajib', colSpan: 6, styles: { fillColor: [241, 245, 249], fontStyle: 'bold', halign: 'left' } }]];
    RAPOR_PDF_DATA.wajibSubjects.forEach((m, i) => {
      const g = student.grades[m.id] || {};
      body.push([
        { content: String(i + 1), styles: { halign: 'center' } },
        { content: cleanTxt(m.nama), styles: { halign: 'left' } },
        { content: g.tp1 !== null && g.tp1 !== undefined ? String(g.tp1) : '-', styles: { halign: 'center' } },
        { content: g.tp2 !== null && g.tp2 !== undefined ? String(g.tp2) : '-', styles: { halign: 'center' } },
        { content: g.tp3 !== null && g.tp3 !== undefined ? String(g.tp3) : '-', styles: { halign: 'center' } },
        { content: g.sts !== null && g.sts !== undefined ? String(g.sts) : '-', styles: { halign: 'center', fontStyle: 'bold', textColor: [0, 0, 0] } },
      ]);
    });
    if (RAPOR_PDF_DATA.mulokSubjects.length) {
      body.push([{ content: 'Muatan Lokal', colSpan: 6, styles: { fillColor: [241, 245, 249], fontStyle: 'bold', halign: 'left' } }]);
      RAPOR_PDF_DATA.mulokSubjects.forEach((m, i) => {
        const g = student.grades[m.id] || {};
        body.push([
          { content: String(RAPOR_PDF_DATA.wajibSubjects.length + i + 1), styles: { halign: 'center' } },
          { content: cleanTxt(m.nama), styles: { halign: 'left' } },
          { content: g.tp1 !== null && g.tp1 !== undefined ? String(g.tp1) : '-', styles: { halign: 'center' } },
          { content: g.tp2 !== null && g.tp2 !== undefined ? String(g.tp2) : '-', styles: { halign: 'center' } },
          { content: g.tp3 !== null && g.tp3 !== undefined ? String(g.tp3) : '-', styles: { halign: 'center' } },
          { content: g.sts !== null && g.sts !== undefined ? String(g.sts) : '-', styles: { halign: 'center', fontStyle: 'bold', textColor: [0, 0, 0] } },
        ]);
      });
    }
    body.push([
      { content: 'Rata-Rata Nilai', colSpan: 2, styles: { fillColor: [241, 245, 249], fontStyle: 'bold', halign: 'right' } },
      { content: c1 ? (s1 / c1).toFixed(1) : '-', styles: { fillColor: [241, 245, 249], fontStyle: 'bold', halign: 'center' } },
      { content: c2 ? (s2 / c2).toFixed(1) : '-', styles: { fillColor: [241, 245, 249], fontStyle: 'bold', halign: 'center' } },
      { content: c3 ? (s3 / c3).toFixed(1) : '-', styles: { fillColor: [241, 245, 249], fontStyle: 'bold', halign: 'center' } },
      { content: cs ? (ss / cs).toFixed(1) : '-', styles: { fillColor: [241, 245, 249], fontStyle: 'bold', halign: 'center' } },
    ]);

    doc.autoTable({
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'grid',
      head: [['No', 'Mata Pelajaran', 'TP 1', 'TP 2', 'TP 3', 'STS']],
      body,
      styles: { font: 'helvetica', fontSize: isF4 ? 8.5 : 8.2, textColor: [0, 0, 0], lineColor: [0, 0, 0], lineWidth: 0.25, cellPadding: { top: isF4 ? 2.1 : 1.6, right: 2.5, bottom: isF4 ? 2.1 : 1.6, left: 2.5 }, valign: 'middle' },
      headStyles: { fillColor: [226, 232, 240], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
      columnStyles: { 0: { cellWidth: 10 }, 1: { cellWidth: contentW - 84 }, 2: { cellWidth: 18 }, 3: { cellWidth: 18 }, 4: { cellWidth: 18 }, 5: { cellWidth: 20 } }
    });

    y = doc.lastAutoTable.finalY + (isF4 ? 7.5 : 6);
    const leftW = contentW * 0.42, boxX = marginX + leftW + 6, rightW = contentW - leftW - 6;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8.6);
    doc.text('B. Ketidakhadiran', marginX, y);
    doc.text('C. Catatan Wali Kelas', boxX, y);
    const boxY = y + 3;

    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.2);
    const noteLines = doc.splitTextToSize(cleanTxt(student.attendance.catatan), rightW - 6);
    doc.autoTable({
      startY: boxY,
      margin: { left: marginX, right: pageW - marginX - leftW },
      tableWidth: leftW,
      theme: 'grid',
      body: [
        [{ content: 'Sakit', styles: { halign: 'left' } }, { content: `${student.attendance.sakit} hari`, styles: { halign: 'right', fontStyle: 'bold' } }],
        [{ content: 'Izin', styles: { halign: 'left' } }, { content: `${student.attendance.izin} hari`, styles: { halign: 'right', fontStyle: 'bold' } }],
        [{ content: 'Tanpa Keterangan (Alpha)', styles: { halign: 'left' } }, { content: `${student.attendance.alpha} hari`, styles: { halign: 'right', fontStyle: 'bold' } }],
      ],
      styles: { font: 'helvetica', fontSize: 8.2, textColor: [0, 0, 0], lineColor: [0, 0, 0], lineWidth: 0.25, cellPadding: { top: 1.7, right: 2.8, bottom: 1.7, left: 2.8 } }
    });
    const boxH = Math.max(doc.lastAutoTable.finalY - boxY, noteLines.length * 3.9 + 5.5, 18);
    doc.rect(boxX, boxY, rightW, boxH);
    doc.text(noteLines, boxX + 3, boxY + 5);

    y = boxY + boxH + (isF4 ? 10 : 8);
    const sigDrop = isF4 ? 19 : 16.5;
    if (y + 52 > pageH - 10) { doc.addPage([pageW, pageH], 'portrait'); y = 18; }
    const c1X = marginX + contentW * 0.25, c2X = marginX + contentW * 0.75;
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.text('Mengetahui,', c1X, y, { align: 'center' });
    doc.text(cleanTxt(`${RAPOR_PDF_DATA.profile.kota}, ${RAPOR_PDF_DATA.profile.tanggalRapor}`), c2X, y, { align: 'center' });
    y += 4.4;
    doc.setFont('helvetica', 'bold');
    doc.text('Orang Tua / Wali Peserta Didik', c1X, y, { align: 'center' });
    doc.text(cleanTxt(`Wali Kelas ${student.namaKelas}`), c2X, y, { align: 'center' });
    y += sigDrop;
    doc.setFontSize(9);
    doc.text('........................................', c1X, y, { align: 'center' });
    doc.text(cleanTxt(student.waliNama), c2X, y, { align: 'center' });
    y += 4.4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`NIP. ${student.waliNip}`, c2X, y, { align: 'center' });
    y += isF4 ? 10 : 7.5;
    doc.setFontSize(8.5); doc.setFont('helvetica', 'normal');
    doc.text('Mengetahui,', centerX, y, { align: 'center' });
    y += 4.4;
    doc.setFont('helvetica', 'bold');
    doc.text('Kepala Sekolah', centerX, y, { align: 'center' });
    y += sigDrop;
    doc.setFontSize(9);
    doc.text(cleanTxt(RAPOR_PDF_DATA.profile.kepalaSekolah), centerX, y, { align: 'center' });
    y += 4.4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`NIP. ${RAPOR_PDF_DATA.profile.nipKepalaSekolah}`, centerX, y, { align: 'center' });
  });

  const fname = students.length === 1
    ? `Rapor_STS_${students[0].nama.replace(/[^a-zA-Z0-9]+/g, '_')}_${RAPOR_PDF_DATA.paperSize}.pdf`
    : `Rapor_STS_Kelas_${students[0].namaKelas.replace(/[^a-zA-Z0-9]+/g, '_')}_${RAPOR_PDF_DATA.paperSize}.pdf`;
  doc.save(fname);
}
</script>

<?php if ($isStaff):
  $kopLineMeta = [
    ['key' => 'baris1', 'label' => 'Baris 1', 'hint' => 'Instansi / Dinas Pendidikan', 'placeholder' => 'PEMERINTAH DKI JAKARTA · DINAS PENDIDIKAN'],
    ['key' => 'baris2', 'label' => 'Baris 2', 'hint' => 'Nama Sekolah', 'placeholder' => 'SMP NEGERI 1 NUSANTARA'],
    ['key' => 'baris3', 'label' => 'Baris 3', 'hint' => 'Alamat & NPSN', 'placeholder' => 'Jl. Pendidikan No. 45, Kec. Menteng, Kota Jakarta Pusat · NPSN: 20532184'],
    ['key' => 'baris4', 'label' => 'Baris 4', 'hint' => 'Telepon & Email', 'placeholder' => 'Telp. (021) 3190-4421 · Email: akademik@smpn1nusantara.sch.id'],
    ['key' => 'baris5', 'label' => 'Baris 5 (Opsional)', 'hint' => 'Keterangan tambahan jika masih ada yang perlu diisi', 'placeholder' => 'Opsional — contoh: Website: www.smpn1nusantara.sch.id · Terakreditasi A'],
    ['key' => 'baris6', 'label' => 'Baris 6', 'hint' => 'Judul Utama Rapor', 'placeholder' => 'LAPORAN HASIL BELAJAR SUMATIF TENGAH SEMESTER (STS)'],
    ['key' => 'baris7', 'label' => 'Baris 7', 'hint' => 'Subjudul Kurikulum / Fase', 'placeholder' => 'Kurikulum Merdeka · Fase D (Tingkat SMP)'],
  ];
  $defaultKopTexts = [
    'baris1' => 'PEMERINTAH ' . strtoupper((string) ($schoolProfile['provinsi'] ?? 'DKI JAKARTA')) . ' · DINAS PENDIDIKAN',
    'baris2' => strtoupper((string) ($schoolProfile['nama_sekolah'] ?? 'SMP NEGERI 1 NUSANTARA')),
    'baris3' => trim((string) ($schoolProfile['alamat'] ?? '')) . ', Kec. ' . trim((string) ($schoolProfile['kecamatan'] ?? '')) . ', ' . trim((string) ($schoolProfile['kota'] ?? '')) . ' · NPSN: ' . trim((string) ($schoolProfile['npsn'] ?? '')),
    'baris4' => 'Telp. ' . trim((string) ($schoolProfile['telepon'] ?? '')) . ' · Email: ' . trim((string) ($schoolProfile['email'] ?? '')),
    'baris5' => '',
    'baris6' => 'LAPORAN HASIL BELAJAR SUMATIF TENGAH SEMESTER (STS)',
    'baris7' => 'Kurikulum Merdeka · Fase D (Tingkat SMP)',
  ];
?>
<!-- Modal Pengaturan Kop Sekolah & Data Rapor (Identik dengan SchoolSettingsModal) -->
<div id="kopSettingsModal" class="no-print fixed inset-0 z-50 hidden items-center justify-center bg-slate-900/50 p-3 sm:p-4 backdrop-blur-[1px]">
  <div class="w-full max-w-4xl rounded-xl border border-slate-200 bg-white shadow-xl flex flex-col max-h-[92vh]">
    <!-- Header -->
    <div class="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 shrink-0">
      <div>
        <h2 class="text-base sm:text-lg font-bold text-slate-900">
          Pengaturan Kop Sekolah &amp; Data Rapor
        </h2>
        <p class="text-xs text-slate-500">
          Sesuaikan teks baris 1–7, logo kop rapor, kepala sekolah, tahun pelajaran, semester, dan tanggal pembagian rapor.
        </p>
      </div>
      <button type="button" onclick="closeKopModal()"
              class="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              aria-label="Tutup pengaturan">
        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
        </svg>
      </button>
    </div>

    <!-- Tabs -->
    <div class="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-5 pt-2.5 shrink-0">
      <button type="button" id="kopTabBtnKop" onclick="switchKopTab('kop')"
              class="rounded-t-lg border px-4 py-2 text-xs font-semibold transition-colors border-slate-200 border-b-white bg-white text-blue-700 -mb-px">
        Kop Sekolah &amp; Judul (Baris 1–7)
      </button>
      <button type="button" id="kopTabBtnIdentitas" onclick="switchKopTab('identitas')"
              class="rounded-t-lg border px-4 py-2 text-xs font-semibold transition-colors border-transparent text-slate-600 hover:text-slate-900">
        Kepala Sekolah &amp; Tahun Pelajaran
      </button>
    </div>

    <form method="post" class="flex flex-col flex-1 min-h-0">
      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
      <input type="hidden" name="action" value="save_kop_settings">
      <input type="hidden" name="return_kelas_id" value="<?= (int) $selectedKelasId ?>">
      <input type="hidden" name="return_scope" value="<?= e($printScope) ?>">
      <input type="hidden" name="return_siswa_id" value="<?= (int) $selectedStudentId ?>">
      <input type="hidden" name="return_paper" value="<?= e($paperSize) ?>">

      <div class="flex-1 overflow-y-auto p-5 space-y-5">
        <!-- Tab 1: Kop Sekolah & Judul (Baris 1-7) -->
        <div id="kopTabPanelKop" class="space-y-5">
          <!-- Toolbar -->
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-3.5 py-2.5">
            <p class="text-xs text-blue-900 font-medium">
              Atur isi teks dan format huruf untuk setiap baris pada Kop Sekolah &amp; Judul Rapor.
            </p>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" onclick="resetDefaultKop()"
                      class="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors">
                <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8m0-5v5h5"/>
                </svg>
                Reset Standar
              </button>
            </div>
          </div>

          <!-- Logo Customization Section -->
          <div class="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">
              Pengaturan Logo Kiri &amp; Kanan Kop Rapor
            </h3>
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">
                  Logo Kiri (URL Gambar / Unggah File)
                </label>
                <div class="flex items-center gap-2">
                  <input type="text" id="modalLogoKiri" name="logo_kiri" value="<?= e($schoolProfile['logo_kiri'] ?? '') ?>"
                         oninput="renderKopPreview()" placeholder="https://example.com/logo-kiri.png"
                         class="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none">
                  <button type="button" id="resetLogoKiriBtn" onclick="clearKopLogo('Kiri')"
                          class="<?= empty($schoolProfile['logo_kiri']) ? 'hidden' : '' ?> text-xs text-rose-600 hover:underline shrink-0">
                    Reset
                  </button>
                </div>
                <p class="mt-1 text-[10px] text-slate-500">Atau unggah file gambar lokal:</p>
                <input type="file" id="modalLogoKiriFile" accept="image/*" onchange="handleKopLogoFile(this, 'Kiri')"
                       class="mt-1 text-xs text-slate-600 file:mr-2 file:rounded file:border-0 file:bg-blue-50 file:px-2 file:py-1 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100">
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">
                  Logo Kanan (URL Gambar / Unggah File)
                </label>
                <div class="flex items-center gap-2">
                  <input type="text" id="modalLogoKanan" name="logo_kanan" value="<?= e($schoolProfile['logo_kanan'] ?? '') ?>"
                         oninput="renderKopPreview()" placeholder="https://example.com/logo-kanan.png"
                         class="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none">
                  <button type="button" id="resetLogoKananBtn" onclick="clearKopLogo('Kanan')"
                          class="<?= empty($schoolProfile['logo_kanan']) ? 'hidden' : '' ?> text-xs text-rose-600 hover:underline shrink-0">
                    Reset
                  </button>
                </div>
                <p class="mt-1 text-[10px] text-slate-500">Atau unggah file gambar lokal:</p>
                <input type="file" id="modalLogoKananFile" accept="image/*" onchange="handleKopLogoFile(this, 'Kanan')"
                       class="mt-1 text-xs text-slate-600 file:mr-2 file:rounded file:border-0 file:bg-blue-50 file:px-2 file:py-1 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100">
              </div>
            </div>
          </div>

          <!-- Baris 1 - 7 Editor -->
          <div class="space-y-2.5">
            <?php foreach ($kopLineMeta as $idx => $item):
              $key = $item['key'];
              $st = $styles[$key];
              $isNormal = !$st['bold'] && !$st['italic'];
            ?>
              <?php if ($idx === 5): ?>
                <div class="pt-2 pb-0.5 flex items-center gap-2">
                  <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Bagian Judul Dokumen Rapor
                  </span>
                  <div class="h-px flex-1 bg-slate-200"></div>
                </div>
              <?php endif; ?>

              <div class="rounded-lg border border-slate-200 bg-slate-50/60 p-3 space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="inline-flex items-center rounded bg-blue-900 px-2 py-0.5 text-[11px] font-bold text-white">
                      <?= e($item['label']) ?>
                    </span>
                    <span class="text-xs font-medium text-slate-700">
                      <?= e($item['hint']) ?>
                    </span>
                  </div>

                  <!-- Format Controls: Normal, Tebal, Miring, Ukuran Font -->
                  <div class="flex flex-wrap items-center gap-1.5">
                    <input type="hidden" id="styleBoldVal_<?= $key ?>" name="style_bold_<?= $key ?>" value="<?= $st['bold'] ? '1' : '0' ?>">
                    <input type="hidden" id="styleItalicVal_<?= $key ?>" name="style_italic_<?= $key ?>" value="<?= $st['italic'] ? '1' : '0' ?>">

                    <div class="inline-flex items-center rounded-md border border-slate-300 bg-white p-0.5"
                         role="group" aria-label="Gaya huruf <?= e($item['label']) ?>">
                      <button type="button" id="btnNormal_<?= $key ?>" onclick="setKopLineNormal('<?= $key ?>')"
                              class="rounded px-2 py-1 text-[11px] font-medium transition-colors <?= $isNormal ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100' ?>"
                              title="Tulisan Normal">
                        Normal
                      </button>
                      <button type="button" id="btnBold_<?= $key ?>" onclick="toggleKopLineStyle('<?= $key ?>', 'bold')"
                              class="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-bold transition-colors <?= $st['bold'] ? 'bg-blue-700 text-white' : 'text-slate-700 hover:bg-slate-100' ?>"
                              title="Tulisan Tebal">
                        <svg class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M6 4h8a4 4 0 014 4 4 4 0 01-4 4H6zM6 12h9a4 4 0 014 4 4 4 0 01-4 4H6z"/>
                        </svg>
                        Tebal
                      </button>
                      <button type="button" id="btnItalic_<?= $key ?>" onclick="toggleKopLineStyle('<?= $key ?>', 'italic')"
                              class="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] italic font-medium transition-colors <?= $st['italic'] ? 'bg-blue-700 text-white' : 'text-slate-700 hover:bg-slate-100' ?>"
                              title="Tulisan Miring">
                        <svg class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M19 4h-9M14 20H5M15 4L9 20"/>
                        </svg>
                        Miring
                      </button>
                    </div>

                    <!-- Font Size Stepper -->
                    <div class="inline-flex items-center rounded-md border border-slate-300 bg-white">
                      <button type="button" onclick="stepKopFontSize('<?= $key ?>', -1)"
                              class="px-1.5 py-1 text-slate-600 hover:bg-slate-100 rounded-l-md"
                              aria-label="Perkecil ukuran font <?= e($item['label']) ?>">
                        <svg class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14"/>
                        </svg>
                      </button>
                      <input type="number" min="8" max="36" id="styleSizeVal_<?= $key ?>" name="style_size_<?= $key ?>"
                             value="<?= (int) $st['fontSize'] ?>" oninput="renderKopPreview()"
                             class="w-11 border-x border-slate-200 py-0.5 text-center font-mono text-xs font-semibold text-slate-900 focus:outline-none"
                             aria-label="Ukuran font <?= e($item['label']) ?>">
                      <span class="pr-1.5 text-[10px] font-mono text-slate-500">px</span>
                      <button type="button" onclick="stepKopFontSize('<?= $key ?>', 1)"
                              class="px-1.5 py-1 text-slate-600 hover:bg-slate-100 rounded-r-md border-l border-slate-200"
                              aria-label="Perbesar ukuran font <?= e($item['label']) ?>">
                        <svg class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M12 5v14M5 12h14"/>
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>

                <input type="text" id="kopText_<?= $key ?>" name="kop_<?= $key ?>"
                       value="<?= e($schoolProfile["kop_{$key}"] ?? '') ?>"
                       oninput="renderKopPreview()"
                       placeholder="<?= e($item['placeholder']) ?>"
                       class="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none">
              </div>
            <?php endforeach; ?>
          </div>

          <!-- Live Mini Preview -->
          <div class="rounded-lg border border-slate-300 bg-white p-4">
            <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Pratinjau Kop Sekolah &amp; Judul Rapor
            </p>
            <div class="flex items-center justify-between border-b-2 border-black pb-3">
              <img id="previewLogoKiriImg" src="<?= e($schoolProfile['logo_kiri'] ?? '') ?>" alt="Logo Kiri"
                   class="<?= empty($schoolProfile['logo_kiri']) ? 'hidden' : '' ?> h-14 w-14 object-contain shrink-0">
              <svg id="previewLogoKiriCrest" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"
                   class="<?= empty($schoolProfile['logo_kiri']) ? '' : 'hidden' ?> h-14 w-14 shrink-0" aria-hidden="true">
                <path d="M32 4L56 13V31C56 44.5 45.8 55.9 32 60C18.2 55.9 8 44.5 8 31V13L32 4Z" fill="#eff6ff" stroke="#1e3a8a" stroke-width="2.5" stroke-linejoin="round"/>
                <path d="M32 9.5L50.5 16.5V30.5C50.5 41.2 42.6 50.3 32 54C21.4 50.3 13.5 41.2 13.5 30.5V16.5L32 9.5Z" stroke="#2563eb" stroke-width="1.2" stroke-linejoin="round"/>
                <path d="M21 25C24.5 23.5 28.5 24 32 26.5C35.5 24 39.5 23.5 43 25V39.5C39.5 38 35.5 38.5 32 41C28.5 38.5 24.5 38 21 39.5V25Z" fill="#ffffff" stroke="#1e3a8a" stroke-width="2" stroke-linejoin="round"/>
                <path d="M32 26.5V41" stroke="#1e3a8a" stroke-width="1.8" stroke-linecap="round"/>
                <circle cx="32" cy="18.5" r="2.8" fill="#d97706"/>
                <path d="M26 46H38" stroke="#d97706" stroke-width="2" stroke-linecap="round"/>
              </svg>

              <div class="flex-1 text-center text-black space-y-0.5 px-2">
                <?php for ($i = 1; $i <= 5; $i++):
                  $key = "baris{$i}";
                  $txt = (string) ($schoolProfile["kop_{$key}"] ?? '');
                  $st = $styles[$key];
                ?>
                  <p id="previewLine_<?= $key ?>"
                     style="font-weight:<?= $st['bold'] ? '700' : '400' ?>;font-style:<?= $st['italic'] ? 'italic' : 'normal' ?>;font-size:<?= (int) $st['fontSize'] ?>px;line-height:1.35;"
                     class="text-black <?= trim($txt) === '' ? 'hidden' : '' ?>">
                    <?= e($txt) ?>
                  </p>
                <?php endfor; ?>
              </div>

              <img id="previewLogoKananImg" src="<?= e($schoolProfile['logo_kanan'] ?? '') ?>" alt="Logo Kanan"
                   class="<?= empty($schoolProfile['logo_kanan']) ? 'hidden' : '' ?> h-14 w-14 object-contain shrink-0">
              <svg id="previewLogoKananCrest" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"
                   class="<?= empty($schoolProfile['logo_kanan']) ? '' : 'hidden' ?> h-14 w-14 shrink-0" aria-hidden="true">
                <path d="M32 4L56 13V31C56 44.5 45.8 55.9 32 60C18.2 55.9 8 44.5 8 31V13L32 4Z" fill="#eff6ff" stroke="#1e3a8a" stroke-width="2.5" stroke-linejoin="round"/>
                <path d="M32 9.5L50.5 16.5V30.5C50.5 41.2 42.6 50.3 32 54C21.4 50.3 13.5 41.2 13.5 30.5V16.5L32 9.5Z" stroke="#2563eb" stroke-width="1.2" stroke-linejoin="round"/>
                <path d="M21 25C24.5 23.5 28.5 24 32 26.5C35.5 24 39.5 23.5 43 25V39.5C39.5 38 35.5 38.5 32 41C28.5 38.5 24.5 38 21 39.5V25Z" fill="#ffffff" stroke="#1e3a8a" stroke-width="2" stroke-linejoin="round"/>
                <path d="M32 26.5V41" stroke="#1e3a8a" stroke-width="1.8" stroke-linecap="round"/>
                <circle cx="32" cy="18.5" r="2.8" fill="#d97706"/>
                <path d="M26 46H38" stroke="#d97706" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </div>
            <div class="mt-3 text-center text-black space-y-0.5">
              <?php for ($i = 6; $i <= 7; $i++):
                $key = "baris{$i}";
                $txt = (string) ($schoolProfile["kop_{$key}"] ?? '');
                $st = $styles[$key];
              ?>
                <p id="previewLine_<?= $key ?>"
                   style="font-weight:<?= $st['bold'] ? '700' : '400' ?>;font-style:<?= $st['italic'] ? 'italic' : 'normal' ?>;font-size:<?= (int) $st['fontSize'] ?>px;line-height:1.35;"
                   class="text-black <?= trim($txt) === '' ? 'hidden' : '' ?>">
                  <?= e($txt) ?>
                </p>
              <?php endfor; ?>
            </div>
          </div>
        </div>

        <!-- Tab 2: Kepala Sekolah & Tahun Pelajaran -->
        <div id="kopTabPanelIdentitas" class="hidden grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1.5">
              Nama Kepala Sekolah
            </label>
            <input type="text" required name="kepala_sekolah" value="<?= e($schoolProfile['kepala_sekolah'] ?? '') ?>"
                   class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none">
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1.5">
              NIP Kepala Sekolah
            </label>
            <input type="text" name="nip_kepala_sekolah" value="<?= e($schoolProfile['nip_kepala_sekolah'] ?? '') ?>"
                   class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none">
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1.5">
              Tahun Pelajaran
            </label>
            <input type="text" required name="tahun_ajaran" value="<?= e($schoolProfile['tahun_ajaran'] ?? '') ?>"
                   class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none">
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1.5">
              Semester
            </label>
            <select name="semester" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none bg-white">
              <option value="Ganjil" <?= ($schoolProfile['semester'] ?? 'Ganjil') === 'Ganjil' ? 'selected' : '' ?>>Ganjil</option>
              <option value="Genap" <?= ($schoolProfile['semester'] ?? 'Ganjil') === 'Genap' ? 'selected' : '' ?>>Genap</option>
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-medium text-slate-700 mb-1.5">
              Tanggal Pembagian Rapor
            </label>
            <input type="text" required name="tanggal_rapor" value="<?= e($schoolProfile['tanggal_rapor'] ?? '') ?>"
                   class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none">
          </div>
        </div>
      </div>

      <div class="flex items-center justify-end gap-3 border-t border-slate-200 px-5 py-3.5 bg-slate-50 rounded-b-xl shrink-0">
        <button type="button" onclick="closeKopModal()"
                class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0">
          Batal
        </button>
        <button type="submit"
                class="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0">
          Simpan Pengaturan
        </button>
      </div>
    </form>
  </div>
</div>

<script>
const DEFAULT_KOP_TEXTS = <?= json_encode($defaultKopTexts, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;
const DEFAULT_KOP_STYLES_MAP = <?= json_encode(default_kop_styles(), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;
const KOP_KEYS = ['baris1', 'baris2', 'baris3', 'baris4', 'baris5', 'baris6', 'baris7'];

function openKopModal(tab) {
  const modal = document.getElementById('kopSettingsModal');
  if (!modal) return;
  switchKopTab(tab === 'identitas' ? 'identitas' : 'kop');
  renderKopPreview();
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeKopModal() {
  const modal = document.getElementById('kopSettingsModal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function switchKopTab(tab) {
  const panelKop = document.getElementById('kopTabPanelKop');
  const panelIdentitas = document.getElementById('kopTabPanelIdentitas');
  const btnKop = document.getElementById('kopTabBtnKop');
  const btnIdentitas = document.getElementById('kopTabBtnIdentitas');

  const activeCls = 'rounded-t-lg border px-4 py-2 text-xs font-semibold transition-colors border-slate-200 border-b-white bg-white text-blue-700 -mb-px';
  const inactiveCls = 'rounded-t-lg border px-4 py-2 text-xs font-semibold transition-colors border-transparent text-slate-600 hover:text-slate-900';

  if (tab === 'identitas') {
    panelKop.classList.add('hidden');
    panelIdentitas.classList.remove('hidden');
    panelIdentitas.classList.add('grid');
    btnKop.className = inactiveCls;
    btnIdentitas.className = activeCls;
  } else {
    panelIdentitas.classList.add('hidden');
    panelIdentitas.classList.remove('grid');
    panelKop.classList.remove('hidden');
    btnKop.className = activeCls;
    btnIdentitas.className = inactiveCls;
  }
}

function syncStyleButtons(key) {
  const bold = document.getElementById('styleBoldVal_' + key).value === '1';
  const italic = document.getElementById('styleItalicVal_' + key).value === '1';
  const isNormal = !bold && !italic;

  const btnNormal = document.getElementById('btnNormal_' + key);
  const btnBold = document.getElementById('btnBold_' + key);
  const btnItalic = document.getElementById('btnItalic_' + key);

  btnNormal.className = 'rounded px-2 py-1 text-[11px] font-medium transition-colors ' +
    (isNormal ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100');
  btnBold.className = 'inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-bold transition-colors ' +
    (bold ? 'bg-blue-700 text-white' : 'text-slate-700 hover:bg-slate-100');
  btnItalic.className = 'inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] italic font-medium transition-colors ' +
    (italic ? 'bg-blue-700 text-white' : 'text-slate-700 hover:bg-slate-100');
}

function setKopLineNormal(key) {
  document.getElementById('styleBoldVal_' + key).value = '0';
  document.getElementById('styleItalicVal_' + key).value = '0';
  syncStyleButtons(key);
  renderKopPreview();
}

function toggleKopLineStyle(key, prop) {
  const el = document.getElementById((prop === 'bold' ? 'styleBoldVal_' : 'styleItalicVal_') + key);
  el.value = el.value === '1' ? '0' : '1';
  syncStyleButtons(key);
  renderKopPreview();
}

function stepKopFontSize(key, delta) {
  const input = document.getElementById('styleSizeVal_' + key);
  const cur = parseInt(input.value, 10) || 12;
  input.value = String(Math.max(8, Math.min(36, cur + delta)));
  renderKopPreview();
}

function clearKopLogo(side) {
  document.getElementById('modalLogo' + side).value = '';
  const fileEl = document.getElementById('modalLogo' + side + 'File');
  if (fileEl) fileEl.value = '';
  renderKopPreview();
}

function handleKopLogoFile(input, side) {
  const file = input.files && input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(ev) {
    document.getElementById('modalLogo' + side).value = String(ev.target.result || '');
    renderKopPreview();
  };
  reader.readAsDataURL(file);
}

function resetDefaultKop() {
  KOP_KEYS.forEach((key) => {
    const textEl = document.getElementById('kopText_' + key);
    const boldEl = document.getElementById('styleBoldVal_' + key);
    const italicEl = document.getElementById('styleItalicVal_' + key);
    const sizeEl = document.getElementById('styleSizeVal_' + key);
    const defStyle = DEFAULT_KOP_STYLES_MAP[key];

    if (textEl) textEl.value = DEFAULT_KOP_TEXTS[key] || '';
    if (boldEl) boldEl.value = defStyle.bold ? '1' : '0';
    if (italicEl) italicEl.value = defStyle.italic ? '1' : '0';
    if (sizeEl) sizeEl.value = String(defStyle.fontSize);
    syncStyleButtons(key);
  });
  renderKopPreview();
}

function renderKopPreview() {
  ['Kiri', 'Kanan'].forEach((side) => {
    const val = (document.getElementById('modalLogo' + side).value || '').trim();
    const imgEl = document.getElementById('previewLogo' + side + 'Img');
    const crestEl = document.getElementById('previewLogo' + side + 'Crest');
    const resetBtn = document.getElementById('resetLogo' + side + 'Btn');
    if (val) {
      imgEl.src = val;
      imgEl.classList.remove('hidden');
      crestEl.classList.add('hidden');
      if (resetBtn) resetBtn.classList.remove('hidden');
    } else {
      imgEl.src = '';
      imgEl.classList.add('hidden');
      crestEl.classList.remove('hidden');
      if (resetBtn) resetBtn.classList.add('hidden');
    }
  });

  KOP_KEYS.forEach((key) => {
    const text = document.getElementById('kopText_' + key).value || '';
    const bold = document.getElementById('styleBoldVal_' + key).value === '1';
    const italic = document.getElementById('styleItalicVal_' + key).value === '1';
    const rawSize = parseInt(document.getElementById('styleSizeVal_' + key).value, 10) || 12;
    const fontSize = Math.max(8, Math.min(36, rawSize));

    const prevEl = document.getElementById('previewLine_' + key);
    if (!prevEl) return;
    if (!text.trim()) {
      prevEl.classList.add('hidden');
    } else {
      prevEl.classList.remove('hidden');
      prevEl.textContent = text;
      prevEl.style.fontWeight = bold ? '700' : '400';
      prevEl.style.fontStyle = italic ? 'italic' : 'normal';
      prevEl.style.fontSize = fontSize + 'px';
      prevEl.style.lineHeight = '1.35';
    }
  });
}
</script>
<?php endif; ?>
<?php require __DIR__ . '/includes/layout_bottom.php'; ?>
