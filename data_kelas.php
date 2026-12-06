<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';
require_teacher();

$pdo = get_pdo();
$schoolProfile = get_school_profile($pdo);
$activeMenu = 'data-kelas';
$pageTitle = 'Data Kelas';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';

    if ($action === 'save') {
        $id = (int) ($_POST['id'] ?? 0);
        $namaKelas = trim((string) ($_POST['nama_kelas'] ?? ''));
        $tingkat = (int) ($_POST['tingkat'] ?? 7);
        $waliRaw = trim((string) ($_POST['wali_kelas_id'] ?? ''));
        $waliKelasId = ($waliRaw !== '' && (int) $waliRaw > 0) ? (int) $waliRaw : null;
        $ruang = trim((string) ($_POST['ruang'] ?? ''));
        $kapasitas = max(1, (int) ($_POST['kapasitas'] ?? 32));
        $tahunAjaran = trim((string) ($_POST['tahun_ajaran'] ?? $schoolProfile['tahun_ajaran']));

        if ($namaKelas === '') {
            set_flash('error', 'Nama kelas wajib diisi.');
        } elseif ($id > 0) {
            $stmt = $pdo->prepare('UPDATE kelas SET nama_kelas = ?, tingkat = ?, wali_kelas_id = ?, ruang = ?, kapasitas = ?, tahun_ajaran = ? WHERE id = ?');
            $stmt->execute([$namaKelas, $tingkat, $waliKelasId, $ruang, $kapasitas, $tahunAjaran, $id]);
            set_flash('success', "Data kelas {$namaKelas} berhasil diperbarui.");
        } else {
            $stmt = $pdo->prepare('INSERT INTO kelas (nama_kelas, tingkat, wali_kelas_id, ruang, kapasitas, tahun_ajaran) VALUES (?, ?, ?, ?, ?, ?)');
            $stmt->execute([$namaKelas, $tingkat, $waliKelasId, $ruang, $kapasitas, $tahunAjaran]);
            set_flash('success', "Kelas baru {$namaKelas} berhasil ditambahkan.");
        }
        redirect_to('data_kelas.php');
    }

    if ($action === 'delete') {
        require_admin();
        $id = (int) ($_POST['id'] ?? 0);
        $pdo->prepare('DELETE FROM kelas WHERE id = ?')->execute([$id]);
        set_flash('success', 'Data kelas berhasil dihapus.');
        redirect_to('data_kelas.php');
    }

    if ($action === 'delete_all') {
        require_admin();
        $pdo->exec('DELETE FROM kelas');
        set_flash('success', 'Seluruh data kelas berhasil dihapus.');
        redirect_to('data_kelas.php');
    }

    if ($action === 'import_excel') {
        $rows = json_decode((string) ($_POST['import_json'] ?? '[]'), true);
        if (!is_array($rows) || count($rows) === 0) {
            set_flash('error', 'Tidak ada baris valid untuk diimpor.');
            redirect_to('data_kelas.php');
        }
        $added = 0;
        $updated = 0;
        $waliMap = [];
        foreach ($pdo->query('SELECT id, LOWER(nama) AS nama_lower FROM wali_kelas')->fetchAll() as $w) {
            $waliMap[$w['nama_lower']] = (int) $w['id'];
        }
        $checkStmt = $pdo->prepare('SELECT id FROM kelas WHERE LOWER(nama_kelas) = LOWER(?)');
        $insertStmt = $pdo->prepare('INSERT INTO kelas (nama_kelas, tingkat, wali_kelas_id, ruang, kapasitas, tahun_ajaran) VALUES (?, ?, ?, ?, ?, ?)');
        $updateStmt = $pdo->prepare('UPDATE kelas SET tingkat = ?, wali_kelas_id = ?, ruang = ?, kapasitas = ?, tahun_ajaran = ? WHERE id = ?');

        foreach ($rows as $r) {
            $nama = trim((string) ($r['nama_kelas'] ?? ''));
            if ($nama === '') continue;
            $tingkat = in_array((int) ($r['tingkat'] ?? 7), [7, 8, 9], true) ? (int) $r['tingkat'] : 7;
            $waliName = to_lower(trim((string) ($r['wali_kelas'] ?? '')));
            $waliId = $waliMap[$waliName] ?? null;
            $ruang = trim((string) ($r['ruang'] ?? ''));
            $kapasitas = max(1, (int) ($r['kapasitas'] ?? 32));
            $ta = trim((string) ($r['tahun_ajaran'] ?? $schoolProfile['tahun_ajaran']));

            $checkStmt->execute([$nama]);
            $existing = $checkStmt->fetch();
            if ($existing) {
                $updateStmt->execute([$tingkat, $waliId, $ruang, $kapasitas, $ta, $existing['id']]);
                $updated++;
            } else {
                $insertStmt->execute([$nama, $tingkat, $waliId, $ruang, $kapasitas, $ta]);
                $added++;
            }
        }
        set_flash('success', "Impor Data Kelas selesai: {$added} ditambahkan, {$updated} diperbarui.");
        redirect_to('data_kelas.php');
    }
}

