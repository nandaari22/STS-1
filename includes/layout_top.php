<?php
declare(strict_types=1);

/**
 * Variabel yang diharapkan sebelum meng-include layout_top.php:
 * - string $pageTitle
 * - string $activeMenu ('dashboard' | 'data-kelas' | 'data-siswa' | 'data-wali-kelas' | 'input-nilai' | 'input-ketidakhadiran' | 'cetak-rapor' | 'pengaturan')
 * - array $schoolProfile
 */
$role = current_role() ?? 'guru';
$appName = !empty($schoolProfile['app_name']) ? (string) $schoolProfile['app_name'] : 'SiSTS SMP';
$flash = get_flash();

$teacherMenus = [
    [
        'key' => 'dashboard',
        'href' => 'dashboard.php',
        'label' => 'Dashboard',
        'activeClass' => 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm',
        'iconColor' => 'text-sky-400',
        'hoverBg' => 'hover:bg-blue-500/15',
        'svg' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/>',
    ],
    [
        'key' => 'data-kelas',
        'href' => 'data_kelas.php',
        'label' => 'Data Kelas',
        'activeClass' => 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm',
        'iconColor' => 'text-emerald-400',
        'hoverBg' => 'hover:bg-emerald-500/15',
        'svg' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3L2 9l10 6 10-6-10-6zm-8 9v6a2 2 0 001 1.73l7 4.04a2 2 0 002 0l7-4.04A2 2 0 0020 18v-6"/>',
    ],
    [
        'key' => 'data-siswa',
        'href' => 'data_siswa.php',
        'label' => 'Data Siswa',
        'activeClass' => 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-sm',
        'iconColor' => 'text-violet-400',
        'hoverBg' => 'hover:bg-violet-500/15',
        'svg' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a4 4 0 00-5-3.87M9 20H4v-2a4 4 0 015-3.87m6-4a4 4 0 11-8 0 4 4 0 018 0zm6 4a3 3 0 10-6 0"/>',
    ],
    [
        'key' => 'data-wali-kelas',
        'href' => 'data_wali_kelas.php',
        'label' => 'Data Wali Kelas',
        'activeClass' => 'bg-gradient-to-r from-cyan-600 to-sky-600 text-white shadow-sm',
        'iconColor' => 'text-cyan-400',
        'hoverBg' => 'hover:bg-cyan-500/15',
        'svg' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7zm6-4l2 2 4-4"/>',
    ],
    [
        'key' => 'input-nilai',
        'href' => 'input_nilai.php',
        'label' => 'Input Data Nilai STS',
        'activeClass' => 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-sm',
        'iconColor' => 'text-amber-400',
        'hoverBg' => 'hover:bg-amber-500/15',
        'svg' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2m-6 0a2 2 0 012-2h2a2 2 0 012 2m-6 0h6m-6 9l2 2 4-4"/>',
    ],
    [
        'key' => 'input-ketidakhadiran',
        'href' => 'input_ketidakhadiran.php',
        'label' => 'Input Ketidakhadiran',
        'activeClass' => 'bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-sm',
        'iconColor' => 'text-rose-400',
        'hoverBg' => 'hover:bg-rose-500/15',
        'svg' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>',
    ],
    [
        'key' => 'cetak-rapor',
        'href' => 'cetak_rapor.php',
        'label' => 'Cetak Rapor STS',
        'activeClass' => 'bg-gradient-to-r from-indigo-600 to-blue-700 text-white shadow-sm',
        'iconColor' => 'text-indigo-300',
        'hoverBg' => 'hover:bg-indigo-500/15',
        'svg' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>',
    ],
    [
        'key' => 'pengaturan',
        'href' => 'pengaturan.php',
        'label' => 'Pengaturan & Sandi',
        'activeClass' => 'bg-gradient-to-r from-fuchsia-600 to-purple-700 text-white shadow-sm',
        'iconColor' => 'text-fuchsia-400',
        'hoverBg' => 'hover:bg-fuchsia-500/15',
        'svg' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>',
    ],
];

$studentMenus = [
    [
        'key' => 'dashboard',
        'href' => 'dashboard.php',
        'label' => 'Dashboard Saya',
        'activeClass' => 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm',
        'iconColor' => 'text-sky-400',
        'hoverBg' => 'hover:bg-blue-500/15',
        'svg' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"/>',
    ],
    [
        'key' => 'cetak-rapor',
        'href' => 'cetak_rapor.php',
        'label' => 'Lihat & Cetak Rapor',
        'activeClass' => 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm',
        'iconColor' => 'text-emerald-400',
        'hoverBg' => 'hover:bg-emerald-500/15',
        'svg' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>',
    ],
];

