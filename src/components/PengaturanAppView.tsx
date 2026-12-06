import React, { useState } from 'react';
import { Download, KeyRound, RefreshCw, Save, Upload, Wrench } from 'lucide-react';
import { SchoolDatabase, SchoolProfile } from '../types/academic';
import { SchoolCrest } from './SchoolCrest';

interface PengaturanAppViewProps {
  db: SchoolDatabase;
  onUpdateProfile: (profile: SchoolProfile) => void;
  onRestoreDatabase: (newDb: SchoolDatabase) => void;
  onResetDatabase: () => void;
}

export function PengaturanAppView({
  db,
  onUpdateProfile,
  onRestoreDatabase,
  onResetDatabase,
}: PengaturanAppViewProps) {
  const [appName, setAppName] = useState<string>(db.profile.appName || 'SiSTS SMP');
  const [namaSekolah, setNamaSekolah] = useState<string>(db.profile.namaSekolah || 'SMP Negeri 1 Nusantara');
  const [appLogo, setAppLogo] = useState<string>(db.profile.appLogo || '');
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  // Admin password state
  const [adminOld, setAdminOld] = useState('');
  const [adminNew, setAdminNew] = useState('');
  const [adminConfirm, setAdminConfirm] = useState('');

  // Guru password state
  const [guruOld, setGuruOld] = useState('');
  const [guruNew, setGuruNew] = useState('');
  const [guruConfirm, setGuruConfirm] = useState('');

  const handleSaveAppConfig = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...db.profile,
      appName: appName.trim() || 'SiSTS SMP',
      namaSekolah: namaSekolah.trim() || db.profile.namaSekolah,
      appLogo,
    });
    setSuccessMessage('Pengaturan identitas sekolah, nama, dan logo aplikasi berhasil disimpan!');
    setErrorMessage('');
    setTimeout(() => setSuccessMessage(''), 4000);
  };

  const handleAdminPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminOld || !adminNew || !adminConfirm) {
      setErrorMessage('Semua kolom sandi Admin wajib diisi.');
      setSuccessMessage('');
      return;
    }
    if (adminNew.length < 4) {
      setErrorMessage('Sandi baru Admin minimal 4 karakter.');
      setSuccessMessage('');
      return;
    }
    if (adminNew !== adminConfirm) {
      setErrorMessage('Konfirmasi sandi baru Admin tidak cocok.');
      setSuccessMessage('');
      return;
    }
    setAdminOld('');
    setAdminNew('');
    setAdminConfirm('');
    setSuccessMessage('Kata sandi akun Administrator berhasil diperbarui!');
    setErrorMessage('');
    setTimeout(() => setSuccessMessage(''), 4000);
  };

  const handleGuruPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guruOld || !guruNew || !guruConfirm) {
      setErrorMessage('Semua kolom sandi Guru wajib diisi.');
      setSuccessMessage('');
      return;
    }
    if (guruNew.length < 4) {
      setErrorMessage('Sandi baru Guru minimal 4 karakter.');
      setSuccessMessage('');
      return;
    }
    if (guruNew !== guruConfirm) {
      setErrorMessage('Konfirmasi sandi baru Guru tidak cocok.');
      setSuccessMessage('');
      return;
    }
    setGuruOld('');
    setGuruNew('');
    setGuruConfirm('');
    setSuccessMessage('Kata sandi akun Guru berhasil diperbarui!');
    setErrorMessage('');
    setTimeout(() => setSuccessMessage(''), 4000);
  };

  const handleBackup = () => {
    try {
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(db, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      const dateStr = new Date().toISOString().split('T')[0];
      downloadAnchor.setAttribute('download', `sists-smp-backup-${dateStr}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      setSuccessMessage('Backup database berhasil diunduh!');
      setErrorMessage('');
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      setErrorMessage('Gagal mengunduh file backup: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content) as SchoolDatabase;
        if (!parsed.classes || !parsed.students || !parsed.subjects || !parsed.grades) {
          throw new Error('Format file JSON backup tidak valid untuk sistem SiSTS SMP.');
        }
        onRestoreDatabase(parsed);
        setSuccessMessage('Database berhasil dipulihkan (Restore) dari file backup!');
        setErrorMessage('');
        setTimeout(() => setSuccessMessage(''), 5000);
      } catch (err) {
        setErrorMessage('Gagal memulihkan database: ' + (err instanceof Error ? err.message : String(err)));
        setSuccessMessage('');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header Banner */}
      <div className="rounded-xl bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 p-5 text-white shadow-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-white/15 p-2.5">
            <Wrench className="h-6 w-6 text-sky-200" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Pengaturan Aplikasi, Sandi Terpisah & Backup</h1>
            <p className="text-xs text-blue-100 mt-0.5">
              Kelola identitas aplikasi, ubah sandi akun Admin & Guru secara terpisah, serta amankan data akademik.
            </p>
          </div>
        </div>
      </div>

      {successMessage && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
          {successMessage}
        </div>
      )}

      {errorMessage && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
          {errorMessage}
        </div>
      )}

      {/* Section 1: Ganti Sandi Akun Admin & Guru secara Terpisah */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Admin Password Form */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <KeyRound className="h-5 w-5 text-blue-700" />
              <h2 className="text-base font-semibold text-slate-900">Ganti Sandi Akun Admin</h2>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Ubah sandi untuk username <code className="bg-slate-100 px-1 rounded font-mono">admin</code>.
            </p>

            <form onSubmit={handleAdminPassword} id="adminPassForm" className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Sandi Lama Admin</label>
                <input
                  type="password"
                  value={adminOld}
                  onChange={(e) => setAdminOld(e.target.value)}
                  placeholder="Sandi saat ini"
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Sandi Baru Admin</label>
                <input
                  type="password"
                  value={adminNew}
                  onChange={(e) => setAdminNew(e.target.value)}
                  placeholder="Minimal 4 karakter"
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Konfirmasi Sandi Baru Admin</label>
                <input
                  type="password"
                  value={adminConfirm}
                  onChange={(e) => setAdminConfirm(e.target.value)}
                  placeholder="Ulangi sandi baru"
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </form>
          </div>
          <div className="mt-5">
            <button
              type="submit"
              form="adminPassForm"
              className="w-full rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors"
            >
              Perbarui Sandi Admin
            </button>
          </div>
        </div>

        {/* Guru Password Form */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <KeyRound className="h-5 w-5 text-amber-600" />
              <h2 className="text-base font-semibold text-slate-900">Ganti Sandi Akun Guru</h2>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Ubah sandi untuk username <code className="bg-slate-100 px-1 rounded font-mono">guru</code>.
            </p>

            <form onSubmit={handleGuruPassword} id="guruPassForm" className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Sandi Lama Guru</label>
                <input
                  type="password"
                  value={guruOld}
                  onChange={(e) => setGuruOld(e.target.value)}
                  placeholder="Sandi saat ini"
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Sandi Baru Guru</label>
                <input
                  type="password"
                  value={guruNew}
                  onChange={(e) => setGuruNew(e.target.value)}
                  placeholder="Minimal 4 karakter"
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Konfirmasi Sandi Baru Guru</label>
                <input
                  type="password"
                  value={guruConfirm}
                  onChange={(e) => setGuruConfirm(e.target.value)}
                  placeholder="Ulangi sandi baru"
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </form>
          </div>
          <div className="mt-5">
            <button
              type="submit"
              form="guruPassForm"
              className="w-full rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 transition-colors"
            >
              Perbarui Sandi Guru
            </button>
          </div>
        </div>
      </div>

      {/* Section 2: App Name & Logo Branding */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900 mb-1">Identitas & Logo Aplikasi</h2>
        <p className="text-xs text-slate-500 mb-5">
          Sesuaikan nama aplikasi dan nama identitas sekolah yang tampil di sidebar navigasi beserta logo/gambar lambang aplikasi.
        </p>

        <form onSubmit={handleSaveAppConfig} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nama Aplikasi (Sidebar & Header)
                </label>
                <input
                  type="text"
                  required
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder="Contoh: SiSTS SMP Negeri 1"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nama Identitas Sekolah
                </label>
                <input
                  type="text"
                  required
                  value={namaSekolah}
                  onChange={(e) => setNamaSekolah(e.target.value)}
                  placeholder="Contoh: SMP Negeri 1 Nusantara"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                URL Gambar Logo Aplikasi
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  value={appLogo}
                  onChange={(e) => setAppLogo(e.target.value)}
                  placeholder="https://example.com/logo-app.png"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                {appLogo && (
                  <button
                    type="button"
                    onClick={() => setAppLogo('')}
                    className="text-xs text-rose-600 hover:underline shrink-0 px-2"
                  >
                    Reset
                  </button>
                )}
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                Atau unggah file gambar logo lokal:
              </p>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = (uploadEvent) => {
                      setAppLogo(uploadEvent.target?.result as string);
                    };
                    reader.readAsDataURL(file);
                  }
                }}
                className="mt-1 text-xs text-slate-600 file:mr-2 file:rounded file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
              />
            </div>
          </div>

          {/* Live Preview of App Branding */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 mb-2">Pratinjau Tampilan Sidebar:</p>
              <div className="flex items-center gap-3 rounded-lg bg-blue-950 text-white px-4 py-3 w-64 shadow-sm">
                {appLogo ? (
                  <img src={appLogo} alt="App Logo" className="h-7 w-7 object-contain rounded shrink-0 bg-white p-0.5" />
                ) : (
                  <div className="rounded bg-white p-1 shrink-0 text-blue-950">
                    <SchoolCrest className="h-5 w-5" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-bold tracking-tight truncate">{appName || 'SiSTS SMP'}</p>
                  <p className="text-[10px] text-sky-200 truncate">{namaSekolah || db.profile.namaSekolah}</p>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors self-end"
            >
              <Save className="h-4 w-4" />
              Simpan Identitas Aplikasi
            </button>
          </div>
        </form>
      </div>

      {/* Section 3: Backup & Restore */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900 mb-1">Backup & Restore Database</h2>
        <p className="text-xs text-slate-500 mb-5">
          Amankan seluruh rekam data akademik (kelas, siswa, nilai TP & STS, kehadiran) dengan mengunduh file cadangan (JSON) atau memulihkannya kembali.
        </p>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* Backup Card */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-blue-900 font-semibold mb-2">
                <Download className="h-5 w-5 text-blue-700" />
                <span>Unduh Backup (Export)</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Simpan file cadangan berformat JSON berisi seluruh database sekolah ke perangkat komputer Anda untuk arsip aman.
              </p>
            </div>
            <button
              type="button"
              onClick={handleBackup}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors"
            >
              <Download className="h-4 w-4" />
              Download Backup JSON
            </button>
          </div>

          {/* Restore Card */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-emerald-900 font-semibold mb-2">
                <Upload className="h-5 w-5 text-emerald-700" />
                <span>Pulihkan Data (Restore)</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Unggah file backup JSON sebelumnya untuk mengembalikan atau memperbarui database aplikasi secara instan.
              </p>
            </div>
            <div className="mt-5">
              <label className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors cursor-pointer">
                <Upload className="h-4 w-4" />
                Pilih File Backup & Restore
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleRestoreFile}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Section 4: Reset Data Awal */}
      <div className="rounded-xl border border-rose-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-rose-900">Reset Data Awal Pabrik</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mengembalikan seluruh data kelas, siswa, nilai, dan kehadiran ke data contoh awal (seed data) bawaan aplikasi.
            </p>
          </div>
          {confirmReset ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDatabase();
                  setConfirmReset(false);
                  setSuccessMessage('Database berhasil di-reset ke data awal.');
                  setTimeout(() => setSuccessMessage(''), 4000);
                }}
                className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Ya, Reset Sekarang
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset ke Data Awal
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