$classes = $pdo->query("
    SELECT k.*, w.nama AS nama_wali,
           (SELECT COUNT(*) FROM siswa s WHERE s.kelas_id = k.id AND s.status = 'Aktif') AS jml_siswa
    FROM kelas k
    LEFT JOIN wali_kelas w ON w.id = k.wali_kelas_id
    ORDER BY k.tingkat, k.nama_kelas
")->fetchAll();
$teachers = $pdo->query('SELECT id, nama FROM wali_kelas ORDER BY nama')->fetchAll();

$editRow = null;
if (isset($_GET['edit'])) {
    $stmt = $pdo->prepare('SELECT * FROM kelas WHERE id = ?');
    $stmt->execute([(int) $_GET['edit']]);
    $editRow = $stmt->fetch() ?: null;
}

require __DIR__ . '/includes/layout_top.php';
?>
<div class="space-y-6">
  <div class="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
    <div class="h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500"></div>
    <div class="flex flex-col gap-4 px-5 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
      <div class="flex items-start gap-3.5 min-w-0">
        <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80">
          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3L2 9l10 6 10-6-10-6zm-8 9v6a2 2 0 001 1.73l7 4.04a2 2 0 002 0l7-4.04A2 2 0 0020 18v-6"/></svg>
        </div>
        <div class="min-w-0">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Master Akademik</p>
          <h1 class="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Data Kelas SMP</h1>
          <p class="mt-1 max-w-2xl text-xs sm:text-sm text-slate-600 leading-relaxed">
            Kelola rombongan belajar tingkat VII, VIII, dan IX beserta ruang kelas dan wali kelas penanggung jawab.
          </p>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <?php if (current_role() === 'admin' && count($classes) > 0): ?>
          <button type="button" onclick="document.getElementById('modalDeleteAllKelas').classList.remove('hidden')" class="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 whitespace-nowrap">
            Hapus Semua Data
          </button>
        <?php endif; ?>
        <button type="button" onclick="downloadClassTemplate()" class="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap">
          Unduh Template Excel
        </button>
        <label class="cursor-pointer rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap">
          Impor Excel (.xlsx/.csv)
          <input type="file" accept=".xlsx,.xls,.csv" class="hidden" onchange="handleClassExcel(this)">
        </label>
      </div>
    </div>
  </div>

  <!-- Form Tambah / Edit Kelas -->
  <form method="post" class="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
    <input type="hidden" name="action" value="save">
    <input type="hidden" name="id" value="<?= (int) ($editRow['id'] ?? 0) ?>">
    <h2 class="text-sm font-bold text-slate-900"><?= $editRow ? 'Edit Kelas' : 'Tambah Kelas Baru' ?></h2>
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">Nama Kelas</label>
        <input type="text" name="nama_kelas" required value="<?= e($editRow['nama_kelas'] ?? '') ?>" placeholder="VII-A"
               class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">Tingkat</label>
        <select name="tingkat" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <?php foreach ([7, 8, 9] as $t): ?>
            <option value="<?= $t ?>" <?= ((int) ($editRow['tingkat'] ?? 7) === $t) ? 'selected' : '' ?>>Kelas <?= $t ?></option>
          <?php endforeach; ?>
        </select>
      </div>
      <div class="lg:col-span-2">
        <label class="block text-xs font-medium text-slate-600 mb-1">Wali Kelas</label>
        <select name="wali_kelas_id" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="">-- Pilih Wali Kelas --</option>
          <?php foreach ($teachers as $t): ?>
            <option value="<?= (int) $t['id'] ?>" <?= ((int) ($editRow['wali_kelas_id'] ?? 0) === (int) $t['id']) ? 'selected' : '' ?>><?= e($t['nama']) ?></option>
          <?php endforeach; ?>
        </select>
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">Ruang</label>
        <input type="text" name="ruang" value="<?= e($editRow['ruang'] ?? '') ?>" placeholder="R.101"
               class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">Kapasitas</label>
        <input type="number" name="kapasitas" min="1" value="<?= (int) ($editRow['kapasitas'] ?? 32) ?>"
               class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
      </div>
    </div>
    <div class="flex items-center gap-2">
      <button type="submit" class="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">
        <?= $editRow ? 'Simpan Perubahan' : 'Tambah Kelas' ?>
      </button>
      <?php if ($editRow): ?>
        <a href="data_kelas.php" class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">Batal</a>
      <?php endif; ?>
    </div>
  </form>

  <!-- Tabel Data Kelas -->
  <div class="rounded-xl border border-slate-200 bg-white overflow-hidden">
    <div class="overflow-x-auto">
      <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
          <tr>
            <th class="px-4 py-3">Nama Kelas</th>
            <th class="px-4 py-3 text-center">Tingkat</th>
            <th class="px-4 py-3">Wali Kelas</th>
            <th class="px-4 py-3">Ruang</th>
            <th class="px-4 py-3 text-center">Siswa / Kapasitas</th>
            <th class="px-4 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200">
          <?php foreach ($classes as $c): ?>
            <tr class="hover:bg-slate-50">
              <td class="px-4 py-3 font-semibold text-slate-900"><?= e($c['nama_kelas']) ?></td>
              <td class="px-4 py-3 text-center"><?= (int) $c['tingkat'] ?></td>
              <td class="px-4 py-3 text-slate-700"><?= e($c['nama_wali'] ?: '-') ?></td>
              <td class="px-4 py-3 text-slate-600"><?= e($c['ruang'] ?: '-') ?></td>
              <td class="px-4 py-3 text-center font-mono"><?= (int) $c['jml_siswa'] ?> / <?= (int) $c['kapasitas'] ?></td>
              <td class="px-4 py-3 text-right space-x-2">
                <a href="data_kelas.php?edit=<?= (int) $c['id'] ?>" class="text-xs font-semibold text-blue-700 hover:underline">Edit</a>
                <?php if (current_role() === 'admin'): ?>
                  <form method="post" class="inline">
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                    <input type="hidden" name="action" value="delete">
                    <input type="hidden" name="id" value="<?= (int) $c['id'] ?>">
                    <button type="submit" class="text-xs font-semibold text-red-700 hover:underline">Hapus</button>
                  </form>
                <?php endif; ?>
              </td>
            </tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  </div>
</div>

<?php if (current_role() === 'admin' && count($classes) > 0): ?>
<div id="modalDeleteAllKelas" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
  <div class="w-full max-w-md rounded-xl border border-rose-200 bg-white p-6 shadow-xl">
    <h3 class="text-base font-semibold text-rose-700">Hapus Semua Data Kelas?</h3>
    <p class="mt-2 text-sm text-slate-600">
      Seluruh <span class="font-semibold text-slate-900"><?= count($classes) ?> data kelas</span> akan dihapus permanen. Data siswa tetap tersimpan dengan penempatan kelas dikosongkan.
    </p>
    <div class="mt-5 flex justify-end gap-3">
      <button type="button" onclick="document.getElementById('modalDeleteAllKelas').classList.add('hidden')" class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
        Batal
      </button>
      <form method="post" class="inline">
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
        <input type="hidden" name="action" value="delete_all">
        <button type="submit" class="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700">
          Ya, Hapus Semua
        </button>
      </form>
    </div>
  </div>
</div>
<?php endif; ?>

<form id="importClassForm" method="post" class="hidden">
  <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
  <input type="hidden" name="action" value="import_excel">
  <input type="hidden" name="import_json" id="importClassJson">
</form>

<script>
function downloadClassTemplate() {
  const ws = XLSX.utils.json_to_sheet([
    { 'Nama Kelas': 'VII-C', 'Tingkat': 7, 'Wali Kelas': 'Dra. Sri Wahyuni, M.Pd.', 'Ruang': 'R.103', 'Kapasitas': 32, 'Tahun Ajaran': '<?= e($schoolProfile['tahun_ajaran']) ?>' }
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data Kelas');
  XLSX.writeFile(wb, 'Template_Data_Kelas.xlsx');
}

function handleClassExcel(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    const wb = XLSX.read(e.target.result, { type: 'array' });
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
    const mapped = rows.map(r => ({
      nama_kelas: String(r['Nama Kelas'] || r['nama_kelas'] || r['Kelas'] || '').trim(),
      tingkat: Number(r['Tingkat'] || r['tingkat'] || 7),
      wali_kelas: String(r['Wali Kelas'] || r['wali_kelas'] || '').trim(),
      ruang: String(r['Ruang'] || r['ruang'] || '').trim(),
      kapasitas: Number(r['Kapasitas'] || r['kapasitas'] || 32),
      tahun_ajaran: String(r['Tahun Ajaran'] || r['tahun_ajaran'] || '<?= e($schoolProfile['tahun_ajaran']) ?>').trim()
    })).filter(r => r.nama_kelas);
    document.getElementById('importClassJson').value = JSON.stringify(mapped);
    document.getElementById('importClassForm').submit();
  };
  reader.readAsArrayBuffer(file);
}
</script>
<?php require __DIR__ . '/includes/layout_bottom.php'; ?>
