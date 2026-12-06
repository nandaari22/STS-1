<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';
require_teacher();

$pdo = get_pdo();
$schoolProfile = get_school_profile($pdo);
$activeMenu = 'input-nilai';
$pageTitle = 'Input Data Nilai STS';

$classes = $pdo->query('SELECT id, nama_kelas FROM kelas ORDER BY tingkat, nama_kelas')->fetchAll();
$subjects = $pdo->query('SELECT * FROM mapel ORDER BY urutan, id')->fetchAll();

$selectedKelasId = isset($_REQUEST['kelas_id']) ? (int) $_REQUEST['kelas_id'] : (int) ($classes[0]['id'] ?? 0);
$selectedMapelId = isset($_REQUEST['mapel_id']) ? (int) $_REQUEST['mapel_id'] : (int) ($subjects[0]['id'] ?? 0);

$selectedSubject = null;
foreach ($subjects as $m) {
    if ((int) $m['id'] === $selectedMapelId) {
        $selectedSubject = $m;
        break;
    }
}

$parseScore = static function ($val): ?int {
    if ($val === '' || $val === null) return null;
    $num = (int) $val;
    return max(0, min(100, $num));
};

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';

    if ($action === 'save_grades' && $selectedSubject) {
        $tp1Arr = $_POST['tp1'] ?? [];
        $tp2Arr = $_POST['tp2'] ?? [];
        $tp3Arr = $_POST['tp3'] ?? [];
        $stsArr = $_POST['sts'] ?? [];
        $studentIds = $_POST['student_ids'] ?? [];

        $upsertStmt = $pdo->prepare("
            INSERT INTO nilai_sts (siswa_id, mapel_id, tp1, tp2, tp3, sts)
            VALUES (?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
              tp1 = VALUES(tp1),
              tp2 = VALUES(tp2),
              tp3 = VALUES(tp3),
              sts = VALUES(sts)
        ");

        $savedCount = 0;
        if (is_array($studentIds)) {
            foreach ($studentIds as $sidRaw) {
                $sid = (int) $sidRaw;
                $tp1 = $parseScore(is_array($tp1Arr) ? ($tp1Arr[$sid] ?? '') : '');
                $tp2 = $parseScore(is_array($tp2Arr) ? ($tp2Arr[$sid] ?? '') : '');
                $tp3 = $parseScore(is_array($tp3Arr) ? ($tp3Arr[$sid] ?? '') : '');
                $sts = $parseScore(is_array($stsArr) ? ($stsArr[$sid] ?? '') : '');
                $upsertStmt->execute([$sid, $selectedMapelId, $tp1, $tp2, $tp3, $sts]);
                $savedCount++;
            }
        }

        set_flash('success', "Berhasil menyimpan {$savedCount} nilai siswa untuk mata pelajaran {$selectedSubject['nama']}.");
        redirect_to("input_nilai.php?kelas_id={$selectedKelasId}&mapel_id={$selectedMapelId}");
    }

    if ($action === 'import_excel' && $selectedSubject) {
        $rows = json_decode((string) ($_POST['import_json'] ?? '[]'), true);
        if (!is_array($rows) || count($rows) === 0) {
            set_flash('error', 'File Excel tidak berisi baris nilai yang valid.');
            redirect_to("input_nilai.php?kelas_id={$selectedKelasId}&mapel_id={$selectedMapelId}");
        }

        // Validasi ulang mata pelajaran di server
        $expectedCode = to_lower(trim((string) $selectedSubject['kode']));
        $expectedName = to_lower(trim((string) $selectedSubject['nama']));
        foreach ($rows as $idx => $r) {
            $rowMapel = to_lower(trim((string) ($r['mapel'] ?? '')));
            if ($rowMapel !== '' && $rowMapel !== $expectedCode && $rowMapel !== $expectedName) {
                $baris = $idx + 2;
                set_flash('error', "Impor ditolak! Baris {$baris} berisi mata pelajaran '{$r['mapel']}', tidak sesuai dengan mapel aktif '{$selectedSubject['nama']} ({$selectedSubject['kode']})'.");
                redirect_to("input_nilai.php?kelas_id={$selectedKelasId}&mapel_id={$selectedMapelId}");
            }
        }

        $nisMap = [];
        $stStmt = $pdo->prepare("SELECT id, nis FROM siswa WHERE kelas_id = ? AND status = 'Aktif'");
        $stStmt->execute([$selectedKelasId]);
        foreach ($stStmt->fetchAll() as $st) {
            $nisMap[$st['nis']] = (int) $st['id'];
        }

        $upsertStmt = $pdo->prepare("
            INSERT INTO nilai_sts (siswa_id, mapel_id, tp1, tp2, tp3, sts)
            VALUES (?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
              tp1 = VALUES(tp1),
              tp2 = VALUES(tp2),
              tp3 = VALUES(tp3),
              sts = VALUES(sts)
        ");

        $imported = 0;
        foreach ($rows as $r) {
            $nis = trim((string) ($r['nis'] ?? ''));
            if (!isset($nisMap[$nis])) continue;
            $sid = $nisMap[$nis];
            $tp1 = $parseScore($r['tp1'] ?? null);
            $tp2 = $parseScore($r['tp2'] ?? null);
            $tp3 = $parseScore($r['tp3'] ?? null);
            $sts = $parseScore($r['sts'] ?? null);
            $upsertStmt->execute([$sid, $selectedMapelId, $tp1, $tp2, $tp3, $sts]);
            $imported++;
        }

        set_flash('success', "Berhasil mengimpor {$imported} nilai Excel untuk mata pelajaran {$selectedSubject['nama']}.");
        redirect_to("input_nilai.php?kelas_id={$selectedKelasId}&mapel_id={$selectedMapelId}");
    }
}

$studentStmt = $pdo->prepare("
    SELECT s.id, s.nis, s.nama, n.tp1, n.tp2, n.tp3, n.sts
    FROM siswa s
    LEFT JOIN nilai_sts n ON n.siswa_id = s.id AND n.mapel_id = ?
    WHERE s.kelas_id = ? AND s.status = 'Aktif'
    ORDER BY s.nama
");
$studentStmt->execute([$selectedMapelId, $selectedKelasId]);
$rows = $studentStmt->fetchAll();

require __DIR__ . '/includes/layout_top.php';
?>
<div class="space-y-6">
  <div class="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
    <div class="h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500"></div>
    <div class="flex flex-col gap-4 px-5 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
      <div class="flex items-start gap-3.5 min-w-0">
        <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/80">
          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2m-6 0a2 2 0 012-2h2a2 2 0 012 2m-6 0h6m-6 9l2 2 4-4"/></svg>
        </div>
        <div class="min-w-0">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-amber-700">Penilaian Akademik</p>
          <h1 class="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Input Data Nilai STS</h1>
          <p class="mt-1 text-xs sm:text-sm text-slate-600">
            Jumlah Siswa Aktif di Kelas Terpilih:
            <span class="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 font-mono text-xs font-semibold text-amber-800 ring-1 ring-amber-200/70">
              <?= count($rows) ?> siswa
            </span>
          </p>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <button type="button" onclick="downloadScoreTemplate()" class="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap">
          Unduh Template Mapel Ini
        </button>
        <label class="cursor-pointer rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap">
          Impor Nilai Excel
          <input type="file" accept=".xlsx,.xls,.csv" class="hidden" onchange="handleScoreExcel(this)">
        </label>
      </div>
    </div>
  </div>

  <!-- Filter Kelas & Mata Pelajaran -->
  <form method="get" class="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-end gap-4">
    <div>
      <label class="block text-xs font-medium text-slate-600 mb-1">Pilih Kelas</label>
      <select name="kelas_id" onchange="this.form.submit()" class="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium">
        <?php foreach ($classes as $k): ?>
          <option value="<?= (int) $k['id'] ?>" <?= ($selectedKelasId === (int) $k['id']) ? 'selected' : '' ?>>Kelas <?= e($k['nama_kelas']) ?></option>
        <?php endforeach; ?>
      </select>
    </div>
    <div>
      <label class="block text-xs font-medium text-slate-600 mb-1">Pilih Mata Pelajaran</label>
      <select name="mapel_id" onchange="this.form.submit()" class="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium min-w-[260px]">
        <?php foreach ($subjects as $m): ?>
          <option value="<?= (int) $m['id'] ?>" <?= ($selectedMapelId === (int) $m['id']) ? 'selected' : '' ?>>
            [<?= e($m['kode']) ?>] <?= e($m['nama']) ?>
          </option>
        <?php endforeach; ?>
      </select>
    </div>
  </form>

  <!-- Alert Error Impor Client-Side -->
  <div id="excelSubjectError" class="hidden rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"></div>

  <!-- Form Tabel Input Nilai -->
  <form method="post" class="space-y-4">
    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
    <input type="hidden" name="action" value="save_grades">
    <input type="hidden" name="kelas_id" value="<?= $selectedKelasId ?>">
    <input type="hidden" name="mapel_id" value="<?= $selectedMapelId ?>">

    <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
      <div class="text-sm font-semibold text-slate-800">
        Mapel Aktif: <span class="text-blue-700"><?= e($selectedSubject['nama'] ?? '-') ?> (<?= e($selectedSubject['kode'] ?? '-') ?>)</span>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <span id="saveStatusBadge" class="inline-flex items-center rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
          Data tersimpan
        </span>
        <button type="submit" class="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">
          Simpan Semua Nilai
        </button>
      </div>
    </div>

    <div class="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th class="px-4 py-3 w-12 text-center">No</th>
              <th class="px-4 py-3 w-28">NIS</th>
              <th class="px-4 py-3">Nama Peserta Didik</th>
              <th class="px-3 py-3 w-24 text-center">TP 1</th>
              <th class="px-3 py-3 w-24 text-center">TP 2</th>
              <th class="px-3 py-3 w-24 text-center">TP 3</th>
              <th class="px-3 py-3 w-24 text-center">STS</th>
              <th class="px-3 py-3 w-24 text-center">Rata-rata</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200">
            <?php if (count($rows) === 0): ?>
              <tr><td colspan="8" class="px-4 py-8 text-center text-slate-500">Belum ada siswa aktif di kelas ini.</td></tr>
            <?php else: foreach ($rows as $idx => $r):
              $sid = (int) $r['id'];
            ?>
              <tr class="score-row hover:bg-slate-50">
                <td class="px-4 py-2.5 text-center font-mono text-xs text-slate-500"><?= $idx + 1 ?></td>
                <td class="px-4 py-2.5 font-mono text-xs text-slate-600"><?= e($r['nis']) ?></td>
                <td class="px-4 py-2.5 font-medium text-slate-900">
                  <?= e($r['nama']) ?>
                  <input type="hidden" name="student_ids[]" value="<?= $sid ?>">
                </td>
                <?php foreach (['tp1', 'tp2', 'tp3', 'sts'] as $col):
                  $val = $r[$col];
                  $isLow = $val !== null && (int) $val < 70;
                ?>
                  <td class="px-2 py-2 text-center">
                    <input type="number" min="0" max="100"
                           name="<?= $col ?>[<?= $sid ?>]"
                           value="<?= $val !== null ? (int) $val : '' ?>"
                           data-initial="<?= $val !== null ? (int) $val : '' ?>"
                           oninput="onScoreInput(this)"
                           class="score-input w-20 rounded-lg border px-2 py-1.5 text-center font-mono text-sm focus:outline-none <?= $isLow ? 'border-red-500 bg-red-50 text-red-700 font-bold' : 'border-slate-300 bg-white text-slate-900' ?>">
                  </td>
                <?php endforeach; ?>
                <td class="px-3 py-2 text-center font-mono text-sm font-semibold avg-cell text-slate-700">-</td>
              </tr>
            <?php endforeach; endif; ?>
          </tbody>
        </table>
      </div>
    </div>
  </form>
</div>

<form id="importScoreForm" method="post" class="hidden">
  <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
  <input type="hidden" name="action" value="import_excel">
  <input type="hidden" name="kelas_id" value="<?= $selectedKelasId ?>">
  <input type="hidden" name="mapel_id" value="<?= $selectedMapelId ?>">
  <input type="hidden" name="import_json" id="importScoreJson">
</form>

<script>
const EXPECTED_CODE = <?= json_safe($selectedSubject['kode'] ?? '') ?>;
const EXPECTED_NAME = <?= json_safe($selectedSubject['nama'] ?? '') ?>;

function applyInputStyle(input) {
  const raw = input.value.trim();
  const isLow = raw !== '' && Number(raw) < 70;
  input.classList.toggle('border-red-500', isLow);
  input.classList.toggle('bg-red-50', isLow);
  input.classList.toggle('text-red-700', isLow);
  input.classList.toggle('font-bold', isLow);
  input.classList.toggle('border-slate-300', !isLow);
  input.classList.toggle('bg-white', !isLow);
  input.classList.toggle('text-slate-900', !isLow);
}

function updateRowAverage(row) {
  const inputs = row.querySelectorAll('.score-input');
  let sum = 0;
  let count = 0;
  inputs.forEach(inp => {
    if (inp.value.trim() !== '') {
      sum += Number(inp.value);
      count++;
    }
  });
  const avgCell = row.querySelector('.avg-cell');
  if (count > 0) {
    const avg = sum / count;
    avgCell.textContent = avg.toFixed(1);
    avgCell.classList.toggle('text-red-700', avg < 70);
    avgCell.classList.toggle('text-slate-700', avg >= 70);
  } else {
    avgCell.textContent = '-';
    avgCell.classList.remove('text-red-700');
    avgCell.classList.add('text-slate-700');
  }
}

function refreshDirtyBadge() {
  const inputs = document.querySelectorAll('.score-input');
  let dirty = false;
  inputs.forEach(inp => {
    if (inp.value.trim() !== (inp.dataset.initial || '')) dirty = true;
  });
  const badge = document.getElementById('saveStatusBadge');
  if (dirty) {
    badge.textContent = 'Data belum tersimpan';
    badge.className = 'inline-flex items-center rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800';
  } else {
    badge.textContent = 'Data tersimpan';
    badge.className = 'inline-flex items-center rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700';
  }
}

function onScoreInput(input) {
  applyInputStyle(input);
  updateRowAverage(input.closest('.score-row'));
  refreshDirtyBadge();
}

document.querySelectorAll('.score-row').forEach(updateRowAverage);

function downloadScoreTemplate() {
  const sampleRows = [
    <?php foreach ($rows as $r): ?>
      { 'Kode Mapel': EXPECTED_CODE, 'Mata Pelajaran': EXPECTED_NAME, 'NIS': <?= json_safe($r['nis']) ?>, 'Nama Siswa': <?= json_safe($r['nama']) ?>, 'TP1': <?= $r['tp1'] !== null ? (int) $r['tp1'] : 80 ?>, 'TP2': <?= $r['tp2'] !== null ? (int) $r['tp2'] : 82 ?>, 'TP3': <?= $r['tp3'] !== null ? (int) $r['tp3'] : 84 ?>, 'STS': <?= $r['sts'] !== null ? (int) $r['sts'] : 83 ?> },
    <?php endforeach; ?>
  ];
  const ws = XLSX.utils.json_to_sheet(sampleRows.length ? sampleRows : [
    { 'Kode Mapel': EXPECTED_CODE, 'Mata Pelajaran': EXPECTED_NAME, 'NIS': '262707001', 'Nama Siswa': 'Contoh Siswa', 'TP1': 80, 'TP2': 82, 'TP3': 84, 'STS': 83 }
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, EXPECTED_CODE || 'Nilai_STS');
  XLSX.writeFile(wb, `Template_Nilai_${EXPECTED_CODE || 'STS'}.xlsx`);
}

function handleScoreExcel(input) {
  const file = input.files[0];
  if (!file) return;
  const errBox = document.getElementById('excelSubjectError');
  errBox.classList.add('hidden');
  errBox.textContent = '';

  const reader = new FileReader();
  reader.onload = function(e) {
    const wb = XLSX.read(e.target.result, { type: 'array' });
    const sheetName = wb.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });
    if (!rows.length) {
      errBox.textContent = 'File Excel kosong.';
      errBox.classList.remove('hidden');
      return;
    }

    const expCode = EXPECTED_CODE.toLowerCase();
    const expName = EXPECTED_NAME.toLowerCase();

    // Validasi ketat mata pelajaran
    const hasSubjectCols = rows.some(r => String(r['Kode Mapel'] || r['Mata Pelajaran'] || r['Mapel'] || '').trim() !== '');
    if (!hasSubjectCols && sheetName.toLowerCase() !== expCode && sheetName.toLowerCase() !== expName) {
      errBox.textContent = `Impor ditolak: file harus memiliki kolom "Kode Mapel" atau "Mata Pelajaran" sesuai mapel aktif (${EXPECTED_NAME}).`;
      errBox.classList.remove('hidden');
      input.value = '';
      return;
    }

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const kode = String(r['Kode Mapel'] || r['kode_mapel'] || '').trim().toLowerCase();
      const mapel = String(r['Mata Pelajaran'] || r['Mapel'] || r['mata_pelajaran'] || '').trim().toLowerCase();
      if ((kode && kode !== expCode) || (mapel && mapel !== expName && mapel !== expCode)) {
        errBox.textContent = `Impor ditolak! Baris ${i + 2} berisi mata pelajaran yang tidak sesuai dengan "${EXPECTED_NAME} (${EXPECTED_CODE})".`;
        errBox.classList.remove('hidden');
        input.value = '';
        return;
      }
    }

    const mapped = rows.map(r => ({
      mapel: String(r['Kode Mapel'] || r['Mata Pelajaran'] || r['Mapel'] || '').trim(),
      nis: String(r['NIS'] || r['nis'] || '').trim(),
      tp1: r['TP1'] !== '' ? r['TP1'] : r['TP 1'],
      tp2: r['TP2'] !== '' ? r['TP2'] : r['TP 2'],
      tp3: r['TP3'] !== '' ? r['TP3'] : r['TP 3'],
      sts: r['STS'] !== '' ? r['STS'] : r['Nilai STS']
    })).filter(r => r.nis);

    document.getElementById('importScoreJson').value = JSON.stringify(mapped);
    document.getElementById('importScoreForm').submit();
  };
  reader.readAsArrayBuffer(file);
}
</script>
<?php require __DIR__ . '/includes/layout_bottom.php'; ?>