$menus = ($role === 'admin' || $role === 'guru') ? $teacherMenus : $studentMenus;
$currentPageLabel = $pageTitle ?? 'Dashboard';
?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= e($currentPageLabel) ?> — <?= e($appName) ?></title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
            mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
          }
        }
      }
    };
  </script>
  <script src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"></script>
  <style>
    html { font-family: "Plus Jakarta Sans", ui-sans-serif, system-ui, -apple-system, sans-serif; }
    .tabular-nums { font-variant-numeric: tabular-nums; }
    @media print {
      .no-print { display: none !important; }
      body { background: #ffffff !important; }
      .print-page-break { page-break-after: always; break-after: page; }
      .print-break-inside-avoid { page-break-inside: avoid; break-inside: avoid; }
    }
  </style>
</head>
<body class="bg-slate-50 text-slate-900 min-h-screen flex text-[13px] antialiased print:block print:bg-white">
  <!-- Backdrop Mobile Sidebar -->
  <div id="sidebarBackdrop" onclick="closeSidebar()" class="no-print hidden fixed inset-0 z-30 bg-slate-900/50 lg:hidden"></div>

  <!-- Colorful Royal Indigo Sidebar Desktop & Mobile -->
  <aside id="appSidebar" class="no-print fixed inset-y-0 left-0 z-40 w-60 -translate-x-full bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-950 text-slate-100 border-r border-indigo-900/50 transition-transform duration-200 lg:translate-x-0 flex flex-col">
    <div class="h-1 bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400 shrink-0"></div>
    <div class="flex h-14 items-center justify-between gap-2 border-b border-white/10 px-4">
      <div class="flex items-center gap-3 min-w-0">
        <?php if (!empty($schoolProfile['app_logo'])): ?>
          <img src="<?= e($schoolProfile['app_logo']) ?>" alt="Logo" class="h-8 w-8 rounded-lg object-contain bg-white p-0.5 shrink-0">
        <?php else: ?>
          <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 text-xs font-bold text-white shrink-0">S</div>
        <?php endif; ?>
        <div class="min-w-0">
          <p class="truncate text-sm font-bold tracking-tight text-white"><?= e($appName) ?></p>
          <p class="truncate text-[11px] text-sky-200/80"><?= e($schoolProfile['nama_sekolah']) ?></p>
        </div>
      </div>
      <button type="button" onclick="closeSidebar()" class="lg:hidden rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white text-xs font-bold" aria-label="Tutup menu">✕</button>
    </div>

    <nav class="flex-1 overflow-y-auto px-3 py-4 space-y-1">
      <p class="px-3 pb-1.5 text-[11px] font-medium text-indigo-300/80">
        <?= ($role === 'admin' || $role === 'guru') ? ('Menu Akademik · ' . ($role === 'admin' ? 'Admin' : 'Guru')) : 'Portal Siswa' ?>
      </p>
      <?php foreach ($menus as $item):
        $isActive = ($activeMenu ?? '') === $item['key'];
      ?>
        <a href="<?= e($item['href']) ?>"
           class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-all whitespace-nowrap <?= $isActive ? $item['activeClass'] : ('text-slate-200 ' . $item['hoverBg'] . ' hover:text-white') ?>">
          <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-md <?= $isActive ? 'bg-white/20 text-white' : 'bg-white/5' ?>">
            <svg class="h-3.5 w-3.5 <?= $isActive ? 'text-white' : $item['iconColor'] ?>" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <?= $item['svg'] ?>
            </svg>
          </span>
          <span class="truncate"><?= e($item['label']) ?></span>
        </a>
      <?php endforeach; ?>
    </nav>

    <div class="border-t border-white/10 p-3 space-y-2">
      <div class="rounded-lg bg-white/10 border border-white/10 px-3 py-2 text-xs">
        <p class="text-sky-200">Mode Akses</p>
        <p class="font-semibold text-white">
          <?php
            $rLabels = ['admin' => 'Admin (Kontrol Penuh)', 'guru' => 'Guru (Tambah & Edit)', 'siswa' => 'Peserta Didik'];
            echo e($rLabels[$role] ?? 'Pengguna');
          ?>
        </p>
      </div>
      <a href="logout.php" class="block w-full rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-center text-xs font-medium text-white hover:bg-rose-600/80 hover:border-rose-500 transition-colors">
        Keluar / Ganti Akun
      </a>
    </div>
  </aside>

  <script>
    function openSidebar() {
      document.getElementById('appSidebar').classList.remove('-translate-x-full');
      document.getElementById('sidebarBackdrop').classList.remove('hidden');
    }
    function closeSidebar() {
      document.getElementById('appSidebar').classList.add('-translate-x-full');
      document.getElementById('sidebarBackdrop').classList.add('hidden');
    }
  </script>

  <!-- Main Content Area -->
  <div class="flex-1 lg:pl-60 print:pl-0 flex flex-col min-w-0 bg-slate-50">
    <!-- Top Bar (Desktop & Mobile) -->
    <header class="no-print sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-6 lg:px-8">
      <div class="flex items-center gap-3 min-w-0">
        <button type="button" onclick="openSidebar()"
                class="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 lg:hidden whitespace-nowrap shrink-0"
                aria-label="Buka menu navigasi">
          <span>☰</span>
          <span>Menu</span>
        </button>
        <div class="flex items-center gap-2 text-xs text-slate-500 min-w-0">
          <span class="hidden sm:inline font-semibold text-indigo-700 truncate"><?= e($schoolProfile['nama_sekolah']) ?></span>
          <span class="hidden sm:inline text-slate-300" aria-hidden="true">/</span>
          <span class="font-semibold text-slate-900 truncate"><?= e($currentPageLabel) ?></span>
        </div>
      </div>

      <div class="flex items-center gap-3 shrink-0">
        <span class="hidden md:inline text-xs font-medium text-slate-500 whitespace-nowrap">
          TA <?= e($schoolProfile['tahun_ajaran']) ?> · Semester <?= e($schoolProfile['semester']) ?>
        </span>
        <a href="logout.php" class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition-colors whitespace-nowrap shrink-0">
          Keluar
        </a>
      </div>
    </header>

    <main class="flex-1 p-4 sm:p-6 lg:p-8 print:p-0 max-w-7xl w-full mx-auto print:max-w-none">
      <?php if ($flash): ?>
        <?php $isSuccess = $flash['type'] === 'success'; ?>
        <div class="no-print mb-5 flex items-center justify-between rounded-xl border px-4 py-3 text-sm <?= $isSuccess ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-800' ?>">
          <span><?= e($flash['message']) ?></span>
          <button type="button" onclick="this.parentElement.remove()" class="text-xs font-semibold underline ml-4">Tutup</button>
        </div>
      <?php endif; ?>
