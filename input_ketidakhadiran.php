<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';
require_teacher();

$pdo = get_pdo();
$schoolProfile = get_school_profile($pdo);
$activeMenu = 'input-ketidakhadiran';
$pageTitle = 'Input Ketidakhadiran';

$classes = $pdo->query('SELECT id, nama_kelas FROM kelas ORDER BY tingkat, nama_kelas')->fetchAll();
$selectedKelasId = isset($_REQUEST['kelas_id']) ? (int) $_REQUEST['kelas_id'] : (int) ($classes[0]['id'] ?? 0);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $studentIds = $_POST['student_ids'] ?? [];
    $sakitArr = $_POST['sakit'] ?? [];
    $izinArr = $_POST['izin'] ?? [];
    $alphaArr = $_POST['alpha'] ?? [];
    $catatanArr = $_POST['catatan'] ?? [];

    $upsertStmt = $pdo->prepare("
        INSERT INTO ketidakhadiran (siswa_id, sakit, izin, alpha, catatan_wali_kelas)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          sakit = VALUES(sakit),
          izin = VALUES(izin),
          alpha = VALUES(alpha),
          catatan_wali_kelas = VALUES(catatan_wali_kelas)
    ");

    if (is_array($studentIds)) {
        foreach ($studentIds as $sidRaw) {
            $sid = (int) $sidRaw;
            $sakit = max(0, (int) (is_array($sakitArr) ? ($sakitArr[$sid] ?? 0) : 0));
            $izin = max(0, (int) (is_array($izinArr) ? ($izinArr[$sid] ?? 0) : 0));
            $alpha = max(0, (int) (is_array($alphaArr) ? ($alphaArr[$sid] ?? 0) : 0));
            $catatan = trim((string) (is_array($catatanArr) ? ($catatanArr[$sid] ?? '') : ''));
            $upsertStmt->execute([$sid, $sakit, $izin, $alpha, $catatan]);
        }
    }

    set_flash('success', 'Data ketidakhadiran & catatan wali kelas berhasil disimpan.');
    redirect_to("input_ketidakhadiran.php?kelas_id={$selectedKelasId}");
}

$stmt = $pdo->prepare("
    SELECT s.id, s.nis, s.nama,
           COALESCE(k.sakit, 0) AS sakit,
           COALESCE(k.izin, 0) AS izin,
           COALESCE(k.alpha, 0) AS alpha,
           COALESCE(k.catatan_wali_kelas, 'Menunjukkan sikap belajar yang baik dan disiplin.') AS catatan_wali_kelas
    FROM siswa s
    LEFT JOIN ketidakhadiran k ON k.siswa_id = s.id
    WHERE s.kelas_id = ? AND s.status = 'Aktif'
    ORDER BY s.nama
");
$stmt->execute([$selectedKelasId]);
$rows = $stmt->fetchAll();

require __DIR__ . '/includes/layout_top.php';
?>
<div class="space-y-6">
  <div class="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
    <div class="h-1 bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-500"></div>
    <div class="px-5 py-4 sm:px-6 sm:py-5">
      <div class="flex items-start gap-3.5 min-w-0">
        <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-200/80">
          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
        </div>
        <div class="min-w-0">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-rose-700">Presensi &amp; Pembinaan</p>
          <h1 class="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Input Ketidakhadiran &amp; Catatan Wali Kelas</h1>
          <p class="mt-1 max-w-3xl text-xs sm:text-sm text-slate-600 leading-relaxed">
            Rekam jumlah ketidakhadiran (Sakit, Izin, Tanpa Keterangan/Alpha) serta catatan perkembangan siswa untuk dicetak pada Rapor STS.
          </p>
        </div>
      </div>
    </div>
  </div>

  <form method="get" class="rounded-xl border border-slate-200 bg-white p-4 flex items-end gap-3">
    <div>
      <label class="block text-xs font-medium text-slate-600 mb-1">Pilih Kelas</label>
      <select name="kelas_id" onchange="this.form.submit()" class="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium">
        <?php foreach ($classes as $k): ?>
          <option value="<?= (int) $k['id'] ?>" <?= ($selectedKelasId === (int) $k['id']) ? 'selected' : '' ?>>Kelas <?= e($k['nama_kelas']) ?></option>
        <?php endforeach; ?>
      </select>
    </div>
  </form>

  <form method="post" class="space-y-4">
    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
    <input type="hidden" name="kelas_id" value="<?= $selectedKelasId ?>">

    <div class="flex justify-end">
      <button type="submit" class="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">
        Simpan Ketidakhadiran & Catatan
      </button>
    </div>

    <div class="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th class="px-4 py-3">Siswa</th>
              <th class="px-3 py-3 w-24 text-center">Sakit</th>
              <th class="px-3 py-3 w-24 text-center">Izin</th>
              <th class="px-3 py-3 w-24 text-center">Alpha</th>
              <th class="px-4 py-3">Catatan Wali Kelas</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200">
            <?php foreach ($rows as $r): $sid = (int) $r['id']; ?>
              <tr>
                <td class="px-4 py-3 align-top">
                  <p class="font-semibold text-slate-900"><?= e($r['nama']) ?></p>
                  <p class="font-mono text-xs text-slate-500"><?= e($r['nis']) ?></p>
                  <input type="hidden" name="student_ids[]" value="<?= $sid ?>">
                </td>
                <td class="px-2 py-3 text-center align-top">
                  <input type="number" min="0" name="sakit[<?= $sid ?>]" value="<?= (int) $r['sakit'] ?>" class="w-16 rounded-lg border border-slate-300 px-2 py-1.5 text-center font-mono">
                </td>
                <td class="px-2 py-3 text-center align-top">
                  <input type="number" min="0" name="izin[<?= $sid ?>]" value="<?= (int) $r['izin'] ?>" class="w-16 rounded-lg border border-slate-300 px-2 py-1.5 text-center font-mono">
                </td>
                <td class="px-2 py-3 text-center align-top">
                  <input type="number" min="0" name="alpha[<?= $sid ?>]" value="<?= (int) $r['alpha'] ?>" class="w-16 rounded-lg border border-slate-300 px-2 py-1.5 text-center font-mono">
                </td>
                <td class="px-4 py-3 align-top">
                  <textarea name="catatan[<?= $sid ?>]" rows="2" class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"><?= e($r['catatan_wali_kelas']) ?></textarea>
                </td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    </div>
  </form>
</div>
<?php require __DIR__ . '/includes/layout_bottom.php'; ?>
