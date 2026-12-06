<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';
require_teacher();

$pdo = get_pdo();
$schoolProfile = get_school_profile($pdo);
$activeMenu = 'data-wali-kelas';
$pageTitle = 'Data Wali Kelas';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';

    if ($action === 'save') {
        $id = (int) ($_POST['id'] ?? 0);
        $nip = trim((string) ($_POST['nip'] ?? ''));
        $nama = trim((string) ($_POST['nama'] ?? ''));
        $jk = ($_POST['jenis_kelamin'] ?? 'P') === 'L' ? 'L' : 'P';
        $mapel = trim((string) ($_POST['mata_pelajaran_ampuan'] ?? ''));
        $telepon = trim((string) ($_POST['telepon'] ?? ''));
        $email = trim((string) ($_POST['email'] ?? ''));
        $statusRaw = (string) ($_POST['status_kepegawaian'] ?? 'PNS');
        $status = in_array($statusRaw, ['PNS', 'PPPK', 'GTY'], true) ? $statusRaw : 'PNS';

        if ($nama === '') {
            set_flash('error', 'Nama wali kelas wajib diisi.');
        } elseif ($id > 0) {
            $stmt = $pdo->prepare('UPDATE wali_kelas SET nip = ?, nama = ?, jenis_kelamin = ?, mata_pelajaran_ampuan = ?, telepon = ?, email = ?, status_kepegawaian = ? WHERE id = ?');
            $stmt->execute([$nip, $nama, $jk, $mapel, $telepon, $email, $status, $id]);
            set_flash('success', "Data wali kelas {$nama} berhasil diperbarui.");
        } else {
            $stmt = $pdo->prepare('INSERT INTO wali_kelas (nip, nama, jenis_kelamin, mata_pelajaran_ampuan, telepon, email, status_kepegawaian) VALUES (?, ?, ?, ?, ?, ?, ?)');
            $stmt->execute([$nip, $nama, $jk, $mapel, $telepon, $email, $status]);
            set_flash('success', "Wali kelas {$nama} berhasil ditambahkan.");
        }
        redirect_to('data_wali_kelas.php');
    }

    if ($action === 'delete') {
        require_admin();
        $id = (int) ($_POST['id'] ?? 0);
        $pdo->prepare('DELETE FROM wali_kelas WHERE id = ?')->execute([$id]);
        set_flash('success', 'Data wali kelas berhasil dihapus.');
        redirect_to('data_wali_kelas.php');
    }

    if ($action === 'delete_all') {
        require_admin();
        $pdo->exec('DELETE FROM wali_kelas');
        set_flash('success', 'Seluruh data wali kelas berhasil dihapus.');
        redirect_to('data_wali_kelas.php');
    }

    if ($action === 'import_excel') {
        $rows = json_decode((string) ($_POST['import_json'] ?? '[]'), true);
        if (!is_array($rows) || count($rows) === 0) {
            set_flash('error', 'Tidak ada data wali kelas valid untuk diimpor.');
            redirect_to('data_wali_kelas.php');
        }
        $checkStmt = $pdo->prepare("SELECT id FROM wali_kelas WHERE (nip <> '' AND nip = ?) OR LOWER(nama) = LOWER(?) LIMIT 1");
        $insertStmt = $pdo->prepare('INSERT INTO wali_kelas (nip, nama, jenis_kelamin, mata_pelajaran_ampuan, telepon, email, status_kepegawaian) VALUES (?, ?, ?, ?, ?, ?, ?)');
        $updateStmt = $pdo->prepare('UPDATE wali_kelas SET nip = ?, nama = ?, jenis_kelamin = ?, mata_pelajaran_ampuan = ?, telepon = ?, email = ?, status_kepegawaian = ? WHERE id = ?');

        $added = 0;
        $updated = 0;
        foreach ($rows as $r) {
            $nama = trim((string) ($r['nama'] ?? ''));
            if ($nama === '') continue;
            $nip = trim((string) ($r['nip'] ?? ''));
            $jk = strtoupper(trim((string) ($r['jenis_kelamin'] ?? 'P'))) === 'L' ? 'L' : 'P';
            $mapel = trim((string) ($r['mata_pelajaran_ampuan'] ?? '-'));
            $telepon = trim((string) ($r['telepon'] ?? ''));
            $email = trim((string) ($r['email'] ?? ''));
            $stRaw = strtoupper(trim((string) ($r['status_kepegawaian'] ?? 'PNS')));
            $status = in_array($stRaw, ['PNS', 'PPPK', 'GTY'], true) ? $stRaw : 'PNS';

            $checkStmt->execute([$nip, $nama]);
            $existing = $checkStmt->fetch();
            if ($existing) {
                $updateStmt->execute([$nip, $nama, $jk, $mapel, $telepon, $email, $status, $existing['id']]);
                $updated++;
            } else {
                $insertStmt->execute([$nip, $nama, $jk, $mapel, $telepon, $email, $status]);
                $added++;
            }
        }
        set_flash('success', "Impor Wali Kelas selesai: {$added} ditambahkan, {$updated} diperbarui.");
        redirect_to('data_wali_kelas.php');
    }
}

