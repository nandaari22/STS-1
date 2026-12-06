import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { ClassRoom, Student } from '../types/academic';
import {
  cellToString,
  downloadExcelTemplate,
  formatExcelDate,
  getCellValue,
  normalizeClassName,
  parseJenisKelamin,
} from '../utils/excelImport';
import { ExcelImportModal, ParsedImportRow } from './ExcelImportModal';

interface DataSiswaViewProps {
  students: Student[];
  classes: ClassRoom[];
  initialClassFilter?: string;
  onAddStudent: (student: Omit<Student, 'id'>) => void;
  onUpdateStudent: (student: Student) => void;
  onDeleteStudent?: (studentId: string) => void;
  onDeleteAllStudents?: () => void;
  onBatchImportStudents: (items: Array<Omit<Student, 'id'>>) => void;
}

export function DataSiswaView({
  students,
  classes,
  initialClassFilter = 'all',
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  onDeleteAllStudents,
  onBatchImportStudents,
}: DataSiswaViewProps) {
  const [classFilter, setClassFilter] = useState<string>(initialClassFilter);
  const [statusFilter, setStatusFilter] = useState<'all' | 'Aktif' | 'Mutasi'>('all');
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importNotice, setImportNotice] = useState<string>('');
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  const [form, setForm] = useState<Omit<Student, 'id'>>({
    nis: '',
    nisn: '',
    nama: '',
    jenisKelamin: 'L',
    tempatLahir: 'Jakarta',
    tanggalLahir: '2014-01-01',
    kelasId: classes[0]?.id || '',
    namaOrangTua: '',
    alamat: '',
    status: 'Aktif',
  });

  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c.namaKelas])), [classes]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchClass = classFilter === 'all' || s.kelasId === classFilter;
      const matchStatus = statusFilter === 'all' || s.status === statusFilter;
      const matchSearch =
        !q ||
        s.nama.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q) ||
        s.namaOrangTua.toLowerCase().includes(q);
      return matchClass && matchStatus && matchSearch;
    });
  }, [classFilter, search, statusFilter, students]);

  const openAddModal = () => {
    setEditingStudent(null);
    setForm({
      nis: '',
      nisn: '',
      nama: '',
      jenisKelamin: 'L',
      tempatLahir: 'Jakarta',
      tanggalLahir: '2014-05-10',
      kelasId: classFilter !== 'all' ? classFilter : classes[0]?.id || '',
      namaOrangTua: '',
      alamat: '',
      status: 'Aktif',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setForm({
      nis: student.nis,
      nisn: student.nisn,
      nama: student.nama,
      jenisKelamin: student.jenisKelamin,
      tempatLahir: student.tempatLahir,
      tanggalLahir: student.tanggalLahir,
      kelasId: student.kelasId,
      namaOrangTua: student.namaOrangTua,
      alamat: student.alamat,
      status: student.status,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama.trim() || !form.nis.trim()) return;
    if (editingStudent) {
      onUpdateStudent({ ...form, id: editingStudent.id });
    } else {
      onAddStudent(form);
    }
    setIsModalOpen(false);
  };

  const handleDownloadTemplate = () => {
    const sampleClass =
      classFilter !== 'all'
        ? classes.find((c) => c.id === classFilter)?.namaKelas || classes[0]?.namaKelas || 'VII-A'
        : classes[0]?.namaKelas || 'VII-A';

    downloadExcelTemplate(
      'Template_Data_Siswa.xlsx',
      'Data Siswa',
      [
        {
          NIS: '262707099',
          NISN: '0134829999',
          'Nama Lengkap': 'Contoh Siswa Pertama',
          'L/P': 'L',
          'Tempat Lahir': 'Jakarta',
          'Tanggal Lahir': '2014-05-10',
          Kelas: sampleClass,
          'Nama Orang Tua': 'Budi Santoso',
          Alamat: 'Jl. Merdeka No. 10',
          Status: 'Aktif',
        },
      ],
      [14, 14, 28, 8, 16, 15, 12, 24, 28, 10]
    );
  };

  const parseStudentRows = (
    rawRows: Array<Record<string, unknown>>
  ): Array<ParsedImportRow<Omit<Student, 'id'>>> => {
    return rawRows.map((row, idx) => {
      const rowNumber = idx + 2;
      const nis = cellToString(getCellValue(row, ['NIS', 'No Induk']));
      const nisn = cellToString(getCellValue(row, ['NISN']));
      const nama = cellToString(
        getCellValue(row, ['Nama Lengkap', 'Nama Siswa', 'Nama Peserta Didik', 'Nama'])
      );
      const jenisKelamin = parseJenisKelamin(
        getCellValue(row, ['L/P', 'JK', 'Jenis Kelamin', 'Gender'])
      );
      const tempatLahir =
        cellToString(getCellValue(row, ['Tempat Lahir', 'Kota Lahir'])) || 'Jakarta';
      const tanggalLahir = formatExcelDate(
        getCellValue(row, ['Tanggal Lahir', 'Tgl Lahir', 'DOB']),
        '2014-01-01'
      );
      const kelasRaw = cellToString(getCellValue(row, ['Kelas', 'Rombel', 'Nama Kelas']));
      const namaOrangTua =
        cellToString(getCellValue(row, ['Nama Orang Tua', 'Orang Tua', 'Nama Wali', 'Wali'])) ||
        '-';
      const alamat = cellToString(getCellValue(row, ['Alamat', 'Domisili']));
      const statusRaw = cellToString(getCellValue(row, ['Status', 'Keterangan']));
      const status: 'Aktif' | 'Mutasi' = statusRaw.toLowerCase().includes('mutasi')
        ? 'Mutasi'
        : 'Aktif';

      let matchedClass = kelasRaw
        ? classes.find((c) => normalizeClassName(c.namaKelas) === normalizeClassName(kelasRaw))
        : undefined;
      if (!kelasRaw) {
        matchedClass =
          classFilter !== 'all'
            ? classes.find((c) => c.id === classFilter) || classes[0]
            : classes[0];
      }

      const cells = {
        nis: nis || '-',
        nisn: nisn || '-',
        nama: nama || '-',
        jk: jenisKelamin,
        kelas: matchedClass?.namaKelas || kelasRaw || '-',
        ortu: namaOrangTua,
        status,
      };

      if (!nis || !nama) {
        return {
          rowNumber,
          status: 'error',
          message: !nis ? 'Kolom "NIS" wajib diisi' : 'Kolom "Nama Lengkap" wajib diisi',
          cells,
        };
      }

      if (!matchedClass) {
        return {
          rowNumber,
          status: 'error',
          message: `Kelas "${kelasRaw}" tidak ditemukan di Data Kelas`,
          cells,
        };
      }

      const exists = students.some(
        (s) =>
          s.nis.trim().toLowerCase() === nis.toLowerCase() ||
          (nisn && s.nisn.trim().toLowerCase() === nisn.toLowerCase())
      );

      return {
        rowNumber,
        status: exists ? 'update' : 'new',
        cells,
        payload: {
          nis,
          nisn: nisn || nis,
          nama,
          jenisKelamin,
          tempatLahir,
          tanggalLahir,
          kelasId: matchedClass.id,
          namaOrangTua,
          alamat,
          status,
        },
      };
    });
  };

  const studentToDelete = students.find((s) => s.id === confirmDeleteId);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500" />
        <div className="flex flex-col gap-4 px-5 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-violet-200/80">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-violet-700">
                Master Akademik
              </p>
              <h1 className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                Data Siswa
              </h1>
              <p className="mt-1 max-w-2xl text-xs sm:text-sm text-slate-600 leading-relaxed">
                Kelola biodata peserta didik, NIS/NISN, penempatan kelas, dan nama orang tua/wali.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onDeleteAllStudents && students.length > 0 && (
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
              Tambah Siswa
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

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">Semua Kelas ({students.length})</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.namaKelas}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
            {(['all', 'Aktif', 'Mutasi'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === status
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status === 'all' ? 'Semua Status' : status}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama siswa, NIS, NISN, atau wali..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {filteredStudents.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">Tidak ada data siswa yang cocok</p>
            <p className="mt-1 text-xs text-slate-500">
              Coba ubah filter kelas atau kata kunci pencarian.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-blue-900 text-xs font-semibold text-white">
                  <th className="px-4 py-2.5">NIS / NISN</th>
                  <th className="px-3 py-2.5">Nama Peserta Didik</th>
                  <th className="px-3 py-2.5">L/P</th>
                  <th className="px-3 py-2.5">Kelas</th>
                  <th className="px-3 py-2.5">Orang Tua / Wali</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student) => (
                  <tr key={student.id} className="even:bg-slate-50/70 hover:bg-blue-50/50 transition-colors">
                    <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                      <div className="font-medium text-slate-900">{student.nis}</div>
                      <div className="text-slate-400">{student.nisn}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{student.nama}</div>
                      <div className="text-xs text-slate-500">
                        {student.tempatLahir}, {student.tanggalLahir}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {student.jenisKelamin}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {classMap.get(student.kelasId) || <span className="text-amber-700">Belum ada</span>}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{student.namaOrangTua}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-medium ${
                          student.status === 'Aktif' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {student.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(student)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                          aria-label={`Edit ${student.nama}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {onDeleteStudent && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(student.id)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                            aria-label={`Hapus ${student.nama}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Add / Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingStudent ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="max-h-[75vh] overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">NIS</label>
                  <input
                    type="text"
                    required
                    value={form.nis}
                    onChange={(e) => setForm({ ...form, nis: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">NISN</label>
                  <input
                    type="text"
                    required
                    value={form.nisn}
                    onChange={(e) => setForm({ ...form, nisn: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nama Lengkap Siswa
                </label>
                <input
                  type="text"
                  required
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Jenis Kelamin
                  </label>
                  <select
                    value={form.jenisKelamin}
                    onChange={(e) =>
                      setForm({ ...form, jenisKelamin: e.target.value as 'L' | 'P' })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Kelas</label>
                  <select
                    value={form.kelasId}
                    onChange={(e) => setForm({ ...form, kelasId: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.namaKelas}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as 'Aktif' | 'Mutasi' })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Mutasi">Mutasi</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Tempat Lahir
                  </label>
                  <input
                    type="text"
                    value={form.tempatLahir}
                    onChange={(e) => setForm({ ...form, tempatLahir: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Tanggal Lahir
                  </label>
                  <input
                    type="date"
                    value={form.tanggalLahir}
                    onChange={(e) => setForm({ ...form, tanggalLahir: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nama Orang Tua / Wali
                </label>
                <input
                  type="text"
                  required
                  value={form.namaOrangTua}
                  onChange={(e) => setForm({ ...form, namaOrangTua: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Alamat</label>
                <input
                  type="text"
                  value={form.alamat}
                  onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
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
                  {editingStudent ? 'Simpan Perubahan' : 'Simpan Siswa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {confirmDeleteId && studentToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
            <h3 className="text-base font-semibold text-slate-900">Hapus Data Siswa?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Data siswa <span className="font-medium text-slate-900">{studentToDelete.nama}</span>{' '}
              beserta catatan nilai STS dan ketidakhadirannya akan dihapus.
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
                  if (onDeleteStudent) onDeleteStudent(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700"
              >
                Hapus Siswa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete All Confirmation */}
      {confirmDeleteAll && onDeleteAllStudents && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-xl border border-rose-200 bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-rose-700">Hapus Semua Data Siswa?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Seluruh <span className="font-semibold text-slate-900">{students.length} data siswa</span> beserta seluruh nilai STS dan catatan ketidakhadiran terkait akan dihapus permanen.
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
                  onDeleteAllStudents();
                  setConfirmDeleteAll(false);
                  setImportNotice('Seluruh data siswa beserta nilai STS dan ketidakhadirannya berhasil dihapus.');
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
        title="Impor Data Siswa dari Excel"
        subtitle="Tambahkan siswa baru atau perbarui biodata siswa berdasarkan NIS/NISN."
        expectedColumns={[
          'NIS',
          'NISN',
          'Nama Lengkap',
          'L/P',
          'Tempat Lahir',
          'Tanggal Lahir',
          'Kelas',
          'Nama Orang Tua',
          'Alamat',
          'Status',
        ]}
        previewColumns={[
          { key: 'nis', label: 'NIS' },
          { key: 'nisn', label: 'NISN' },
          { key: 'nama', label: 'Nama Lengkap' },
          { key: 'jk', label: 'L/P', align: 'center' },
          { key: 'kelas', label: 'Kelas' },
          { key: 'ortu', label: 'Orang Tua / Wali' },
          { key: 'status', label: 'Status' },
        ]}
        onClose={() => setIsImportOpen(false)}
        onDownloadTemplate={handleDownloadTemplate}
        parseRows={parseStudentRows}
        onConfirmImport={(items) => {
          onBatchImportStudents(items);
          setImportNotice(`${items.length} data siswa berhasil diimpor dari Excel.`);
          setTimeout(() => setImportNotice(''), 5000);
        }}
      />
    </div>
  );
}
