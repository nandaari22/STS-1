<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';

$pdo = get_pdo();
ensure_users_table($pdo);

$schoolProfile = get_school_profile($pdo);
$appName = $schoolProfile['app_name'] ?: 'SiSTS SMP';
$classes = $pdo->query("SELECT id, nama_kelas, tingkat FROM kelas ORDER BY tingkat, nama_kelas")->fetchAll();
$students = $pdo->query("SELECT s.id, s.nis, s.nama, s.kelas_id, k.nama_kelas, k.tingkat FROM siswa s LEFT JOIN kelas k ON k.id = s.kelas_id WHERE s.status = 'Aktif' ORDER BY k.nama_kelas, s.nama")->fetchAll();
$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';

    if ($action === 'login_staff') {
        $username = trim((string) ($_POST['username'] ?? ''));
        $password = (string) ($_POST['password'] ?? '');

        if ($username === '' || $password === '') {
            $error = 'Username dan kata sandi wajib diisi.';
        } else {
            $stmt = $pdo->prepare("SELECT * FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1");
            $stmt->execute([$username]);
            $user = $stmt->fetch();

            if ($user && password_verify($password, (string) $user['password_hash'])) {
                $_SESSION['user_role'] = (string) $user['role']; // 'admin' or 'guru'
                $_SESSION['user_id'] = (int) $user['id'];
                $_SESSION['user_name'] = (string) $user['nama'];
                unset($_SESSION['student_id']);
                redirect_to('dashboard.php');
            } else {
                $error = 'Username atau kata sandi salah. (Default Admin: admin / admin123 | Guru: guru / guru123)';
            }
        }
    } elseif ($action === 'login_siswa') {
        $studentId = (int) ($_POST['student_id'] ?? 0);
        $stmt = $pdo->prepare("SELECT id FROM siswa WHERE id = ? AND status = 'Aktif'");
        $stmt->execute([$studentId]);
        if ($stmt->fetch()) {
            $_SESSION['user_role'] = 'siswa';
            $_SESSION['student_id'] = $studentId;
            unset($_SESSION['user_id']);
            redirect_to('dashboard.php');
        } else {
            $error = 'Pilih kelas dan nama peserta didik aktif yang valid.';
        }
    }
}
?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Masuk — <?= e($appName) ?></title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/60 to-indigo-50 flex items-center justify-center p-4 text-slate-900">
  <div class="w-full max-w-4xl rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
    <div class="h-1.5 bg-gradient-to-r from-blue-500 via-emerald-400 to-amber-400"></div>
    <div class="border-b border-slate-200 bg-gradient-to-r from-indigo-950 via-blue-900 to-teal-800 px-6 py-6 text-white">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div class="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white p-2 shadow-md ring-2 ring-white/25">
          <?php if (!empty($schoolProfile['app_logo'])): ?>
            <img src="<?= e($schoolProfile['app_logo']) ?>" alt="Logo <?= e($appName) ?>" class="h-full w-full object-contain rounded-xl">
          <?php else: ?>
            <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" class="h-full w-full" aria-hidden="true">
              <path d="M32 4L56 13V31C56 44.5 45.8 55.9 32 60C18.2 55.9 8 44.5 8 31V13L32 4Z" fill="#eff6ff" stroke="#1e3a8a" stroke-width="2.5" stroke-linejoin="round"/>
              <path d="M32 9.5L50.5 16.5V30.5C50.5 41.2 42.6 50.3 32 54C21.4 50.3 13.5 41.2 13.5 30.5V16.5L32 9.5Z" stroke="#2563eb" stroke-width="1.2" stroke-linejoin="round"/>
              <path d="M21 25C24.5 23.5 28.5 24 32 26.5C35.5 24 39.5 23.5 43 25V39.5C39.5 38 35.5 38.5 32 41C28.5 38.5 24.5 38 21 39.5V25Z" fill="#ffffff" stroke="#1e3a8a" stroke-width="2" stroke-linejoin="round"/>
              <path d="M32 26.5V41" stroke="#1e3a8a" stroke-width="1.8" stroke-linecap="round"/>
              <circle cx="32" cy="18.5" r="2.8" fill="#d97706"/>
              <path d="M26 46H38" stroke="#d97706" stroke-width="2" stroke-linecap="round"/>
            </svg>
          <?php endif; ?>
        </div>
        <div class="min-w-0">
          <p class="text-xs font-medium text-sky-200"><?= e($schoolProfile['nama_sekolah']) ?></p>
          <h1 class="mt-0.5 text-2xl font-bold tracking-tight"><?= e($appName) ?></h1>
          <p class="mt-1 text-sm text-blue-100">Sistem Penilaian Sumatif Tengah Semester · Tahun Pelajaran <?= e($schoolProfile['tahun_ajaran']) ?> (Semester <?= e($schoolProfile['semester']) ?>)</p>
        </div>
      </div>
    </div>

    <div class="p-6 space-y-6">
      <?php if ($error): ?>
        <div class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <?= e($error) ?>
        </div>
      <?php endif; ?>

      <div class="grid gap-6 md:grid-cols-2">
        <!-- 1. Login Admin & Guru (Dengan Sandi) -->
        <form method="post" class="rounded-xl border border-blue-200/80 p-5 flex flex-col justify-between bg-gradient-to-b from-blue-50/60 to-white">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
          <input type="hidden" name="action" value="login_staff">
          <div>
            <span class="inline-block text-xs font-semibold text-blue-700">Portal Pengajar &amp; Admin</span>
            <h2 class="mt-1.5 text-lg font-bold text-slate-900">Masuk dengan Sandi</h2>
            <p class="mt-1 text-xs text-slate-600 leading-relaxed mb-4">
              Masukkan username dan kata sandi Anda. Admin memiliki kontrol penuh, sedangkan Guru dapat menambah dan mengedit data.
            </p>

            <div class="space-y-3">
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Username</label>
                <input type="text" name="username" placeholder="Contoh: admin atau guru" required
                       class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none bg-white">
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Kata Sandi</label>
                <input type="password" name="password" placeholder="••••••••" required
                       class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none bg-white">
              </div>
            </div>
            <p class="mt-2 text-[11px] text-slate-500">
              * Default: Admin (<code class="bg-slate-200 px-1 py-0.5 rounded">admin</code> / <code class="bg-slate-200 px-1 py-0.5 rounded">admin123</code>) | Guru (<code class="bg-slate-200 px-1 py-0.5 rounded">guru</code> / <code class="bg-slate-200 px-1 py-0.5 rounded">guru123</code>)
            </p>
          </div>

          <button type="submit" class="mt-5 w-full rounded-lg bg-gradient-to-r from-blue-700 to-indigo-700 px-4 py-2.5 text-sm font-semibold text-white hover:from-blue-800 hover:to-indigo-800 transition-colors">
            Masuk sebagai Admin / Guru
          </button>
        </form>

        <!-- 2. Login Siswa (Tanpa Sandi - Pilih Jenjang/Kelas lalu Nama) -->
        <form method="post" class="rounded-xl border border-emerald-200/80 p-5 flex flex-col justify-between bg-gradient-to-b from-emerald-50/50 to-white">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
          <input type="hidden" name="action" value="login_siswa">
          <div>
            <span class="inline-block text-xs font-semibold text-emerald-700">Portal Peserta Didik</span>
            <h2 class="mt-1.5 text-lg font-bold text-slate-900">Langsung Masuk (Tanpa Sandi)</h2>
            <p class="mt-1 text-xs text-slate-600 leading-relaxed mb-4">
              Pilih kelas/jenjang terlebih dahulu, kemudian pilih nama siswa untuk melihat rapor STS.
            </p>

            <div class="space-y-3">
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">1. Pilih Jenjang / Kelas</label>
                <select id="loginKelasSelect" onchange="filterStudentsByClass(this.value)" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none bg-white">
                  <option value="">-- Pilih Kelas --</option>
                  <?php foreach ($classes as $c): ?>
                    <option value="<?= (int) $c['id'] ?>">Kelas <?= e($c['nama_kelas']) ?> (Tingkat <?= (int) $c['tingkat'] ?>)</option>
                  <?php endforeach; ?>
                </select>
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">2. Pilih Nama Siswa</label>
                <select id="loginSiswaSelect" name="student_id" disabled class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none bg-white disabled:bg-slate-100 disabled:text-slate-400">
                  <option value="">-- Pilih kelas terlebih dahulu --</option>
                </select>
              </div>
            </div>
          </div>

          <button type="submit" id="submitSiswaBtn" disabled class="mt-5 w-full rounded-lg bg-gradient-to-r from-emerald-600 to-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:from-emerald-700 hover:to-teal-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            Masuk sebagai Siswa
          </button>
        </form>
      </div>
    </div>
  </div>

  <script>
    const allStudents = <?= json_safe($students) ?>;
    function filterStudentsByClass(kelasId) {
      const siswaSelect = document.getElementById('loginSiswaSelect');
      const submitBtn = document.getElementById('submitSiswaBtn');
      siswaSelect.innerHTML = '<option value="">-- Pilih Nama Siswa --</option>';
      if (!kelasId) {
        siswaSelect.disabled = true;
        submitBtn.disabled = true;
        return;
      }
      const filtered = allStudents.filter(s => String(s.kelas_id) === String(kelasId));
      if (filtered.length === 0) {
        siswaSelect.innerHTML = '<option value="">(Tidak ada siswa aktif di kelas ini)</option>';
        siswaSelect.disabled = true;
        submitBtn.disabled = true;
        return;
      }
      filtered.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = `${s.nama} (NIS: ${s.nis})`;
        siswaSelect.appendChild(opt);
      });
      siswaSelect.disabled = false;
      submitBtn.disabled = false;
    }
  </script>
</body>
</html>