$teachers = $pdo->query("
    SELECT w.*,
           (SELECT GROUP_CONCAT(k.nama_kelas ORDER BY k.tingkat, k.nama_kelas SEPARATOR ', ')
            FROM kelas k WHERE k.wali_kelas_id = w.id) AS kelas_ampu
    FROM wali_kelas w
    ORDER BY w.nama
")->fetchAll();

$editRow = null;
if (isset($_GET['edit'])) {
    $stmt = $pdo->prepare('SELECT * FROM wali_kelas WHERE id = ?');
    $stmt->execute([(int) $_GET['edit']]);
    $editRow = $stmt->fetch() ?: null;
}

require __DIR__ . '/includes/layout_top.php';
?>
<div class="space-y-6">
  <div class="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
    <div class="h-1 bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600"></div>
    <div class="flex flex-col gap-4 px-5 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
      <div class="flex items-start gap-3.5 min-w-0">
        <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 ring-1 ring-cyan-200/80">
          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7zm6-4l2 2 4-4"/></svg>
        </div>
        <div class="min-w-0">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-cyan-700">Master Akademik</p>
          <h1 class="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Data Wali Kelas</h1>
          <p class="mt-1 max-w-2xl text-xs sm:text-sm text-slate-600 leading-relaxed">
            Kelola daftar pendidik, NIP, mata pelajaran ampuan, kontak, serta penugasan kelas binaan.
          </p>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <?php if (current_role() === 'admin' && count($teachers) > 0): ?>
          <button type="button" onclick="document.getElementById('modalDeleteAllWali').classList.remove('hidden')" class="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 whitespace-nowrap">
            Hapus Semua Data
          </button>
        <?php endif; ?>
        <button type="button" onclick="downloadTeacherTemplate()" class="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap">
          Unduh Template Excel
        </button>
        <label class="cursor-pointer rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap">
          Impor Excel (.xlsx/.csv)
          <input type="file" accept=".xlsx,.xls,.csv" class="hidden" onchange="handleTeacherExcel(this)">
        </label>
      </div>
    </div>
  </div>

  <form method="post" class="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
    <input type="hidden" name="action" value="save">
    <input type="hidden" name="id" value="<?= (int) ($editRow['id'] ?? 0) ?>">
    <h2 class="text-sm font-bold text-slate-900"><?= $editRow ? 'Edit Wali Kelas' : 'Tambah Wali Kelas Baru' ?></h2>
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">NIP</label>
        <input type="text" name="nip" value="<?= e($editRow['nip'] ?? '') ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
      </div>
      <div class="lg:col-span-2">
        <label class="block text-xs font-medium text-slate-600 mb-1">Nama Lengkap & Gelar</label>
        <input type="text" name="nama" required value="<?= e($editRow['nama'] ?? '') ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">Jenis Kelamin</label>
        <select name="jenis_kelamin" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="P" <?= (($editRow['jenis_kelamin'] ?? 'P') === 'P') ? 'selected' : '' ?>>Perempuan (P)</option>
          <option value="L" <?= (($editRow['jenis_kelamin'] ?? 'P') === 'L') ? 'selected' : '' ?>>Laki-laki (L)</option>
        </select>
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">Mapel Ampuan</label>
        <input type="text" name="mata_pelajaran_ampuan" required value="<?= e($editRow['mata_pelajaran_ampuan'] ?? '') ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">Telepon / WA</label>
        <input type="text" name="telepon" value="<?= e($editRow['telepon'] ?? '') ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">Email</label>
        <input type="email" name="email" value="<?= e($editRow['email'] ?? '') ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">Status Kepegawaian</label>
        <select name="status_kepegawaian" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <?php foreach (['PNS', 'PPPK', 'GTY'] as $st): ?>
            <option value="<?= $st ?>" <?= (($editRow['status_kepegawaian'] ?? 'PNS') === $st) ? 'selected' : '' ?>><?= $st ?></option>
          <?php endforeach; ?>
        </select>
      </div>
    </div>
    <div class="flex items-center gap-2">
      <button type="submit" class="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">
        <?= $editRow ? 'Simpan Perubahan' : 'Tambah Wali Kelas' ?>
      </button>
      <?php if ($editRow): ?>
        <a href="data_wali_kelas.php" class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">Batal</a>
      <?php endif; ?>
    </div>
  </form>

  <div class="rounded-xl border border-slate-200 bg-white overflow-hidden">
    <div class="overflow-x-auto">
      <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
          <tr>
            <th class="px-4 py-3">NIP</th>
            <th class="px-4 py-3">Nama Guru</th>
            <th class="px-4 py-3">Mapel Ampuan</th>
            <th class="px-4 py-3">Kelas Ampuan</th>
            <th class="px-4 py-3 text-center">Status</th>
            <th class="px-4 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200">
          <?php foreach ($teachers as $t): ?>
            <tr class="hover:bg-slate-50">
              <td class="px-4 py-3 font-mono text-xs text-slate-600"><?= e($t['nip'] ?: '-') ?></td>
              <td class="px-4 py-3 font-semibold text-slate-900"><?= e($t['nama']) ?></td>
              <td class="px-4 py-3 text-slate-700"><?= e($t['mata_pelajaran_ampuan']) ?></td>
              <td class="px-4 py-3 text-slate-700"><?= e($t['kelas_ampu'] ?: '-') ?></td>
              <td class="px-4 py-3 text-center">
                <span class="rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700"><?= e($t['status_kepegawaian']) ?></span>
              </td>
              <td class="px-4 py-3 text-right space-x-2">
                <a href="data_wali_kelas.php?edit=<?= (int) $t['id'] ?>" class="text-xs font-semibold text-blue-700 hover:underline">Edit</a>
                <?php if (current_role() === 'admin'): ?>
                  <form method="post" class="inline">
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                    <input type="hidden" name="action" value="delete">
                    <input type="hidden" name="id" value="<?= (int) $t['id'] ?>">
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

<?php if (current_role() === 'admin' && count($teachers) > 0): ?>
<div id="modalDeleteAllWali" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
  <div class="w-full max-w-md rounded-xl border border-rose-200 bg-white p-6 shadow-xl">
    <h3 class="text-base font-semibold text-rose-700">Hapus Semua Data Wali Kelas?</h3>
    <p class="mt-2 text-sm text-slate-600">
      Seluruh <span class="font-semibold text-slate-900"><?= count($teachers) ?> data wali kelas</span> akan dihapus permanen dan penugasan wali kelas pada seluruh rombongan belajar akan dikosongkan.
    </p>
    <div class="mt-5 flex justify-end gap-3">
      <button type="button" onclick="document.getElementById('modalDeleteAllWali').classList.add('hidden')" class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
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

<form id="importTeacherForm" method="post" class="hidden">
  <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
  <input type="hidden" name="action" value="import_excel">
  <input type="hidden" name="import_json" id="importTeacherJson">
</form>

<script>
function downloadTeacherTemplate() {
  const ws = XLSX.utils.json_to_sheet([
    { 'NIP': '19900101 202012 1 001', 'Nama': 'Andi Wijaya, S.Pd.', 'L/P': 'L', 'Mapel Ampuan': 'IPS', 'Telepon': '08123456789', 'Email': 'andi@sekolah.sch.id', 'Status': 'PNS' }
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data Wali Kelas');
  XLSX.writeFile(wb, 'Template_Data_Wali_Kelas.xlsx');
}

function handleTeacherExcel(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    const wb = XLSX.read(e.target.result, { type: 'array' });
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
    const mapped = rows.map(r => ({
      nip: String(r['NIP'] || r['nip'] || '').trim(),
      nama: String(r['Nama'] || r['Nama Guru'] || r['nama'] || '').trim(),
      jenis_kelamin: String(r['L/P'] || r['JK'] || r['jenis_kelamin'] || 'P').trim(),
      mata_pelajaran_ampuan: String(r['Mapel Ampuan'] || r['Mapel'] || r['mata_pelajaran_ampuan'] || '-').trim(),
      telepon: String(r['Telepon'] || r['telepon'] || '').trim(),
      email: String(r['Email'] || r['email'] || '').trim(),
      status_kepegawaian: String(r['Status'] || r['status_kepegawaian'] || 'PNS').trim()
    })).filter(r => r.nama);
    document.getElementById('importTeacherJson').value = JSON.stringify(mapped);
    document.getElementById('importTeacherForm').submit();
  };
  reader.readAsArrayBuffer(file);
}
</script>
<?php require __DIR__ . '/includes/layout_bottom.php'; ?>
