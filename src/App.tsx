import { useState, useMemo } from 'react';
import {
  CalendarX2,
  ClipboardCheck,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  School,
  Settings,
  UserCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { CetakRaporView } from './components/CetakRaporView';
import { DataKelasView } from './components/DataKelasView';
import { DataSiswaView } from './components/DataSiswaView';
import { DataWaliKelasView } from './components/DataWaliKelasView';
import { InputKetidakhadiranView } from './components/InputKetidakhadiranView';
import { InputNilaiView } from './components/InputNilaiView';
import { PengaturanAppView } from './components/PengaturanAppView';
import { SchoolCrest } from './components/SchoolCrest';
import { SchoolSettingsModal } from './components/SchoolSettingsModal';
import { StudentDashboard } from './components/StudentDashboard';
import { TeacherDashboard } from './components/TeacherDashboard';
import { useSchoolStore } from './hooks/useSchoolStore';
import { MenuKey, UserRole } from './types/academic';

const TEACHER_NAV: Array<{
  key: MenuKey;
  label: string;
  icon: typeof LayoutDashboard;
  activeClass: string;
  iconColor: string;
  hoverBg: string;
}> = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    activeClass: 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm',
    iconColor: 'text-sky-400',
    hoverBg: 'hover:bg-blue-500/15',
  },
  {
    key: 'data-kelas',
    label: 'Data Kelas',
    icon: School,
    activeClass: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm',
    iconColor: 'text-emerald-400',
    hoverBg: 'hover:bg-emerald-500/15',
  },
  {
    key: 'data-siswa',
    label: 'Data Siswa',
    icon: Users,
    activeClass: 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-sm',
    iconColor: 'text-violet-400',
    hoverBg: 'hover:bg-violet-500/15',
  },
  {
    key: 'data-wali-kelas',
    label: 'Data Wali Kelas',
    icon: UserCheck,
    activeClass: 'bg-gradient-to-r from-cyan-600 to-sky-600 text-white shadow-sm',
    iconColor: 'text-cyan-400',
    hoverBg: 'hover:bg-cyan-500/15',
  },
  {
    key: 'input-nilai',
    label: 'Input Data Nilai STS',
    icon: ClipboardCheck,
    activeClass: 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-sm',
    iconColor: 'text-amber-400',
    hoverBg: 'hover:bg-amber-500/15',
  },
  {
    key: 'input-ketidakhadiran',
    label: 'Input Ketidakhadiran',
    icon: CalendarX2,
    activeClass: 'bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-sm',
    iconColor: 'text-rose-400',
    hoverBg: 'hover:bg-rose-500/15',
  },
  {
    key: 'cetak-rapor',
    label: 'Cetak Rapor STS',
    icon: FileText,
    activeClass: 'bg-gradient-to-r from-indigo-600 to-blue-700 text-white shadow-sm',
    iconColor: 'text-indigo-300',
    hoverBg: 'hover:bg-indigo-500/15',
  },
  {
    key: 'pengaturan-app',
    label: 'Pengaturan & Sandi',
    icon: Wrench,
    activeClass: 'bg-gradient-to-r from-fuchsia-600 to-purple-700 text-white shadow-sm',
    iconColor: 'text-fuchsia-400',
    hoverBg: 'hover:bg-fuchsia-500/15',
  },
];

