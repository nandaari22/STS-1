<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';
require_login();

$pdo = get_pdo();
$schoolProfile = get_school_profile($pdo);
$role = current_role();
$activeMenu = 'dashboard';
$pageTitle = 'Dashboard';

require __DIR__ . '/includes/layout_top.php';

if ($role === 'admin' || $role === 'guru'):
    $totalKelas = (int) $pdo->query('SELECT COUNT(*) FROM kelas')->fetchColumn();
    $totalSiswa = (int) $pdo->query("SELECT COUNT(*) FROM siswa WHERE status = 'Aktif'")->fetchColumn();
    $totalWali = (int) $pdo->query('SELECT COUNT(*) FROM wali_kelas')->fetchColumn();
    $totalMapel = (int) $pdo->query('SELECT COUNT(*) FROM mapel')->fetchColumn();

    $gradeSummary = $pdo->query("
        SELECT COUNT(*) AS filled,
               COALESCE(SUM(n.sts), 0) AS sum_sts,
               COALESCE(SUM(CASE WHEN n.sts >= m.kktp THEN 1 ELSE 0 END), 0) AS tuntas_count
        FROM nilai_sts n
        INNER JOIN siswa s ON s.id = n.siswa_id
        INNER JOIN mapel m ON m.id = n.mapel_id
        WHERE s.status = 'Aktif' AND n.sts IS NOT NULL
    ")->fetch();

    $totalNilaiTerisi = (int) ($gradeSummary['filled'] ?? 0);
    $sumSts = (float) ($gradeSummary['sum_sts'] ?? 0);
    $tuntasCount = (int) ($gradeSummary['tuntas_count'] ?? 0);
    $targetNilai = $totalSiswa * $totalMapel;
    $persenProgres = $targetNilai > 0 ? (int) round(($totalNilaiTerisi / $targetNilai) * 100) : 0;
    $rataSekolah = $totalNilaiTerisi > 0 ? number_format($sumSts / $totalNilaiTerisi, 1) : '0.0';
    $persenTuntas = $totalNilaiTerisi > 0 ? (int) round(($tuntasCount / $totalNilaiTerisi) * 100) : 0;

    $absenTotals = $pdo->query("
        SELECT COALESCE(SUM(kh.sakit), 0) AS total_sakit,
               COALESCE(SUM(kh.izin), 0) AS total_izin,
               COALESCE(SUM(kh.alpha), 0) AS total_alpha
        FROM ketidakhadiran kh
        INNER JOIN siswa s ON s.id = kh.siswa_id
        WHERE s.status = 'Aktif'
    ")->fetch();
    $totalSakit = (int) ($absenTotals['total_sakit'] ?? 0);
    $totalIzin = (int) ($absenTotals['total_izin'] ?? 0);
    $totalAlpha = (int) ($absenTotals['total_alpha'] ?? 0);

    $kelasProgress = $pdo->query("
        SELECT k.id, k.nama_kelas, k.tingkat, k.ruang, w.nama AS nama_wali,
               COUNT(DISTINCT s.id) AS jml_siswa,
               SUM(CASE WHEN n.sts IS NOT NULL THEN 1 ELSE 0 END) AS nilai_terisi,
               AVG(n.sts) AS rata_rata
        FROM kelas k
        LEFT JOIN wali_kelas w ON w.id = k.wali_kelas_id
        LEFT JOIN siswa s ON s.kelas_id = k.id AND s.status = 'Aktif'
        LEFT JOIN nilai_sts n ON n.siswa_id = s.id
        GROUP BY k.id, k.nama_kelas, k.tingkat, k.ruang, w.nama
        ORDER BY k.tingkat, k.nama_kelas
    ")->fetchAll();

    $studentScoresRaw = $pdo->query("
        SELECT s.id AS siswa_id, s.nama, k.id AS kelas_id, k.nama_kelas, k.tingkat,
               AVG(n.sts) AS avg_sts, COUNT(n.sts) AS graded_count
        FROM siswa s
        INNER JOIN kelas k ON k.id = s.kelas_id
        INNER JOIN nilai_sts n ON n.siswa_id = s.id AND n.sts IS NOT NULL
        WHERE s.status = 'Aktif'
        GROUP BY s.id, s.nama, k.id, k.nama_kelas, k.tingkat
    ")->fetchAll();

    $topStudentsPerGrade = [7 => [], 8 => [], 9 => []];
    foreach ($studentScoresRaw as $row) {
        $t = (int) $row['tingkat'];
        if (isset($topStudentsPerGrade[$t])) {
            $topStudentsPerGrade[$t][] = [
                'siswa_id' => (int) $row['siswa_id'],
                'nama' => (string) $row['nama'],
                'kelas_id' => (int) $row['kelas_id'],
                'nama_kelas' => (string) $row['nama_kelas'],
                'avg_sts' => (float) $row['avg_sts'],
                'graded_count' => (int) $row['graded_count'],
            ];
        }
    }
    foreach ($topStudentsPerGrade as $t => $list) {
        usort($list, static function ($a, $b) {
            if ($b['avg_sts'] !== $a['avg_sts']) {
                return $b['avg_sts'] <=> $a['avg_sts'];
            }
            if ($b['graded_count'] !== $a['graded_count']) {
                return $b['graded_count'] <=> $a['graded_count'];
            }
            return strcmp($a['nama'], $b['nama']);
        });
        $topStudentsPerGrade[$t] = array_slice($list, 0, 3);
    }

    $gradeStudentCounts = [];
    foreach ($pdo->query("SELECT k.tingkat, COUNT(s.id) AS cnt FROM siswa s INNER JOIN kelas k ON k.id = s.kelas_id WHERE s.status = 'Aktif' GROUP BY k.tingkat")->fetchAll() as $gc) {
        $gradeStudentCounts[(int) $gc['tingkat']] = (int) $gc['cnt'];
    }

    $subjectScoresRaw = $pdo->query("
        SELECT k.tingkat, m.id AS mapel_id, m.kode, m.nama, AVG(n.sts) AS avg_sts
        FROM nilai_sts n
        INNER JOIN siswa s ON s.id = n.siswa_id
        INNER JOIN kelas k ON k.id = s.kelas_id
        INNER JOIN mapel m ON m.id = n.mapel_id
        WHERE s.status = 'Aktif' AND n.sts IS NOT NULL
        GROUP BY k.tingkat, m.id, m.kode, m.nama
    ")->fetchAll();

    $topSubjectsPerGrade = [7 => [], 8 => [], 9 => []];
    foreach ($subjectScoresRaw as $row) {
        $t = (int) $row['tingkat'];
        if (isset($topSubjectsPerGrade[$t])) {
            $topSubjectsPerGrade[$t][] = [
                'kode' => (string) $row['kode'],
                'nama' => (string) $row['nama'],
                'avg_sts' => (float) $row['avg_sts'],
            ];
        }
    }
    foreach ($topSubjectsPerGrade as $t => $list) {
        usort($list, static fn($a, $b) => $b['avg_sts'] <=> $a['avg_sts']);
        $topSubjectsPerGrade[$t] = array_slice($list, 0, 5);
    }

    $gradeLabels = [7 => 'Kelas VII', 8 => 'Kelas VIII', 9 => 'Kelas IX'];
?>
<div class="space-y-6">
  <!-- Jewel-Tone Hero Header -->
  <div class="rounded-2xl bg-gradient-to-r from-indigo-900 via-blue-800 to-teal-700 p-5 sm:p-6 text-white shadow-sm">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-xs font-medium text-sky-200">
          Ringkasan Akademik · TA <?= e($schoolProfile['tahun_ajaran']) ?> · Semester <?= e($schoolProfile['semester']) ?>
        </p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight">
          Dashboard Sumatif Tengah Semester
        </h1>
        <p class="mt-1 text-sm text-blue-100">
          Pantau progres input nilai TP &amp; STS, rekap ketidakhadiran, dan kesiapan cetak rapor <?= e($schoolProfile['nama_sekolah']) ?>.
        </p>
      </div>

      <div class="flex items-center gap-2.5 shrink-0">
        <a href="input_nilai.php"
           class="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/25 transition-colors whitespace-nowrap shrink-0">
          Input Nilai STS
        </a>
        <a href="cetak_rapor.php"
           class="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 shadow-xs">
          Cetak Rapor STS
        </a>
      </div>
    </div>
  </div>

  <!-- 4-Column Jewel-Tone KPI Cards -->
  <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <div class="rounded-xl bg-gradient-to-br from-blue-700 to-indigo-800 p-5 text-white shadow-xs flex flex-col justify-between">
      <div>
        <p class="text-xs font-medium text-blue-100">Rombongan Belajar</p>
        <p class="mt-2 text-3xl font-bold tracking-tight font-mono tabular-nums"><?= $totalKelas ?></p>
        <p class="mt-1 text-xs text-blue-100 tabular-nums"><?= $totalWali ?> wali kelas · Jenjang VII–IX</p>
      </div>
      <a href="data_kelas.php" class="mt-4 inline-block text-xs font-semibold text-sky-200 hover:text-white">
        Kelola Data Kelas →
      </a>
    </div>

    <div class="rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white shadow-xs flex flex-col justify-between">
      <div>
        <p class="text-xs font-medium text-emerald-50">Peserta Didik Aktif</p>
        <p class="mt-2 text-3xl font-bold tracking-tight font-mono tabular-nums"><?= $totalSiswa ?></p>
        <p class="mt-1 text-xs text-emerald-50 tabular-nums"><?= $totalMapel ?> mata pelajaran SMP</p>
      </div>
      <a href="data_siswa.php" class="mt-4 inline-block text-xs font-semibold text-emerald-100 hover:text-white">
        Kelola Data Siswa →
      </a>
    </div>

    <div class="rounded-xl bg-gradient-to-br from-amber-600 to-orange-700 p-5 text-white shadow-xs flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between gap-2 text-xs font-medium text-amber-50">
          <span>Progres Input STS</span>
          <span class="font-semibold text-white"><?= $persenProgres === 100 ? 'Lengkap' : 'Berjalan' ?></span>
        </div>
        <div class="mt-2 flex items-baseline gap-2">
          <p class="text-3xl font-bold tracking-tight font-mono tabular-nums"><?= $persenProgres ?>%</p>
          <span class="text-xs font-mono tabular-nums text-amber-100"><?= $totalNilaiTerisi ?>/<?= $targetNilai ?> entri</span>
        </div>
      </div>
      <div class="mt-4">
        <div class="h-1.5 w-full overflow-hidden rounded-full bg-black/25">
          <div class="h-full rounded-full bg-white" style="width: <?= $persenProgres ?>%"></div>
        </div>
      </div>
    </div>

    <div class="rounded-xl bg-gradient-to-br from-violet-700 to-purple-800 p-5 text-white shadow-xs flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between gap-2 text-xs font-medium text-violet-100">
          <span>Rata-Rata STS Sekolah</span>
          <span class="font-semibold text-emerald-300 tabular-nums"><?= $persenTuntas ?>% tuntas</span>
        </div>
        <p class="mt-2 text-3xl font-bold tracking-tight font-mono tabular-nums"><?= $rataSekolah ?></p>
      </div>
      <p class="mt-4 text-xs text-violet-100 tabular-nums">
        Absen: <?= $totalSakit ?> Sakit · <?= $totalIzin ?> Izin · <?= $totalAlpha ?> Alpha
      </p>
    </div>
  </div>

  <!-- Main Split: 8 cols Class Readiness Table + 4 cols Top Students per Grade -->
  <div class="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
    <div class="lg:col-span-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div class="border-b border-slate-200 bg-gradient-to-r from-slate-50 to-blue-50/40 px-5 py-4 space-y-3">
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 class="text-base font-semibold text-slate-900">Rekap Kesiapan STS per Kelas</h2>
            <p class="text-xs text-slate-500">Progres pengisian nilai, rata-rata capaian, dan akses cepat per rombel</p>
          </div>
          <a href="data_wali_kelas.php" class="text-xs font-semibold text-indigo-700 hover:text-indigo-800 whitespace-nowrap shrink-0">
            Data Wali Kelas →
          </a>
        </div>

        <div class="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between pt-1">
          <div id="gradeTabs" class="inline-flex items-center gap-1 rounded-lg bg-indigo-50/90 p-1 self-start">
            <button type="button" data-grade="all" onclick="setClassGradeFilter('all')" class="grade-tab rounded-md px-3 py-1.5 text-xs font-medium bg-indigo-700 text-white shadow-sm whitespace-nowrap shrink-0">Semua</button>
            <button type="button" data-grade="7" onclick="setClassGradeFilter('7')" class="grade-tab rounded-md px-3 py-1.5 text-xs font-medium text-indigo-900/75 hover:text-indigo-900 whitespace-nowrap shrink-0">Kelas VII</button>
            <button type="button" data-grade="8" onclick="setClassGradeFilter('8')" class="grade-tab rounded-md px-3 py-1.5 text-xs font-medium text-indigo-900/75 hover:text-indigo-900 whitespace-nowrap shrink-0">Kelas VIII</button>
            <button type="button" data-grade="9" onclick="setClassGradeFilter('9')" class="grade-tab rounded-md px-3 py-1.5 text-xs font-medium text-indigo-900/75 hover:text-indigo-900 whitespace-nowrap shrink-0">Kelas IX</button>
          </div>

          <input type="text" id="classSearchInput" oninput="applyClassFilter()" placeholder="Cari kelas atau wali..."
                 aria-label="Cari kelas atau wali kelas"
                 class="w-full sm:w-56 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none">
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-[13px] text-left">
          <thead>
            <tr class="bg-gradient-to-r from-indigo-900 to-blue-900 text-xs font-semibold text-white">
              <th class="px-5 py-3">Kelas</th>
              <th class="px-4 py-3">Wali Kelas</th>
              <th class="px-3 py-3 text-right">Siswa</th>
              <th class="px-3 py-3 text-right">Rata-rata</th>
              <th class="px-4 py-3">Progres Nilai</th>
              <th class="px-5 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody id="classTableBody" class="divide-y divide-slate-100">
            <?php foreach ($kelasProgress as $kp):
              $target = (int) $kp['jml_siswa'] * $totalMapel;
              $filled = (int) $kp['nilai_terisi'];
              $pct = $target > 0 ? (int) round(($filled / $target) * 100) : 0;
              $avg = $kp['rata_rata'] !== null ? number_format((float) $kp['rata_rata'], 1) : '-';
              $statusLabel = $pct === 100 ? 'Lengkap' : ($pct > 0 ? 'Berjalan' : 'Belum Diisi');
              $statusColor = $pct === 100 ? 'text-emerald-700' : ($pct > 0 ? 'text-amber-700' : 'text-slate-500');
              $barColor = $pct === 100 ? 'bg-gradient-to-r from-emerald-500 to-teal-500' : ($pct > 0 ? 'bg-gradient-to-r from-blue-600 to-indigo-600' : 'bg-slate-300');
              $searchStr = to_lower(trim(($kp['nama_kelas'] ?? '') . ' ' . ($kp['nama_wali'] ?? '') . ' ' . ($kp['ruang'] ?? '')));
            ?>
              <tr class="class-row even:bg-slate-50/60 hover:bg-blue-50/50 transition-colors"
                  data-tingkat="<?= (int) $kp['tingkat'] ?>"
                  data-search="<?= e($searchStr) ?>">
                <td class="px-5 py-3 whitespace-nowrap">
                  <span class="font-semibold text-slate-900"><?= e($kp['nama_kelas']) ?></span>
                  <?php if (!empty($kp['ruang'])): ?>
                    <span class="ml-2 text-xs text-slate-500">· <?= e($kp['ruang']) ?></span>
                  <?php endif; ?>
                </td>
                <td class="px-4 py-3 text-slate-700"><?= e($kp['nama_wali'] ?: 'Belum ditugaskan') ?></td>
                <td class="px-3 py-3 text-right font-mono tabular-nums text-slate-700"><?= (int) $kp['jml_siswa'] ?></td>
                <td class="px-3 py-3 text-right font-mono tabular-nums font-semibold text-indigo-700"><?= $avg ?></td>
                <td class="px-4 py-3">
                  <div class="flex items-center gap-2.5">
                    <div class="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                      <div class="h-full rounded-full <?= $barColor ?>" style="width: <?= $pct ?>%"></div>
                    </div>
                    <span class="font-mono text-xs tabular-nums text-slate-700 w-9 text-right"><?= $pct ?>%</span>
                    <span class="hidden xl:inline text-xs font-medium <?= $statusColor ?>"><?= $statusLabel ?></span>
                  </div>
                </td>
                <td class="px-5 py-3 text-right whitespace-nowrap space-x-3">
                  <a href="input_nilai.php?kelas_id=<?= (int) $kp['id'] ?>" class="text-xs font-semibold text-blue-700 hover:underline">Input Nilai</a>
                  <a href="cetak_rapor.php?kelas_id=<?= (int) $kp['id'] ?>" class="text-xs font-semibold text-emerald-700 hover:underline">Rapor</a>
                </td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
        <div id="classEmptyState" class="hidden px-5 py-10 text-center">
          <p class="text-sm font-medium text-slate-700">Tidak ada rombongan belajar yang sesuai filter.</p>
          <p class="mt-1 text-xs text-slate-500">Ubah kata kunci pencarian atau pilih tab semua jenjang.</p>
          <button type="button" onclick="resetClassFilter()" class="mt-3 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100">
            Reset Filter
          </button>
        </div>
      </div>
    </div>

    <!-- Right 4 cols: Top Students per Grade -->
    <div class="lg:col-span-4 rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div class="flex items-center gap-3 border-b border-slate-200 bg-gradient-to-r from-amber-50/80 to-orange-50/40 px-5 py-4">
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 21h8m-4-4v4m-5-9a5 5 0 0010 0V4H7v8zm-2-6H3v2a3 3 0 003 3h1m12-5h2v2a3 3 0 01-3 3h-1"/>
          </svg>
        </div>
        <div class="min-w-0">
          <h2 class="text-base font-semibold text-slate-900 truncate">Nilai Terbaik per Jenjang</h2>
          <p class="text-xs text-slate-500 truncate">3 peraih rata-rata STS tertinggi</p>
        </div>
      </div>

      <div class="divide-y divide-slate-200">
        <?php foreach ([7, 8, 9] as $tingkat):
          $topList = $topStudentsPerGrade[$tingkat];
          $gradeColor = $tingkat === 7 ? 'text-blue-700' : ($tingkat === 8 ? 'text-emerald-700' : 'text-violet-700');
        ?>
          <div class="px-5 py-4">
            <div class="flex items-center justify-between mb-2.5">
              <h3 class="text-xs font-bold <?= $gradeColor ?>"><?= $gradeLabels[$tingkat] ?></h3>
              <span class="text-xs text-slate-500 tabular-nums">Top <?= count($topList) ?> Siswa</span>
            </div>
            <?php if (empty($topList)): ?>
              <p class="py-2 text-xs text-slate-400">Belum ada nilai STS terisi.</p>
            <?php else: ?>
              <div class="divide-y divide-slate-100">
                <?php foreach ($topList as $idx => $stu):
                  $rankColor = $idx === 0 ? 'text-amber-600' : ($idx === 1 ? 'text-slate-500' : 'text-orange-600');
                ?>
                  <a href="cetak_rapor.php?kelas_id=<?= $stu['kelas_id'] ?>&amp;siswa_id=<?= $stu['siswa_id'] ?>"
                     class="flex items-center justify-between gap-3 py-2 hover:bg-slate-50 -mx-2 px-2 rounded-md transition-colors">
                    <div class="flex items-baseline gap-2.5 min-w-0">
                      <span class="font-mono text-xs font-bold tabular-nums w-4 shrink-0 <?= $rankColor ?>">0<?= $idx + 1 ?></span>
                      <div class="min-w-0">
                        <p class="text-[13px] font-medium text-slate-900 truncate"><?= e($stu['nama']) ?></p>
                        <p class="text-xs text-slate-500">Kelas <?= e($stu['nama_kelas']) ?></p>
                      </div>
                    </div>
                    <span class="shrink-0 font-mono text-xs font-bold tabular-nums <?= $gradeColor ?>">
                      <?= number_format($stu['avg_sts'], 1) ?>
                    </span>
                  </a>
                <?php endforeach; ?>
              </div>
            <?php endif; ?>
          </div>
        <?php endforeach; ?>
      </div>
    </div>
  </div>

  <!-- Top 5 Subjects per Grade Level -->
  <div class="rounded-xl border border-slate-200 bg-white overflow-hidden">
    <div class="border-b border-slate-200 bg-gradient-to-r from-slate-50 to-indigo-50/40 px-5 py-4">
      <h2 class="text-base font-semibold text-slate-900">Mata Pelajaran Top 5 per Jenjang Kelas</h2>
      <p class="text-xs text-slate-500">Peringkat 5 mata pelajaran dengan rata-rata nilai STS tertinggi di setiap tingkat</p>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
      <?php foreach ([7, 8, 9] as $tingkat):
        $topSubs = $topSubjectsPerGrade[$tingkat];
        $stuCount = $gradeStudentCounts[$tingkat] ?? 0;
        $gradeAvg = count($topSubs) > 0
            ? number_format(array_sum(array_column($topSubs, 'avg_sts')) / count($topSubs), 1)
            : '0.0';
        $accentText = $tingkat === 7 ? 'text-blue-700' : ($tingkat === 8 ? 'text-emerald-700' : 'text-violet-700');
        $barGrad = $tingkat === 7
            ? 'bg-gradient-to-r from-blue-600 to-indigo-500'
            : ($tingkat === 8 ? 'bg-gradient-to-r from-emerald-500 to-teal-500' : 'bg-gradient-to-r from-violet-600 to-purple-500');
      ?>
        <div class="p-5 flex flex-col justify-between">
          <div>
            <div class="flex items-baseline justify-between mb-3">
              <h3 class="text-sm font-bold <?= $accentText ?>"><?= $gradeLabels[$tingkat] ?></h3>
              <span class="text-xs text-slate-500 font-mono tabular-nums"><?= $stuCount ?> siswa aktif</span>
            </div>

            <?php if (empty($topSubs)): ?>
              <p class="py-6 text-center text-xs text-slate-400">Belum ada data nilai terisi untuk jenjang ini.</p>
            <?php else: ?>
              <div class="divide-y divide-slate-100">
                <?php foreach ($topSubs as $idx => $sub): ?>
                  <div class="py-2.5 first:pt-1 last:pb-1">
                    <div class="flex items-center justify-between gap-2">
                      <div class="flex items-baseline gap-2.5 min-w-0">
                        <span class="font-mono text-xs font-semibold tabular-nums text-slate-400 w-4 shrink-0">0<?= $idx + 1 ?></span>
                        <div class="min-w-0">
                          <p class="text-[13px] font-medium text-slate-900 truncate"><?= e($sub['nama']) ?></p>
                          <p class="text-[11px] font-mono text-slate-500"><?= e($sub['kode']) ?></p>
                        </div>
                      </div>
                      <span class="shrink-0 font-mono text-xs font-bold tabular-nums <?= $accentText ?>">
                        <?= number_format($sub['avg_sts'], 1) ?>
                      </span>
                    </div>
                    <div class="mt-1.5 ml-6 h-1.5 w-full max-w-[calc(100%-1.5rem)] overflow-hidden rounded-full bg-slate-100">
                      <div class="h-full rounded-full <?= $barGrad ?>" style="width: <?= min(100, round($sub['avg_sts'], 1)) ?>%"></div>
                    </div>
                  </div>
                <?php endforeach; ?>
              </div>
            <?php endif; ?>
          </div>

          <div class="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
            <span class="text-slate-500">Rata-rata Top 5 Jenjang</span>
            <span class="font-mono font-bold tabular-nums <?= $accentText ?>"><?= $gradeAvg ?></span>
          </div>
        </div>
      <?php endforeach; ?>
    </div>
  </div>
</div>

<script>
  let activeGradeFilter = 'all';

  function setClassGradeFilter(grade) {
    activeGradeFilter = grade;
    document.querySelectorAll('#gradeTabs .grade-tab').forEach((btn) => {
      const isSelected = btn.getAttribute('data-grade') === grade;
      btn.className = isSelected
        ? 'grade-tab rounded-md px-3 py-1.5 text-xs font-medium bg-indigo-700 text-white shadow-sm whitespace-nowrap shrink-0'
        : 'grade-tab rounded-md px-3 py-1.5 text-xs font-medium text-indigo-900/75 hover:text-indigo-900 whitespace-nowrap shrink-0';
    });
    applyClassFilter();
  }

  function applyClassFilter() {
    const query = (document.getElementById('classSearchInput').value || '').trim().toLowerCase();
    const rows = document.querySelectorAll('#classTableBody .class-row');
    let visibleCount = 0;

    rows.forEach((row) => {
      const rowGrade = row.getAttribute('data-tingkat');
      const rowSearch = row.getAttribute('data-search') || '';
      const matchesGrade = activeGradeFilter === 'all' || rowGrade === activeGradeFilter;
      const matchesQuery = !query || rowSearch.includes(query);

      if (matchesGrade && matchesQuery) {
        row.classList.remove('hidden');
        visibleCount++;
      } else {
        row.classList.add('hidden');
      }
    });

    const emptyEl = document.getElementById('classEmptyState');
    if (visibleCount === 0) {
      emptyEl.classList.remove('hidden');
    } else {
      emptyEl.classList.add('hidden');
    }
  }

  function resetClassFilter() {
    document.getElementById('classSearchInput').value = '';
    setClassGradeFilter('all');
  }
</script>

<?php else:
    $studentId = current_student_id();
    $stmt = $pdo->prepare('
        SELECT s.*, k.nama_kelas, w.nama AS nama_wali
        FROM siswa s
        LEFT JOIN kelas k ON k.id = s.kelas_id
        LEFT JOIN wali_kelas w ON w.id = k.wali_kelas_id
        WHERE s.id = ?
    ');
    $stmt->execute([$studentId]);
    $student = $stmt->fetch() ?: [];

    $nilaiStmt = $pdo->prepare('
        SELECT m.kode, m.nama, m.kelompok, m.kktp, n.tp1, n.tp2, n.tp3, n.sts
        FROM mapel m
        LEFT JOIN nilai_sts n ON n.mapel_id = m.id AND n.siswa_id = ?
        ORDER BY m.urutan
    ');
    $nilaiStmt->execute([$studentId]);
    $nilaiList = $nilaiStmt->fetchAll();

    $absenStmt = $pdo->prepare('SELECT sakit, izin, alpha, catatan_wali_kelas FROM ketidakhadiran WHERE siswa_id = ?');
    $absenStmt->execute([$studentId]);
    $absen = $absenStmt->fetch();

    $scoredRows = array_values(array_filter($nilaiList, static fn($r) => $r['sts'] !== null));
    $scoredCount = count($scoredRows);
    $totalMapel = count($nilaiList);
    $sumSts = 0;
    $tuntasCount = 0;
    $highestScore = null;
    $highestSubject = '-';

    foreach ($scoredRows as $sr) {
        $val = (int) $sr['sts'];
        $sumSts += $val;
        if ($val >= (int) $sr['kktp']) {
            $tuntasCount++;
        }
        if ($highestScore === null || $val > $highestScore) {
            $highestScore = $val;
            $highestSubject = (string) $sr['nama'];
        }
    }

    $avgSts = $scoredCount > 0 ? number_format($sumSts / $scoredCount, 1) : '0.0';
    $sakit = (int) ($absen['sakit'] ?? 0);
    $izin = (int) ($absen['izin'] ?? 0);
    $alpha = (int) ($absen['alpha'] ?? 0);
    $hariEfektif = max(1, (int) ($schoolProfile['hari_efektif'] ?? 62));
    $hadirPct = max(0, (int) round((($hariEfektif - ($sakit + $izin + $alpha)) / $hariEfektif) * 100));
    $catatanWali = trim((string) ($absen['catatan_wali_kelas'] ?? ''));
    if ($catatanWali === '') {
        $catatanWali = 'Terus tingkatkan semangat belajar dan kedisiplinan di sekolah.';
    }
?>
<div class="space-y-6">
  <!-- Jewel-Tone Student Banner -->
  <div class="rounded-2xl bg-gradient-to-r from-blue-900 via-indigo-800 to-violet-800 p-5 sm:p-6 text-white shadow-sm">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="text-xs font-medium text-sky-200">
          Portal Siswa · TA <?= e($schoolProfile['tahun_ajaran']) ?> · Semester <?= e($schoolProfile['semester']) ?>
        </p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight"><?= e($student['nama'] ?? 'Siswa') ?></h1>
        <p class="mt-1 text-xs text-blue-100">
          <span class="font-mono tabular-nums">NIS <?= e($student['nis'] ?? '-') ?></span>
          · <span class="font-mono tabular-nums">NISN <?= e($student['nisn'] ?? '-') ?></span>
          · <span class="font-semibold text-white">Kelas <?= e($student['nama_kelas'] ?? '-') ?></span>
          · <span>Wali Kelas: <?= e(!empty($student['nama_wali']) ? $student['nama_wali'] : '-') ?></span>
        </p>
      </div>
      <a href="cetak_rapor.php"
         class="inline-flex items-center justify-center rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 shadow-xs">
        Lihat &amp; Cetak Rapor STS
      </a>
    </div>
  </div>

  <!-- 4-Column Jewel-Tone KPI Strip -->
  <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <div class="rounded-xl bg-gradient-to-br from-blue-700 to-indigo-800 p-5 text-white shadow-xs">
      <p class="text-xs font-medium text-blue-100">Rata-Rata Nilai STS</p>
      <p class="mt-2 text-3xl font-bold tracking-tight font-mono tabular-nums"><?= $avgSts ?></p>
      <p class="mt-2 text-xs text-blue-100 tabular-nums"><?= $scoredCount ?> dari <?= $totalMapel ?> mapel ternilai</p>
    </div>

    <div class="rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white shadow-xs">
      <p class="text-xs font-medium text-emerald-50">Ketuntasan KKTP</p>
      <p class="mt-2 text-3xl font-bold tracking-tight font-mono tabular-nums"><?= $tuntasCount ?>/<?= $scoredCount ?></p>
      <p class="mt-2 text-xs text-emerald-50">
        <?= ($scoredCount > 0 && $tuntasCount === $scoredCount) ? 'Semua mapel memenuhi KKTP' : (($scoredCount - $tuntasCount) . ' mapel perlu bimbingan') ?>
      </p>
    </div>

    <div class="rounded-xl bg-gradient-to-br from-amber-600 to-orange-700 p-5 text-white shadow-xs">
      <p class="text-xs font-medium text-amber-50">Persentase Kehadiran</p>
      <p class="mt-2 text-3xl font-bold tracking-tight font-mono tabular-nums"><?= $hadirPct ?>%</p>
      <p class="mt-2 text-xs text-amber-50 tabular-nums">Sakit <?= $sakit ?> · Izin <?= $izin ?> · Alpha <?= $alpha ?></p>
    </div>

    <div class="rounded-xl bg-gradient-to-br from-violet-700 to-purple-800 p-5 text-white shadow-xs">
      <p class="text-xs font-medium text-violet-100">Capaian Tertinggi</p>
      <p class="mt-2 text-3xl font-bold tracking-tight font-mono tabular-nums"><?= $highestScore !== null ? $highestScore : '-' ?></p>
      <p class="mt-2 text-xs text-violet-100 truncate" title="<?= e($highestSubject) ?>"><?= e($highestSubject) ?></p>
    </div>
  </div>

  <!-- Chart + Homeroom Note & Attendance Split -->
  <div class="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
    <div class="lg:col-span-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 bg-gradient-to-r from-slate-50 to-blue-50/40 px-5 py-4">
        <div>
          <h2 class="text-base font-semibold text-slate-900">Grafik Capaian Nilai STS vs KKTP</h2>
          <p class="text-xs text-slate-500">Garis penanda vertikal menunjukkan batas Kriteria Ketercapaian Tujuan Pembelajaran</p>
        </div>
        <div class="flex items-center gap-4 text-xs text-slate-600 shrink-0">
          <span class="inline-flex items-center gap-1.5">
            <span class="h-2.5 w-2.5 rounded-sm bg-blue-600"></span> Tuntas
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="h-2.5 w-2.5 rounded-sm bg-rose-600"></span> Perlu Bimbingan
          </span>
        </div>
      </div>

      <div class="p-5 space-y-3">
        <?php foreach ($nilaiList as $row):
          $val = $row['sts'] !== null ? (int) $row['sts'] : null;
          $kktp = (int) $row['kktp'];
          $tuntas = $val !== null && $val >= $kktp;
          $widthPct = $val !== null ? min(100, max(0, $val)) : 0;
        ?>
          <div class="grid grid-cols-12 items-center gap-3 text-xs">
            <div class="col-span-4 sm:col-span-3 truncate font-medium text-slate-700" title="<?= e($row['nama']) ?>">
              <span class="font-mono text-indigo-600 mr-1"><?= e($row['kode']) ?></span><?= e($row['nama']) ?>
            </div>
            <div class="col-span-6 sm:col-span-7 relative h-4 rounded bg-slate-100 overflow-hidden">
              <?php if ($val !== null): ?>
                <div class="h-full rounded <?= $tuntas ? 'bg-gradient-to-r from-blue-600 to-teal-500' : 'bg-gradient-to-r from-rose-500 to-red-600' ?>" style="width: <?= $widthPct ?>%"></div>
              <?php endif; ?>
              <div class="absolute top-0 bottom-0 w-0.5 bg-slate-900/70" style="left: <?= $kktp ?>%" title="KKTP: <?= $kktp ?>"></div>
            </div>
            <div class="col-span-2 text-right font-mono tabular-nums font-semibold text-slate-900">
              <?= $val !== null ? $val : '-' ?><span class="ml-1 font-normal text-slate-400">/<?= $kktp ?></span>
            </div>
          </div>
        <?php endforeach; ?>
      </div>
    </div>

    <div class="lg:col-span-4 space-y-6">
      <div class="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div class="border-b border-slate-200 bg-gradient-to-r from-indigo-50/80 to-blue-50/40 px-5 py-4">
          <h2 class="text-base font-semibold text-slate-900">Catatan Wali Kelas</h2>
          <p class="mt-0.5 text-xs text-slate-500">
            <?= e(!empty($student['nama_wali']) ? $student['nama_wali'] : 'Wali Kelas') ?> · Kelas <?= e($student['nama_kelas'] ?? '-') ?>
          </p>
        </div>
        <div class="p-5">
          <p class="text-sm leading-relaxed text-slate-700">“<?= e($catatanWali) ?>”</p>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div class="p-5 pb-4 border-b border-slate-200 bg-gradient-to-r from-emerald-50/60 to-teal-50/40">
          <h2 class="text-base font-semibold text-slate-900">Rekap Ketidakhadiran</h2>
          <p class="mt-0.5 text-xs text-slate-500">Dari <?= $hariEfektif ?> hari efektif semester berjalan</p>
        </div>
        <div class="grid grid-cols-3 divide-x divide-slate-200 text-center">
          <div class="p-4">
            <p class="text-xs font-medium text-blue-700">Sakit</p>
            <p class="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900"><?= $sakit ?></p>
          </div>
          <div class="p-4">
            <p class="text-xs font-medium text-amber-700">Izin</p>
            <p class="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900"><?= $izin ?></p>
          </div>
          <div class="p-4">
            <p class="text-xs font-medium text-rose-700">Alpha</p>
            <p class="mt-1 text-2xl font-bold font-mono tabular-nums <?= $alpha > 0 ? 'text-rose-700' : 'text-slate-900' ?>"><?= $alpha ?></p>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Detailed Table -->
  <div class="rounded-xl border border-slate-200 bg-white overflow-hidden">
    <div class="border-b border-slate-200 bg-gradient-to-r from-slate-50 to-indigo-50/40 px-5 py-4">
      <h2 class="text-base font-semibold text-slate-900">Rincian Nilai TP &amp; STS per Mata Pelajaran</h2>
      <p class="text-xs text-slate-500">Susunan nilai TP 1, TP 2, TP 3, Sumatif Tengah Semester (STS), dan status ketuntasan KKTP</p>
    </div>
    <div class="overflow-x-auto">
      <table class="w-full text-[13px] text-left">
        <thead>
          <tr class="bg-gradient-to-r from-indigo-900 to-blue-900 text-xs font-semibold text-white">
            <th class="px-5 py-3 w-12">No</th>
            <th class="px-4 py-3">Mata Pelajaran</th>
            <th class="px-3 py-3 text-right">KKTP</th>
            <th class="px-3 py-3 text-right">TP 1</th>
            <th class="px-3 py-3 text-right">TP 2</th>
            <th class="px-3 py-3 text-right">TP 3</th>
            <th class="px-4 py-3 text-right">STS</th>
            <th class="px-5 py-3">Status</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <?php foreach ($nilaiList as $idx => $row):
            $val = $row['sts'] !== null ? (int) $row['sts'] : null;
            $kktp = (int) $row['kktp'];
            $isTuntas = $val !== null && $val >= $kktp;
          ?>
            <tr class="even:bg-slate-50/60 hover:bg-blue-50/50 transition-colors">
              <td class="px-5 py-3 font-mono text-xs tabular-nums text-slate-500"><?= $idx + 1 ?></td>
              <td class="px-4 py-3">
                <p class="font-medium text-slate-900"><?= e($row['nama']) ?></p>
                <p class="text-xs text-slate-500"><?= e($row['kelompok']) ?></p>
              </td>
              <td class="px-3 py-3 text-right font-mono tabular-nums text-slate-500"><?= $kktp ?></td>
              <td class="px-3 py-3 text-right font-mono tabular-nums text-slate-700"><?= $row['tp1'] !== null ? (int) $row['tp1'] : '-' ?></td>
              <td class="px-3 py-3 text-right font-mono tabular-nums text-slate-700"><?= $row['tp2'] !== null ? (int) $row['tp2'] : '-' ?></td>
              <td class="px-3 py-3 text-right font-mono tabular-nums text-slate-700"><?= $row['tp3'] !== null ? (int) $row['tp3'] : '-' ?></td>
              <td class="px-4 py-3 text-right font-mono tabular-nums font-bold <?= ($val !== null && !$isTuntas) ? 'text-rose-700' : 'text-indigo-700' ?>">
                <?= $val !== null ? $val : '-' ?>
              </td>
              <td class="px-5 py-3 whitespace-nowrap">
                <?php if ($val === null): ?>
                  <span class="text-xs text-slate-400">Belum dinilai</span>
                <?php elseif ($isTuntas): ?>
                  <span class="text-xs font-semibold text-emerald-700">Tuntas</span>
                <?php else: ?>
                  <span class="text-xs font-semibold text-rose-700">Perlu Bimbingan</span>
                <?php endif; ?>
              </td>
            </tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  </div>
</div>
<?php
endif;
require __DIR__ . '/includes/layout_bottom.php';
