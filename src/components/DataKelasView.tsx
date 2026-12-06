import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Pencil, Plus, School, Search, Trash2, X } from 'lucide-react';
import { ClassRoom, HomeroomTeacher, Student } from '../types/academic';
import {
  cellToString,
  downloadExcelTemplate,
  getCellValue,
  normalizeClassName,
  parseTingkat,
} from '../utils/excelImport';
import { ExcelImportModal, ParsedImportRow } from './ExcelImportModal';

interface DataKelasViewProps {
  classes: ClassRoom[];
  teachers: HomeroomTeacher[];
  students: Student[];
  defaultTahunAjaran: string;
  onAddClass: (cls: Omit<ClassRoom, 'id'>) => void;
  onUpdateClass: (cls: ClassRoom) => void;
  onDeleteClass?: (classId: string) => void;
  onDeleteAllClasses?: () => void;
  onBatchImportClasses: (items: Array<Omit<ClassRoom, 'id'>>) => void;
  onOpenClassStudents: (classId: string) => void;
}

export function DataKelasView({
  classes,
  teachers,
  students,
  defaultTahunAjaran,
  onAddClass,
  onUpdateClass,
  onDeleteClass,
  onDeleteAllClasses,
  onBatchImportClasses,
  onOpenClassStudents,
}: DataKelasViewProps) {
  const [search, setSearch] = useState('');
  const [tingkatFilter, setTingkatFilter] = useState<'all' | 7 | 8 | 9>('all');
  const [editingClass, setEditingClass] = useState<ClassRoom | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importNotice, setImportNotice] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  const [form, setForm] = useState<Omit<ClassRoom, 'id'>>({
    namaKelas: '',
    tingkat: 7,
    waliKelasId: '',
    ruang: '',
    kapasitas: 32,
    tahunAjaran: defaultTahunAjaran,
  });

  const filteredClasses = useMemo(() => {
    return classes.filter((cls) => {
      const matchTingkat = tingkatFilter === 'all' || cls.tingkat === tingkatFilter;
      const wali = teachers.find((t) => t.id === cls.waliKelasId);
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        cls.namaKelas.toLowerCase().includes(q) ||
        cls.ruang.toLowerCase().includes(q) ||
        (wali?.nama.toLowerCase().includes(q) ?? false);
      return matchTingkat && matchSearch;
    });
  }, [classes, search, teachers, tingkatFilter]);

  const openAddModal = () => {
    setEditingClass(null);
    setForm({
      namaKelas: '',
      tingkat: 7,
      waliKelasId: teachers[0]?.id || '',
      ruang: '',
      kapasitas: 32,
      tahunAjaran: defaultTahunAjaran,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (cls: ClassRoom) => {
    setEditingClass(cls);
    setForm({
      namaKelas: cls.namaKelas,
      tingkat: cls.tingkat,
      waliKelasId: cls.waliKelasId,
      ruang: cls.ruang,
      kapasitas: cls.kapasitas,
      tahunAjaran: cls.tahunAjaran,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.namaKelas.trim()) return;
    if (editingClass) {
      onUpdateClass({ ...form, id: editingClass.id });
    } else {
      onAddClass(form);
    }
    setIsModalOpen(false);
  };

  const handleDownloadTemplate = () => {
    downloadExcelTemplate(
      'Template_Data_Kelas.xlsx',
      'Data Kelas',
      [
        {
          'Nama Kelas': 'VII-C',
          Tingkat: 7,
          Ruang: 'R.103',
          Kapasitas: 32,
          'Tahun Ajaran': defaultTahunAjaran,
          'Wali Kelas': teachers[0]?.nama || 'Nama Guru Wali Kelas',
        },
        {
          'Nama Kelas': 'VIII-C',
          Tingkat: 8,
          Ruang: 'R.203',
          Kapasitas: 32,
          'Tahun Ajaran': defaultTahunAjaran,
          'Wali Kelas': '',
        },
      ],
      [16, 12, 12, 12, 16, 30]
    );
  };

  const parseClassRows = (
    rawRows: Array<Record<string, unknown>>
  ): Array<ParsedImportRow<Omit<ClassRoom, 'id'>>> => {
    return rawRows.map((row, idx) => {
      const rowNumber = idx + 2;
      const namaKelas = cellToString(getCellValue(row, ['Nama Kelas', 'Kelas', 'Rombel']));
      const tingkatRaw = getCellValue(row, ['Tingkat', 'Jenjang', 'Level']);
      let tingkat = parseTingkat(tingkatRaw);
      if (!tingkat && namaKelas) {
        const upper = namaKelas.toUpperCase();
        if (upper.startsWith('IX') || upper.startsWith('9')) tingkat = 9;
        else if (upper.startsWith('VIII') || upper.startsWith('8')) tingkat = 8;
        else if (upper.startsWith('VII') || upper.startsWith('7')) tingkat = 7;
      }
      const ruang = cellToString(getCellValue(row, ['Ruang', 'Ruangan', 'Kode Ruang']));
      const kapasitasRaw = Number(getCellValue(row, ['Kapasitas', 'Daya Tampung', 'Kuota']));
      const kapasitas =
        !Number.isNaN(kapasitasRaw) && kapasitasRaw > 0
          ? Math.min(60, Math.max(10, Math.round(kapasitasRaw)))
          : 32;
      const tahunAjaran =
        cellToString(getCellValue(row, ['Tahun Ajaran', 'TA', 'Tahun'])) || defaultTahunAjaran;
      const waliRaw = cellToString(getCellValue(row, ['Wali Kelas', 'Nama Wali', 'NIP Wali']));

      let waliKelasId = '';
      let waliLabel = '-';
      if (waliRaw) {
        const normWali = waliRaw.toLowerCase();
        const cleanNip = normWali.replace(/\s+/g, '');
        const matchedTeacher = teachers.find(
          (t) =>
            t.nama.toLowerCase() === normWali ||
            t.nama.toLowerCase().includes(normWali) ||
            (cleanNip && t.nip.replace(/\s+/g, '').toLowerCase() === cleanNip)
        );
        if (matchedTeacher) {
          waliKelasId = matchedTeacher.id;
          waliLabel = matchedTeacher.nama;
        } else {
          waliLabel = `${waliRaw} (tidak ditemukan)`;
        }
      }

      const cells = {
        namaKelas,
        tingkat: tingkat ? `Tingkat ${tingkat}` : cellToString(tingkatRaw) || '-',
        ruang: ruang || '-',
        kapasitas: String(kapasitas),
        tahunAjaran,
        wali: waliLabel,
      };

      if (!namaKelas) {
        return {
          rowNumber,
          status: 'error',
          message: 'Kolom "Nama Kelas" wajib diisi',
          cells,
        };
      }
      if (!tingkat) {
        return {
          rowNumber,
          status: 'error',
          message: 'Tingkat harus 7, 8, atau 9 (VII, VIII, IX)',
          cells,
        };
      }

      const exists = classes.some(
        (c) => normalizeClassName(c.namaKelas) === normalizeClassName(namaKelas)
      );

      return {
        rowNumber,
        status: exists ? 'update' : 'new',
        message: waliRaw && !waliKelasId ? 'Wali kelas tidak cocok, dibiarkan kosong' : undefined,
        cells,
        payload: {
          namaKelas,
          tingkat,
          waliKelasId,
          ruang,
          kapasitas,
          tahunAjaran,
        },
      };
    });
  };

  const classToDelete = classes.find((c) => c.id === confirmDeleteId);
  const studentsInDeleteClass = students.filter((s) => s.kelasId === confirmDeleteId).length;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />
        <div className="flex flex-col gap-4 px-5 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80">
              <School className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                Master Akademik
              </p>
              <h1 className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                Data Kelas SMP
              </h1>
              <p className="mt-1 max-w-2xl text-xs sm:text-sm text-slate-600 leading-relaxed">
                Kelola rombongan belajar tingkat VII, VIII, dan IX beserta ruang kelas dan wali kelas penanggung jawab.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onDeleteAllClasses && classes.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmDeleteAll(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs sm:text-sm font-medium text-rose-700 hover:bg-rose-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-4 w-4" />
                Hapus Semua Data
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsImportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs sm:text-sm font-medium text-emerald-800 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Impor Excel
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Tambah Kelas
            </button>
          </div>
        </div>
      </div>

      {importNotice && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{importNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setImportNotice('')}
            className="text-xs font-medium underline hover:text-emerald-950"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 self-start">
          {(['all', 7, 8, 9] as const).map((level) => (
            <button
              key={String(level)}
              type="button"
              onClick={() => setTingkatFilter(level)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tingkatFilter === level
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {level === 'all' ? 'Semua Tingkat' : `Kelas ${level === 7 ? 'VII' : level === 8 ? 'VIII' : 'IX'}`}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kelas, ruang, atau wali kelas..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {filteredClasses.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">Tidak ada kelas yang ditemukan</p>
            <p className="mt-1 text-xs text-slate-500">
              Ubah filter pencarian atau tambahkan rombongan belajar baru.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-blue-900 text-xs font-semibold text-white">
                  <th className="px-4 py-2.5">Nama Kelas</th>
                  <th className="px-3 py-2.5">Tingkat</th>
                  <th className="px-3 py-2.5">Ruang</th>
                  <th className="px-3 py-2.5">Wali Kelas</th>
                  <th className="px-3 py-2.5 text-right">Siswa Aktif</th>
                  <th className="px-3 py-2.5 text-right">Kapasitas</th>
                  <th className="px-3 py-2.5">Tahun Ajaran</th>
                  <th className="px-4 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredClasses.map((cls) => {
                  const wali = teachers.find((t) => t.id === cls.waliKelasId);
                  const count = students.filter(
                    (s) => s.kelasId === cls.id && s.status === 'Aktif'
                  ).length;

                  return (
                    <tr key={cls.id} className="even:bg-slate-50/70 hover:bg-blue-50/50 transition-colors">
                      <td className="px-5 py-3 font-semibold text-slate-900 whitespace-nowrap">
                        {cls.namaKelas}
                      </td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                        Tingkat {cls.tingkat === 7 ? 'VII' : cls.tingkat === 8 ? 'VIII' : 'IX'}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600">
                        {cls.ruang || '-'}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {wali ? wali.nama : <span className="text-amber-700">Belum ditetapkan</span>}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-slate-900">
                        <button
                          type="button"
                          onClick={() => onOpenClassStudents(cls.id)}
                          className="text-blue-700 hover:underline"
                          title="Lihat daftar siswa kelas ini"
                        >
                          {count} siswa
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                        {cls.kapasitas}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600">
                        {cls.tahunAjaran}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(cls)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                            aria-label={`Edit kelas ${cls.namaKelas}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          {onDeleteClass && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(cls.id)}
                              className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                              aria-label={`Hapus kelas ${cls.namaKelas}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingClass ? `Edit Kelas ${editingClass.namaKelas}` : 'Tambah Kelas Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Nama Kelas
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Misal: VII-C"
                    value={form.namaKelas}
                    onChange={(e) => setForm({ ...form, namaKelas: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Tingkat</label>
                  <select
                    value={form.tingkat}
                    onChange={(e) =>
                      setForm({ ...form, tingkat: Number(e.target.value) as 7 | 8 | 9 })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value={7}>Kelas VII</option>
                    <option value={8}>Kelas VIII</option>
                    <option value={9}>Kelas IX</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Wali Kelas</label>
                <select
                  value={form.waliKelasId}
                  onChange={(e) => setForm({ ...form, waliKelasId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  <option value="">-- Belum Ditetapkan --</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nama} ({t.mataPelajaranAmpuan})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Ruang</label>
                  <input
                    type="text"
                    placeholder="R.103"
                    value={form.ruang}
                    onChange={(e) => setForm({ ...form, ruang: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Kapasitas</label>
                  <input
                    type="number"
                    min={10}
                    max={48}
                    required
                    value={form.kapasitas}
                    onChange={(e) => setForm({ ...form, kapasitas: Number(e.target.value) || 32 })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Tahun Ajaran
                  </label>
                  <input
                    type="text"
                    required
                    value={form.tahunAjaran}
                    onChange={(e) => setForm({ ...form, tahunAjaran: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  {editingClass ? 'Simpan Perubahan' : 'Tambah Kelas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && classToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
            <h3 className="text-base font-semibold text-slate-900">
              Hapus Kelas {classToDelete.namaKelas}?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              {studentsInDeleteClass > 0
                ? `Terdapat ${studentsInDeleteClass} siswa di kelas ini. Pindahkan siswa terlebih dahulu atau data kelas pada siswa terkait perlu diperbarui.`
                : 'Data rombongan belajar ini akan dihapus permanen dari daftar kelas.'}
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteClass) onDeleteClass(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700"
              >
                Hapus Kelas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete All Confirmation Modal */}
      {confirmDeleteAll && onDeleteAllClasses && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-xl border border-rose-200 bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-rose-700">
              Hapus Semua Data Kelas?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Seluruh <span className="font-semibold text-slate-900">{classes.length} data kelas</span> akan dihapus permanen. Data siswa tetap tersimpan dengan penempatan kelas dikosongkan.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteAll(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteAllClasses();
                  setConfirmDeleteAll(false);
                  setImportNotice('Seluruh data kelas berhasil dihapus.');
                  setTimeout(() => setImportNotice(''), 5000);
                }}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700"
              >
                Ya, Hapus Semua
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Excel Import Modal */}
      <ExcelImportModal
        isOpen={isImportOpen}
        title="Impor Data Kelas dari Excel"
        subtitle="Tambahkan atau perbarui daftar rombongan belajar sekaligus dari file Excel."
        expectedColumns={['Nama Kelas', 'Tingkat', 'Ruang', 'Kapasitas', 'Tahun Ajaran', 'Wali Kelas']}
        previewColumns={[
          { key: 'namaKelas', label: 'Nama Kelas' },
          { key: 'tingkat', label: 'Tingkat' },
          { key: 'ruang', label: 'Ruang' },
          { key: 'kapasitas', label: 'Kapasitas', align: 'right' },
          { key: 'tahunAjaran', label: 'Tahun Ajaran' },
          { key: 'wali', label: 'Wali Kelas' },
        ]}
        onClose={() => setIsImportOpen(false)}
        onDownloadTemplate={handleDownloadTemplate}
        parseRows={parseClassRows}
        onConfirmImport={(items) => {
          onBatchImportClasses(items);
          setImportNotice(`${items.length} data kelas berhasil diimpor dari Excel.`);
          setTimeout(() => setImportNotice(''), 5000);
        }}
      />
    </div>
  );
}