export default function App() {
  const store = useSchoolStore();
  const { db } = store;

  // Auth state
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [role, setRole] = useState<UserRole>('guru');
  const [activeStudentId, setActiveStudentId] = useState<string>(
    db.students.find((s) => s.status === 'Aktif')?.id || ''
  );

  // Login form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Student login selector state
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');

  const activeStudents = useMemo(
    () => db.students.filter((s) => s.status === 'Aktif'),
    [db.students]
  );

  const studentsInSelectedClass = useMemo(
    () => activeStudents.filter((s) => s.kelasId === selectedClassId),
    [activeStudents, selectedClassId]
  );

  const [activeMenu, setActiveMenu] = useState<MenuKey>('dashboard');
  const [studentViewTab, setStudentViewTab] = useState<'dashboard' | 'rapor'>('dashboard');

  const [contextClassId, setContextClassId] = useState<string | undefined>(undefined);
  const [contextStudentId, setContextStudentId] = useState<string | undefined>(undefined);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<'kop' | 'identitas'>('identitas');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleStaffLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const u = loginUsername.trim().toLowerCase();
    const p = loginPassword;

    if (u === 'admin' && p === 'admin123') {
      setRole('admin');
      setIsLoggedIn(true);
      setActiveMenu('dashboard');
    } else if (u === 'guru' && p === 'guru123') {
      setRole('guru');
      setIsLoggedIn(true);
      setActiveMenu('dashboard');
    } else {
      setLoginError('Username atau kata sandi salah. (Admin: admin/admin123 | Guru: guru/guru123)');
    }
  };

  const handleStudentLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!selectedStudentId) {
      setLoginError('Silakan pilih kelas dan nama siswa terlebih dahulu.');
      return;
    }
    setRole('siswa');
    setActiveStudentId(selectedStudentId);
    setIsLoggedIn(true);
    setStudentViewTab('dashboard');
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setLoginUsername('');
    setLoginPassword('');
    setSelectedClassId('');
    setSelectedStudentId('');
  };

  const handleTeacherNavigate = (
    menu: MenuKey,
    options?: { classId?: string; studentId?: string }
  ) => {
    setContextClassId(options?.classId);
    setContextStudentId(options?.studentId);
    setActiveMenu(menu);
    setMobileMenuOpen(false);
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/60 to-indigo-50 flex items-center justify-center p-4 text-slate-900">
        <div className="w-full max-w-4xl rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-blue-500 via-emerald-400 to-amber-400" />
          <div className="border-b border-slate-200 bg-gradient-to-r from-indigo-950 via-blue-900 to-teal-800 px-6 py-6 text-white">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white p-2 shadow-md ring-2 ring-white/25">
                {db.profile.appLogo ? (
                  <img
                    src={db.profile.appLogo}
                    alt={`Logo ${db.profile.appName || 'SiSTS SMP'}`}
                    className="h-full w-full object-contain rounded-xl"
                  />
                ) : (
                  <SchoolCrest className="h-full w-full" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-sky-200">{db.profile.namaSekolah}</p>
                <h1 className="mt-0.5 text-2xl font-bold tracking-tight">{db.profile.appName || 'SiSTS SMP'}</h1>
                <p className="mt-1 text-sm text-blue-100">
                  Sistem Penilaian Sumatif Tengah Semester · Tahun Pelajaran {db.profile.tahunAjaran} (Semester {db.profile.semester})
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {loginError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {loginError}
              </div>
            )}

            <div className="grid gap-6 md:grid-cols-2">
              {/* Staff Login: Admin / Guru with password */}
              <form onSubmit={handleStaffLogin} className="rounded-xl border border-blue-200/80 p-5 flex flex-col justify-between bg-gradient-to-b from-blue-50/60 to-white">
                <div>
                  <span className="inline-block text-xs font-semibold text-blue-700">Portal Pengajar &amp; Admin</span>
                  <h2 className="mt-1.5 text-lg font-bold text-slate-900">Masuk dengan Sandi</h2>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed mb-4">
                    Admin memiliki kontrol penuh (termasuk hapus data), sedangkan Guru dapat menambah dan mengedit data.
                  </p>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Username</label>
                      <input
                        type="text"
                        value={loginUsername}
                        onChange={(e) => setLoginUsername(e.target.value)}
                        placeholder="admin atau guru"
                        required
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Kata Sandi</label>
                      <input
                        type="password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500">
                    * Default: Admin (<code className="bg-slate-200 px-1 rounded">admin</code> / <code className="bg-slate-200 px-1 rounded">admin123</code>) | Guru (<code className="bg-slate-200 px-1 rounded">guru</code> / <code className="bg-slate-200 px-1 rounded">guru123</code>)
                  </p>
                </div>

                <button type="submit" className="mt-5 w-full rounded-lg bg-gradient-to-r from-blue-700 to-indigo-700 px-4 py-2.5 text-sm font-semibold text-white hover:from-blue-800 hover:to-indigo-800 transition-colors">
                  Masuk sebagai Admin / Guru
                </button>
              </form>

              {/* Student Login: Direct access via Class Level + Student Name */}
              <form onSubmit={handleStudentLogin} className="rounded-xl border border-emerald-200/80 p-5 flex flex-col justify-between bg-gradient-to-b from-emerald-50/50 to-white">
                <div>
                  <span className="inline-block text-xs font-semibold text-emerald-700">Portal Peserta Didik</span>
                  <h2 className="mt-1.5 text-lg font-bold text-slate-900">Langsung Masuk (Tanpa Sandi)</h2>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed mb-4">
                    Pilih jenjang/kelas terlebih dahulu, kemudian pilih nama siswa untuk melihat rapor.
                  </p>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">1. Pilih Jenjang / Kelas</label>
                      <select
                        value={selectedClassId}
                        onChange={(e) => {
                          setSelectedClassId(e.target.value);
                          setSelectedStudentId('');
                        }}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:border-emerald-600 focus:outline-none"
                      >
                        <option value="">-- Pilih Kelas --</option>
                        {db.classes.map((cls) => (
                          <option key={cls.id} value={cls.id}>
                            Kelas {cls.namaKelas} (Tingkat {cls.tingkat})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">2. Pilih Nama Siswa</label>
                      <select
                        value={selectedStudentId}
                        onChange={(e) => setSelectedStudentId(e.target.value)}
                        disabled={!selectedClassId}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white disabled:bg-slate-100 disabled:text-slate-400 focus:border-emerald-600 focus:outline-none"
                      >
                        <option value="">{selectedClassId ? '-- Pilih Nama Siswa --' : '-- Pilih kelas terlebih dahulu --'}</option>
                        {studentsInSelectedClass.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.nama} (NIS: {s.nis})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!selectedStudentId}
                  className="mt-5 w-full rounded-lg bg-gradient-to-r from-emerald-600 to-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:from-emerald-700 hover:to-teal-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Masuk sebagai Siswa
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currentMenuLabel =
    role !== 'siswa'
      ? TEACHER_NAV.find((n) => n.key === activeMenu)?.label || 'Dashboard'
      : studentViewTab === 'dashboard'
      ? 'Dashboard Siswa'
      : 'Rapor STS Saya';

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex text-[13px] print:block print:bg-white print:min-h-0">
      {/* Colorful Royal Indigo Sidebar (Desktop) */}
      <aside className="no-print hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-950 text-slate-100 border-r border-indigo-900/50 z-30">
        <div className="h-1 bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400 shrink-0" />
        <div className="flex h-14 items-center gap-3 border-b border-white/10 px-4">
          {db.profile.appLogo ? (
            <img src={db.profile.appLogo} alt="App Logo" className="h-8 w-8 object-contain rounded-lg shrink-0 bg-white p-0.5" />
          ) : (
            <div className="rounded-lg bg-white p-1 shrink-0 shadow-xs">
              <SchoolCrest className="h-7 w-7" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-tight text-white truncate">
              {db.profile.appName || 'SiSTS SMP'}
            </p>
            <p className="text-[11px] text-sky-200/80 truncate">{db.profile.namaSekolah}</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {role !== 'siswa' ? (
            <>
              <p className="px-3 pb-1.5 text-[11px] font-medium text-indigo-300/80">
                Menu Akademik · {role === 'admin' ? 'Admin' : 'Guru'}
              </p>
              {TEACHER_NAV.map((item) => {
                const Icon = item.icon;
                const isActive = activeMenu === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleTeacherNavigate(item.key)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-all whitespace-nowrap ${
                      isActive
                        ? item.activeClass
                        : `text-slate-200 ${item.hoverBg} hover:text-white`
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                        isActive ? 'bg-white/20 text-white' : 'bg-white/5'
                      }`}
                    >
                      <Icon
                        className={`h-3.5 w-3.5 ${
                          isActive ? 'text-white' : item.iconColor
                        }`}
                      />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </>
          ) : (
            <>
              <p className="px-3 pb-1.5 text-[11px] font-medium text-indigo-300/80">
                Portal Siswa
              </p>
              <button
                type="button"
                onClick={() => setStudentViewTab('dashboard')}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-all whitespace-nowrap ${
                  studentViewTab === 'dashboard'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                    : 'text-slate-200 hover:bg-blue-500/15 hover:text-white'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                    studentViewTab === 'dashboard' ? 'bg-white/20 text-white' : 'bg-white/5'
                  }`}
                >
                  <GraduationCap
                    className={`h-3.5 w-3.5 ${
                      studentViewTab === 'dashboard' ? 'text-white' : 'text-sky-400'
                    }`}
                  />
                </span>
                <span>Dashboard Nilai Saya</span>
              </button>
              <button
                type="button"
                onClick={() => setStudentViewTab('rapor')}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-all whitespace-nowrap ${
                  studentViewTab === 'rapor'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
                    : 'text-slate-200 hover:bg-emerald-500/15 hover:text-white'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                    studentViewTab === 'rapor' ? 'bg-white/20 text-white' : 'bg-white/5'
                  }`}
                >
                  <FileText
                    className={`h-3.5 w-3.5 ${
                      studentViewTab === 'rapor' ? 'text-white' : 'text-emerald-400'
                    }`}
                  />
                </span>
                <span>Cetak Rapor STS</span>
              </button>
            </>
          )}
        </nav>

        <div className="border-t border-white/10 p-3 space-y-2">
          {role !== 'siswa' && (
            <div className="space-y-1 pb-1">
              <button
                type="button"
                onClick={() => {
                  setSettingsInitialTab('identitas');
                  setSettingsOpen(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 hover:text-white transition-colors"
              >
                <Settings className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <span>Kepala Sekolah &amp; Rapor</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                <span>Reset Data Awal</span>
              </button>
            </div>
          )}
          <div className="rounded-lg bg-white/10 border border-white/10 px-3 py-2 text-xs">
            <p className="text-sky-200">Mode Akses</p>
            <p className="font-semibold text-white">
              {role === 'admin' ? 'Admin (Kontrol Penuh)' : role === 'guru' ? 'Guru (Tambah & Edit)' : 'Peserta Didik'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-xs font-medium text-white hover:bg-rose-600/80 hover:border-rose-500 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5 text-rose-300" />
            <span>Keluar / Ganti Akun</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative flex w-64 max-w-[80vw] flex-col bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-950 text-white z-10">
            <div className="h-1 bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400 shrink-0" />
            <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
              <div className="flex items-center gap-2.5 min-w-0">
                {db.profile.appLogo ? (
                  <img src={db.profile.appLogo} alt="App Logo" className="h-7 w-7 object-contain rounded shrink-0 bg-white p-0.5" />
                ) : (
                  <div className="rounded bg-white p-1 shrink-0">
                    <SchoolCrest className="h-7 w-7" />
                  </div>
                )}
                <span className="text-sm font-bold truncate">{db.profile.appName || 'SiSTS SMP'}</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                aria-label="Tutup menu navigasi"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
              {role !== 'siswa' ? (
                TEACHER_NAV.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeMenu === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleTeacherNavigate(item.key)}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                        isActive ? item.activeClass : `text-slate-200 ${item.hoverBg} hover:text-white`
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                          isActive ? 'bg-white/20 text-white' : 'bg-white/5'
                        }`}
                      >
                        <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-white' : item.iconColor}`} />
                      </span>
                      <span>{item.label}</span>
                    </button>
                  );
                })
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setStudentViewTab('dashboard');
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                      studentViewTab === 'dashboard'
                        ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                        : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <GraduationCap className="h-4 w-4 shrink-0 text-sky-400" />
                    <span>Dashboard Nilai Saya</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStudentViewTab('rapor');
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                      studentViewTab === 'rapor'
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white'
                        : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <FileText className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>Cetak Rapor STS</span>
                  </button>
                </>
              )}
            </nav>
            <div className="border-t border-white/10 p-3 space-y-2">
              {role !== 'siswa' && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setSettingsInitialTab('identitas');
                    setSettingsOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
                >
                  <Settings className="h-4 w-4 text-amber-400 shrink-0" />
                  <span>Kepala Sekolah &amp; Rapor</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-xs font-medium text-white hover:bg-rose-600/80"
              >
                <LogOut className="h-3.5 w-3.5 text-rose-300" />
                <span>Keluar / Ganti Akun</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-60 print:pl-0 flex flex-col min-w-0 bg-slate-50 print:block">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 lg:hidden whitespace-nowrap shrink-0"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-4 w-4" />
              <span>Menu</span>
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
              <span className="hidden sm:inline font-semibold text-indigo-700 truncate">
                {db.profile.namaSekolah}
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">{currentMenuLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-xs font-medium text-slate-500 whitespace-nowrap">
              TA {db.profile.tahunAjaran} · Semester {db.profile.semester}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition-colors whitespace-nowrap shrink-0"
            >
              Keluar
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto print:p-0 print:max-w-none">
          {role !== 'siswa' ? (
            <>
              {activeMenu === 'dashboard' && (
                <TeacherDashboard db={db} onNavigate={handleTeacherNavigate} />
              )}
              {activeMenu === 'data-kelas' && (
                <DataKelasView
                  classes={db.classes}
                  teachers={db.teachers}
                  students={db.students}
                  defaultTahunAjaran={db.profile.tahunAjaran}
                  onAddClass={store.addClass}
                  onUpdateClass={store.updateClass}
                  onDeleteClass={role === 'admin' ? store.deleteClass : undefined}
                  onDeleteAllClasses={role === 'admin' ? store.deleteAllClasses : undefined}
                  onBatchImportClasses={store.batchImportClasses}
                  onOpenClassStudents={(classId) =>
                    handleTeacherNavigate('data-siswa', { classId })
                  }
                />
              )}
              {activeMenu === 'data-siswa' && (
                <DataSiswaView
                  students={db.students}
                  classes={db.classes}
                  initialClassFilter={contextClassId}
                  onAddStudent={store.addStudent}
                  onUpdateStudent={store.updateStudent}
                  onDeleteStudent={role === 'admin' ? store.deleteStudent : undefined}
                  onDeleteAllStudents={role === 'admin' ? store.deleteAllStudents : undefined}
                  onBatchImportStudents={store.batchImportStudents}
                />
              )}
              {activeMenu === 'data-wali-kelas' && (
                <DataWaliKelasView
                  teachers={db.teachers}
                  classes={db.classes}
                  subjects={db.subjects}
                  onAddTeacher={store.addTeacher}
                  onUpdateTeacher={store.updateTeacher}
                  onDeleteTeacher={role === 'admin' ? store.deleteTeacher : undefined}
                  onDeleteAllTeachers={role === 'admin' ? store.deleteAllTeachers : undefined}
                  onBatchImportTeachers={store.batchImportTeachers}
                />
              )}
              {activeMenu === 'input-nilai' && (
                <InputNilaiView
                  classes={db.classes}
                  students={db.students}
                  subjects={db.subjects}
                  grades={db.grades}
                  initialClassId={contextClassId}
                  onBatchSaveGrades={store.batchUpdateGrades}
                />
              )}
              {activeMenu === 'input-ketidakhadiran' && (
                <InputKetidakhadiranView
                  classes={db.classes}
                  students={db.students}
                  attendance={db.attendance}
                  hariEfektif={db.profile.hariEfektif}
                  initialClassId={contextClassId}
                  onBatchSaveAttendance={store.batchUpdateAttendance}
                />
              )}
              {activeMenu === 'cetak-rapor' && (
                <CetakRaporView
                  db={db}
                  initialClassId={contextClassId}
                  initialStudentId={contextStudentId}
                  onOpenSettings={() => {
                    setSettingsInitialTab('kop');
                    setSettingsOpen(true);
                  }}
                />
              )}
              {activeMenu === 'pengaturan-app' && (
                <PengaturanAppView
                  db={db}
                  onUpdateProfile={store.updateProfile}
                  onRestoreDatabase={store.restoreDatabase}
                  onResetDatabase={store.resetDatabase}
                />
              )}
            </>
          ) : studentViewTab === 'dashboard' ? (
            <StudentDashboard
              db={db}
              selectedStudentId={activeStudentId}
              onSelectStudent={(id) => setActiveStudentId(id)}
              onOpenPrintRapor={(id) => {
                setActiveStudentId(id);
                setStudentViewTab('rapor');
              }}
            />
          ) : (
            <div className="space-y-4">
              <div className="no-print">
                <button
                  type="button"
                  onClick={() => setStudentViewTab('dashboard')}
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  ← Kembali ke Dashboard Siswa
                </button>
              </div>
              <CetakRaporView db={db} lockedStudentId={activeStudentId} />
            </div>
          )}
        </main>
      </div>

      {/* Settings Modal */}
      {settingsOpen && (
        <SchoolSettingsModal
          profile={db.profile}
          initialTab={settingsInitialTab}
          onSave={store.updateProfile}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Reset Database Confirmation Modal */}
      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-5 shadow-lg">
            <h3 className="text-base font-semibold text-slate-900">Reset Data Awal?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Seluruh perubahan kelas, siswa, nilai STS, dan ketidakhadiran akan dikembalikan ke data contoh awal.
            </p>
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="rounded-lg border border-slate-300 px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  store.resetDatabase();
                  setConfirmResetOpen(false);
                }}
                className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-rose-700"
              >
                Reset Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
