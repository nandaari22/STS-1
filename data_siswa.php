<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';
require_teacher();

$pdo = get_pdo();
$schoolProfile = get_school_profile($pdo);
$activeMenu = 'data-siswa';
$pageTitle = 'Data Siswa';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';

    if ($action === 'save') {
        $id = (int) ($_POST['id'] ?? 0);
        $nis = trim((string) ($_POST['nis'] ?? ''));
        $nisn = trim((string) ($_POST['nisn'] ?? ''));
        $nama = trim((string) ($_POST['nama'] ?? ''));
        $jk = ($_POST['jenis_kelamin'] ?? 'L') === 'P' ? 'P' : 'L';
        $kelasRaw = trim((string) ($_POST['kelas_id'] ?? ''));
        $kelasId = ($kelasRaw !== '' && (int) $kelasRaw > 0) ? (int) $kelasRaw : null;
        $ortu = trim((string) ($_POST['nama_orang_tua'] ?? ''));
        $alamat = trim((string) ($_POST['alamat'] ?? ''));
        $status = ($_POST['status'] ?? 'Aktif') === 'Mutasi' ? 'Mutasi' : 'Aktif';

        if ($nis === '' || $nama === '') {
            set_flash('error', 'NIS dan Nama Siswa wajib diisi.');
        } elseif ($id > 0) {
            $stmt = $pdo->prepare('UPDATE siswa SET nis = ?, nisn = ?, nama = ?, jenis_kelamin = ?, kelas_id = ?, nama_orang_tua = ?, alamat = ?, status = ? WHERE id = ?');
            $stmt->execute([$nis, $nisn, $nama, $jk, $kelasId, $ortu, $alamat, $status, $id]);
            set_flash('success', "Data siswa {$nama} berhasil diperbarui.");
        } else {
            $stmt = $pdo->prepare('INSERT INTO siswa (nis, nisn, nama, jenis_kelamin, kelas_id, nama_orang_tua, alamat, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
            $stmt->execute([$nis, $nisn, $nama, $jk, $kelasId, $ortu, $alamat, $status]);
            set_flash('success', "Siswa baru {$nama} berhasil ditambahkan.");
        }
        redirect_to('data_siswa.php');
    }

    if ($action === 'delete') {
        require_admin();
        $id = (int) ($_POST['id'] ?? 0);
        $pdo->prepare('DELETE FROM siswa WHERE id = ?')->execute([$id]);
        set_flash('success', 'Data siswa berhasil dihapus.');
        redirect_to('data_siswa.php');
    }

    if ($action === 'delete_all') {
        require_admin();
        $pdo->exec('DELETE FROM siswa');
        set_flash('success', 'Seluruh data siswa beserta nilai STS dan ketidakhadirannya berhasil dihapus.');
        redirect_to('data_siswa.php');
    }

    if ($action === 'import_excel') {
        $rows = json_decode((string) ($_POST['import_json'] ?? '[]'), true);
        if (!is_array($rows) || count($rows) === 0) {
            set_flash('error', 'Tidak ada baris siswa valid untuk diimpor.');
            redirect_to('data_siswa.php');
        }
        $kelasMap = [];
        foreach ($pdo->query('SELECT id, LOWER(nama_kelas) AS nama_lower FROM kelas')->fetchAll() as $k) {
            $kelasMap[$k['nama_lower']] = (int) $k['id'];
        }
        $checkStmt = $pdo->prepare('SELECT id FROM siswa WHERE nis = ?');
        $insertStmt = $pdo->prepare('INSERT INTO siswa (nis, nisn, nama, jenis_kelamin, kelas_id, nama_orang_tua, alamat, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        $updateStmt = $pdo->prepare('UPDATE siswa SET nisn = ?, nama = ?, jenis_kelamin = ?, kelas_id = ?, nama_orang_tua = ?, alamat = ?, status = ? WHERE id = ?');

        $added = 0;
        $updated = 0;
        foreach ($rows as $r) {
            $nis = trim((string) ($r['nis'] ?? ''));
            $nama = trim((string) ($r['nama'] ?? ''));
            if ($nis === '' || $nama === '') continue;
            $nisn = trim((string) ($r['nisn'] ?? '-'));
            $jk = strtoupper(trim((string) ($r['jenis_kelamin'] ?? 'L'))) === 'P' ? 'P' : 'L';
            $kelasNama = to_lower(trim((string) ($r['kelas'] ?? '')));
            $kelasId = $kelasMap[$kelasNama] ?? null;
            $ortu = trim((string) ($r['nama_orang_tua'] ?? '-'));
            $alamat = trim((string) ($r['alamat'] ?? ''));
            $status = ucfirst(to_lower(trim((string) ($r['status'] ?? 'Aktif')))) === 'Mutasi' ? 'Mutasi' : 'Aktif';

            $checkStmt->execute([$nis]);
            $existing = $checkStmt->fetch();
            if ($existing) {
                $updateStmt->execute([$nisn, $nama, $jk, $kelasId, $ortu, $alamat, $status, $existing['id']]);
                $updated++;
            } else {
                $insertStmt->execute([$nis, $nisn, $nama, $jk, $kelasId, $ortu, $alamat, $status]);
                $added++;
            }
        }
        set_flash('success', "Impor Data Siswa selesai: {$added} ditambahkan, {$updated} diperbarui.");
        redirect_to('data_siswa.php');
    }
}

$filterKelas = isset($_GET['kelas_id']) ? (int) $_GET['kelas_id'] : 0;
$classes = $pdo->query('SELECT id, nama_kelas FROM kelas ORDER BY tingkat, nama_kelas')->fetchAll();
$totalStudentsCount = (int) $pdo->query('SELECT COUNT(*) FROM siswa')->fetchColumn();

if ($filterKelas > 0) {
    $stmt = $pdo->prepare('SELECT s.*, k.nama_kelas FROM siswa s LEFT JOIN kelas k ON k.id = s.kelas_id WHERE s.kelas_id = ? ORDER BY s.nama');
    $stmt->execute([$filterKelas]);
    $students = $stmt->fetchAll();
} else {
    $students = $pdo->query('SELECT s.*, k.nama_kelas FROM siswa s LEFT JOIN kelas k ON k.id = s.kelas_id ORDER BY k.nama_kelas, s.nama')->fetchAll();
}

$editRow = null;
if (isset($_GET['edit'])) {
    $stmt = $pdo->prepare('SELECT * FROM siswa WHERE id = ?');
    $stmt->execute([(int) $_GET['edit']]);
    $editRow = $stmt->fetch() ?: null;
}

require __DIR__ . '/includes/layout_top.php';
?>
<div class="space-y-6">
  <div class="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
    <div class="h-1 bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500"></div>
    <div class="flex flex-col gap-4 px-5 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
      <div class="flex items-start gap-3.5 min-w-0">
        <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-violet-200/80">
          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a4 4 0 00-5-3.87M9 20H4v-2a4 4 0 015-3.87m6-4a4 4 0 11-8 0 4 4 0 018 0zm6 4a3 3 0 10-6 0"/></svg>
        </div>
        <div class="min-w-0">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-violet-700">Master Akademik</p>
          <h1 class="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Data Siswa</h1>
          <p class="mt-1 max-w-2xl text-xs sm:text-sm text-slate-600 leading-relaxed">
            Kelola biodata peserta didik, NIS/NISN, penempatan kelas, dan nama orang tua/wali.
          </p>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <?php if (current_role() === 'admin' && $totalStudentsCount > 0): ?>
          <button type="button" onclick="document.getElementById('modalDeleteAllSiswa').classList.remove('hidden')" class="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 whitespace-nowrap">
            Hapus Semua Data
          </button>
        <?php endif; ?>
        <button type="button" onclick="downloadStudentTemplate()" class="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap">
          Unduh Template Excel
        </button>
        <label class="cursor-pointer rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap">
          Impor Excel (.xlsx/.csv)
          <input type="file" accept=".xlsx,.xls,.csv" class="hidden" onchange="handleStudentExcel(this)">
        </label>
      </div>
    </div>
  </div>

  <!-- Form Tambah / Edit Siswa -->
  <form method="post" class="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
    <input type="hidden" name="action" value="save">
    <input type="hidden" name="id" value="<?= (int) ($editRow['id'] ?? 0) ?>">
    <h2 class="text-sm font-bold text-slate-900"><?= $editRow ? 'Edit Data Siswa' : 'Tambah Siswa Baru' ?></h2>
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">NIS</label>
        <input type="text" name="nis" required value="<?= e($editRow['nis'] ?? '') ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">NISN</label>
        <input type="text" name="nisn" required value="<?= e($editRow['nisn'] ?? '') ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
      </div>
      <div class="lg:col-span-2">
        <label class="block text-xs font-medium text-slate-600 mb-1">Nama Lengkap</label>
        <input type="text" name="nama" required value="<?= e($editRow['nama'] ?? '') ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">Jenis Kelamin</label>
        <select name="jenis_kelamin" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="L" <?= (($editRow['jenis_kelamin'] ?? 'L') === 'L') ? 'selected' : '' ?>>Laki-laki (L)</option>
          <option value="P" <?= (($editRow['jenis_kelamin'] ?? 'L') === 'P') ? 'selected' : '' ?>>Perempuan (P)</option>
        </select>
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">Kelas</label>
        <select name="kelas_id" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="">-- Pilih Kelas --</option>
          <?php foreach ($classes as $k): ?>
            <option value="<?= (int) $k['id'] ?>" <?= ((int) ($editRow['kelas_id'] ?? $filterKelas) === (int) $k['id']) ? 'selected' : '' ?>><?= e($k['nama_kelas']) ?></option>
          <?php endforeach; ?>
        </select>
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">Nama Orang Tua</label>
        <input type="text" name="nama_orang_tua" required value="<?= e($editRow['nama_orang_tua'] ?? '') ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1">Status</label>
        <select name="status" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="Aktif" <?= (($editRow['status'] ?? 'Aktif') === 'Aktif') ? 'selected' : '' ?>>Aktif</option>
          <option value="Mutasi" <?= (($editRow['status'] ?? 'Aktif') === 'Mutasi') ? 'selected' : '' ?>>Mutasi</option>
        </select>
      </div>
    </div>
    <div>
      <label class="block text-xs font-medium text-slate-600 mb-1">Alamat</label>
      <input type="text" name="alamat" value="<?= e($editRow['alamat'] ?? '') ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
    </div>
    <div class="flex items-center gap-2">
      <button type="submit" class="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">
        <?= $editRow ? 'Simpan Perubahan' : 'Tambah Siswa' ?>
      </button>
      <?php if ($editRow): ?>
        <a href="data_siswa.php" class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">Batal</a>
      <?php endif; ?>
    </div>
  </form>

  <!-- Filter & Tabel Siswa -->
  <div class="rounded-xl border border-slate-200 bg-white overflow-hidden">
    <div class="border-b border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
      <span class="text-sm font-bold text-slate-900">Daftar Siswa (<?= count($students) ?>)</span>
      <form method="get" class="flex items-center gap-2">
        <select name="kelas_id" onchange="this.form.submit()" class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm">
          <option value="0">Semua Kelas</option>
          <?php foreach ($classes as $k): ?>
            <option value="<?= (int) $k['id'] ?>" <?= ($filterKelas === (int) $k['id']) ? 'selected' : '' ?>>Kelas <?= e($k['nama_kelas']) ?></option>
          <?php endforeach; ?>
        </select>
      </form>
    </div>
    <div class="overflow-x-auto">
      <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
          <tr>
            <th class="px-4 py-3">NIS / NISN</th>
            <th class="px-4 py-3">Nama Siswa</th>
            <th class="px-4 py-3 text-center">L/P</th>
            <th class="px-4 py-3">Kelas</th>
            <th class="px-4 py-3">Orang Tua</th>
            <th class="px-4 py-3 text-center">Status</th>
            <th class="px-4 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200">
          <?php foreach ($students as $s): ?>
            <tr class="hover:bg-slate-50">
              <td class="px-4 py-3 font-mono text-xs text-slate-600"><?= e($s['nis']) ?> / <?= e($s['nisn']) ?></td>
              <td class="px-4 py-3 font-semibold text-slate-900"><?= e($s['nama']) ?></td>
              <td class="px-4 py-3 text-center"><?= e($s['jenis_kelamin']) ?></td>
              <td class="px-4 py-3"><?= e($s['nama_kelas'] ?: '-') ?></td>
              <td class="px-4 py-3 text-slate-700"><?= e($s['nama_orang_tua']) ?></td>
              <td class="px-4 py-3 text-center">
                <span class="rounded px-2 py-0.5 text-xs font-semibold <?= $s['status'] === 'Aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600' ?>">
                  <?= e($s['status']) ?>
                </span>
              </td>
              <td class="px-4 py-3 text-right space-x-2">
                <a href="data_siswa.php?edit=<?= (int) $s['id'] ?>" class="text-xs font-semibold text-blue-700 hover:underline">Edit</a>
                <?php if (current_role() === 'admin'): ?>
                  <form method="post" class="inline">
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                    <input type="hidden" name="action" value="delete">
                    <input type="hidden" name="id" value="<?= (int) $s['id'] ?>">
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

<?php if (current_role() === 'admin' && $totalStudentsCount > 0): ?>
<div id="modalDeleteAllSiswa" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
  <div class="w-full max-w-md rounded-xl border border-rose-200 bg-white p-6 shadow-xl">
    <h3 class="text-base font-semibold text-rose-700">Hapus Semua Data Siswa?</h3>
    <p class="mt-2 text-sm text-slate-600">
      Seluruh <span class="font-semibold text-slate-900"><?= $totalStudentsCount ?> data siswa</span> beserta seluruh nilai STS dan catatan ketidakhadiran terkait akan dihapus permanen.
    </p>
    <div class="mt-5 flex justify-end gap-3">
      <button type="button" onclick="document.getElementById('modalDeleteAllSiswa').classList.add('hidden')" class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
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

<form id="importStudentForm" method="post" class="hidden">
  <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
  <input type="hidden" name="action" value="import_excel">
  <input type="hidden" name="import_json" id="importStudentJson">
</form>

<script>
function downloadStudentTemplate() {
  const ws = XLSX.utils.json_to_sheet([
    { 'NIS': '262707099', 'NISN': '0134829999', 'Nama': 'Contoh Siswa Baru', 'L/P': 'L', 'Kelas': 'VII-A', 'Orang Tua': 'Budi Santoso', 'Alamat': 'Jl. Merdeka No. 1', 'Status': 'Aktif' }
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data Siswa');
  XLSX.writeFile(wb, 'Template_Data_Siswa.xlsx');
}

function handleStudentExcel(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    const wb = XLSX.read(e.target.result, { type: 'array' });
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
    const mapped = rows.map(r => ({
      nis: String(r['NIS'] || r['nis'] || '').trim(),
      nisn: String(r['NISN'] || r['nisn'] || '').trim(),
      nama: String(r['Nama'] || r['Nama Siswa'] || r['nama'] || '').trim(),
      jenis_kelamin: String(r['L/P'] || r['JK'] || r['jenis_kelamin'] || 'L').trim(),
      kelas: String(r['Kelas'] || r['kelas'] || '').trim(),
      nama_orang_tua: String(r['Orang Tua'] || r['Nama Orang Tua'] || r['nama_orang_tua'] || '-').trim(),
      alamat: String(r['Alamat'] || r['alamat'] || '').trim(),
      status: String(r['Status'] || r['status'] || 'Aktif').trim()
    })).filter(r => r.nis && r.nama);
    document.getElementById('importStudentJson').value = JSON.stringify(mapped);
    document.getElementById('importStudentForm').submit();
  };
  reader.readAsArrayBuffer(file);
}
</script>
<?php require __DIR__ . '/includes/layout_bottom.php'; ?>
