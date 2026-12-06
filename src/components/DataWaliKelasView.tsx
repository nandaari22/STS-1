import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Pencil, Plus, Search, Trash2, UserCheck, X } from 'lucide-react';
import { ClassRoom, HomeroomTeacher, Subject } from '../types/academic';
import {
  cellToString,
  downloadExcelTemplate,
  getCellValue,
  normalizeClassName,
  parseJenisKelamin,
  parseStatusKepegawaian,
} from '../utils/excelImport';
import { ExcelImportModal, ParsedImportRow } from './ExcelImportModal';

interface DataWaliKelasViewProps {
  teachers: HomeroomTeacher[];
  classes: ClassRoom[];
  subjects: Subject[];
  onAddTeacher: (teacher: Omit<HomeroomTeacher, 'id'>, assignedClassId?: string) => void;
  onUpdateTeacher: (teacher: HomeroomTeacher, assignedClassId?: string) => void;
  onDeleteTeacher?: (teacherId: string) => void;
  onDeleteAllTeachers?: () => void;
  onBatchImportTeachers: (
    items: Array<{ teacher: Omit<HomeroomTeacher, 'id'>; assignedClassId?: string }>
  ) => void;
}

export function DataWaliKelasView({
  teachers,
  classes,
  subjects,
  onAddTeacher,
  onUpdateTeacher,
  onDeleteTeacher,
  onDeleteAllTeachers,
  onBatchImportTeachers,
}: DataWaliKelasViewProps) {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importNotice, setImportNotice] = useState<string>('');
  const [editingTeacher, setEditingTeacher] = useState<HomeroomTeacher | null>(null);
  const [assignedClassId, setAssignedClassId] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  const [form, setForm] = useState<Omit<HomeroomTeacher, 'id'>>({
    nip: '',
    nama: '',
    jenisKelamin: 'P',
    mataPelajaranAmpuan: subjects[0]?.nama || 'Matematika',
    telepon: '',
    email: '',
    statusKepegawaian: 'PNS',
  });

  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teachers.filter((t) => {
      const assigned = classes.find((c) => c.waliKelasId === t.id);
      return (
        !q ||
        t.nama.toLowerCase().includes(q) ||
        t.nip.toLowerCase().includes(q) ||
        t.mataPelajaranAmpuan.toLowerCase().includes(q) ||
        (assigned?.namaKelas.toLowerCase().includes(q) ?? false)
      );
    });
  }, [classes, search, teachers]);

  const openAddModal = () => {
    setEditingTeacher(null);
    setForm({
      nip: '',
      nama: '',
      jenisKelamin: 'P',
      mataPelajaranAmpuan: subjects[0]?.nama || 'Matematika',
      telepon: '',
      email: '',
      statusKepegawaian: 'PNS',
    });
    setAssignedClassId('');
    setIsModalOpen(true);
  };

  const openEditModal = (teacher: HomeroomTeacher) => {
    setEditingTeacher(teacher);
    setForm({
      nip: teacher.nip,
      nama: teacher.nama,
      jenisKelamin: teacher.jenisKelamin,
      mataPelajaranAmpuan: teacher.mataPelajaranAmpuan,
      telepon: teacher.telepon,
      email: teacher.email,
      statusKepegawaian: teacher.statusKepegawaian,
    });
    const currentClass = classes.find((c) => c.waliKelasId === teacher.id);
    setAssignedClassId(currentClass?.id || '');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama.trim()) return;
    if (editingTeacher) {
      onUpdateTeacher({ ...form, id: editingTeacher.id }, assignedClassId);
    } else {
      onAddTeacher(form, assignedClassId || undefined);
    }
    setIsModalOpen(false);
  };

  const handleDownloadTemplate = () => {
    downloadExcelTemplate(
      'Template_Data_Wali_Kelas.xlsx',
      'Data Wali Kelas',
      [
        {
          NIP: '19860412 201201 2 009',
          'Nama Guru': 'Siti Nurhaliza, S.Pd.',
          'L/P': 'P',
          'Mapel Ampuan': 'Bahasa Inggris',
          'Kelas Binaan': classes[0]?.namaKelas || 'VII-A',
          'No Telepon': '0812-3456-7890',
          Email: 'siti.nurhaliza@smpn1nusantara.sch.id',
          'Status Kepegawaian': 'PNS',
        },
      ],
      [24, 28, 8, 24, 14, 18, 32, 18]
    );
  };

  const parseTeacherRows = (
    rawRows: Array<Record<string, unknown>>
  ): Array<ParsedImportRow<{ teacher: Omit<HomeroomTeacher, 'id'>; assignedClassId?: string }>> => {
    return rawRows.map((row, idx) => {
      const rowNumber = idx + 2;
      const nip = cellToString(getCellValue(row, ['NIP', 'No Induk Pegawai']));
      const nama = cellToString(
        getCellValue(row, ['Nama Guru', 'Nama Lengkap', 'Nama Wali Kelas', 'Nama'])
      );
      const jenisKelamin = parseJenisKelamin(
        getCellValue(row, ['L/P', 'JK', 'Jenis Kelamin', 'Gender']),
        'P'
      );
      const mataPelajaranAmpuan =
        cellToString(
          getCellValue(row, ['Mapel Ampuan', 'Mata Pelajaran Ampuan', 'Mapel', 'Mata Pelajaran'])
        ) || subjects[0]?.nama || 'Matematika';
      const kelasBinaanRaw = cellToString(
        getCellValue(row, ['Kelas Binaan', 'Kelas', 'Wali Kelas'])
      );
      const telepon = cellToString(getCellValue(row, ['No Telepon', 'Telepon', 'HP', 'WA']));
      const email = cellToString(getCellValue(row, ['Email', 'Surel']));
      const statusKepegawaian = parseStatusKepegawaian(
        getCellValue(row, ['Status Kepegawaian', 'Status', 'Kepegawaian'])
      );

      const matchedClass = kelasBinaanRaw
        ? classes.find(
            (c) => normalizeClassName(c.namaKelas) === normalizeClassName(kelasBinaanRaw)
          )
        : undefined;

      const cells = {
        nip: nip || '-',
        nama: nama || '-',
        mapel: mataPelajaranAmpuan,
        kelas: matchedClass ? matchedClass.namaKelas : kelasBinaanRaw ? `${kelasBinaanRaw} (?)` : '-',
        status: statusKepegawaian,
      };

      if (!nama) {
        return {
          rowNumber,
          status: 'error',
          message: 'Kolom "Nama Guru" wajib diisi',
          cells,
        };
      }

      const cleanNip = nip.replace(/\s+/g, '').toLowerCase();
      const exists = teachers.some(
        (t) =>
          (cleanNip && t.nip.replace(/\s+/g, '').toLowerCase() === cleanNip) ||
          t.nama.trim().toLowerCase() === nama.toLowerCase()
      );

      return {
        rowNumber,
        status: exists ? 'update' : 'new',
        message:
          kelasBinaanRaw && !matchedClass
            ? `Kelas "${kelasBinaanRaw}" tidak ditemukan, penugasan dilewati`
            : undefined,
        cells,
        payload: {
          teacher: {
            nip,
            nama,
            jenisKelamin,
            mataPelajaranAmpuan,
            telepon,
            email,
            statusKepegawaian,
          },
          assignedClassId: matchedClass?.id,
        },
      };
    });
  };

  const teacherToDelete = teachers.find((t) => t.id === confirmDeleteId);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600" />
        <div className="flex flex-col gap-4 px-5 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 ring-1 ring-cyan-200/80">
              <UserCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-700">
                Master Akademik
              </p>
              <h1 className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                Data Wali Kelas
              </h1>
              <p className="mt-1 max-w-2xl text-xs sm:text-sm text-slate-600 leading-relaxed">
                Kelola daftar pendidik, NIP, mata pelajaran ampuan, kontak, serta penugasan kelas binaan.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onDeleteAllTeachers && teachers.length > 0 && (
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
              Tambah Wali Kelas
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

      {/* Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500 font-mono tabular-nums">
          Total {filteredTeachers.length} guru terdaftar
        </p>
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama guru, NIP, mapel, atau kelas..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {filteredTeachers.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">Tidak ada data wali kelas ditemukan</p>
            <p className="mt-1 text-xs text-slate-500">
              Sesuaikan kata kunci pencarian atau tambahkan guru wali kelas baru.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-blue-900 text-xs font-semibold text-white">
                  <th className="px-4 py-2.5">NIP</th>
                  <th className="px-3 py-2.5">Nama Guru & Gelar</th>
                  <th className="px-3 py-2.5">Mapel Ampuan</th>
                  <th className="px-3 py-2.5">Kelas Binaan</th>
                  <th className="px-3 py-2.5">Kontak</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTeachers.map((teacher) => {
                  const binaan = classes.filter((c) => c.waliKelasId === teacher.id);
                  return (
                    <tr key={teacher.id} className="even:bg-slate-50/70 hover:bg-blue-50/50 transition-colors">
                      <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                        {teacher.nip || '-'}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{teacher.nama}</td>
                      <td className="px-4 py-3 text-slate-700">{teacher.mataPelajaranAmpuan}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {binaan.length > 0 ? (
                          <span className="font-semibold text-blue-700">
                            {binaan.map((b) => b.namaKelas).join(', ')}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Belum ditugaskan</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <div className="font-mono tabular-nums">{teacher.telepon}</div>
                        <div className="text-slate-400">{teacher.email}</div>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-700">
                        {teacher.statusKepegawaian}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(teacher)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                            aria-label={`Edit ${teacher.nama}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          {onDeleteTeacher && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(teacher.id)}
                              className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                              aria-label={`Hapus ${teacher.nama}`}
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
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingTeacher ? 'Edit Data Wali Kelas' : 'Tambah Wali Kelas Baru'}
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
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">NIP</label>
                  <input
                    type="text"
                    placeholder="19850101 201001 1 001"
                    value={form.nip}
                    onChange={(e) => setForm({ ...form, nip: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Status Kepegawaian
                  </label>
                  <select
                    value={form.statusKepegawaian}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        statusKepegawaian: e.target.value as 'PNS' | 'PPPK' | 'GTY',
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="PNS">PNS</option>
                    <option value="PPPK">PPPK</option>
                    <option value="GTY">GTY / Honorer</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nama Lengkap & Gelar
                </label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Drs. Agus Salim, M.Pd."
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Mata Pelajaran Ampuan
                  </label>
                  <input
                    type="text"
                    required
                    value={form.mataPelajaranAmpuan}
                    onChange={(e) => setForm({ ...form, mataPelajaranAmpuan: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Tugaskan ke Kelas
                  </label>
                  <select
                    value={assignedClassId}
                    onChange={(e) => setAssignedClassId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="">-- Tidak Ditugaskan --</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        Kelas {c.namaKelas}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    No. Telepon / WA
                  </label>
                  <input
                    type="text"
                    value={form.telepon}
                    onChange={(e) => setForm({ ...form, telepon: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  {editingTeacher ? 'Simpan Perubahan' : 'Simpan Wali Kelas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {confirmDeleteId && teacherToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
            <h3 className="text-base font-semibold text-slate-900">Hapus Data Wali Kelas?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Data <span className="font-medium text-slate-900">{teacherToDelete.nama}</span> akan
              dihapus dan kelas binaannya akan dikosongkan.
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
                  if (onDeleteTeacher) onDeleteTeacher(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete All Confirmation */}
      {confirmDeleteAll && onDeleteAllTeachers && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-xl border border-rose-200 bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-rose-700">Hapus Semua Data Wali Kelas?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Seluruh <span className="font-semibold text-slate-900">{teachers.length} data wali kelas</span> akan dihapus permanen dan penugasan wali kelas pada seluruh rombongan belajar akan dikosongkan.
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
                  onDeleteAllTeachers();
                  setConfirmDeleteAll(false);
                  setImportNotice('Seluruh data wali kelas berhasil dihapus.');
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
        title="Impor Data Wali Kelas dari Excel"
        subtitle="Tambahkan atau perbarui data guru dan penugasan kelas binaan sekaligus."
        expectedColumns={[
          'NIP',
          'Nama Guru',
          'L/P',
          'Mapel Ampuan',
          'Kelas Binaan',
          'No Telepon',
          'Email',
          'Status Kepegawaian',
        ]}
        previewColumns={[
          { key: 'nip', label: 'NIP' },
          { key: 'nama', label: 'Nama Guru' },
          { key: 'mapel', label: 'Mapel Ampuan' },
          { key: 'kelas', label: 'Kelas Binaan' },
          { key: 'status', label: 'Status' },
        ]}
        onClose={() => setIsImportOpen(false)}
        onDownloadTemplate={handleDownloadTemplate}
        parseRows={parseTeacherRows}
        onConfirmImport={(items) => {
          onBatchImportTeachers(items);
          setImportNotice(`${items.length} data wali kelas berhasil diimpor dari Excel.`);
          setTimeout(() => setImportNotice(''), 5000);
        }}
      />
    </div>
  );
}
