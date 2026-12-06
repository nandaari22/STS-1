import { useEffect, useMemo, useState } from 'react';
import { Check, CheckCircle2, ClipboardCheck, FileSpreadsheet } from 'lucide-react';
import { generateDefaultDescription, getPredicate } from '../data/seedData';
import { ClassRoom, StsGrade, Student, Subject } from '../types/academic';
import {
  cellToString,
  downloadExcelTemplate,
  getCellValue,
  parseScoreCell,
} from '../utils/excelImport';
import { ExcelImportModal, ParsedImportRow } from './ExcelImportModal';

interface InputNilaiViewProps {
  classes: ClassRoom[];
  students: Student[];
  subjects: Subject[];
  grades: Record<string, StsGrade>;
  initialClassId?: string;
  onBatchSaveGrades: (
    entries: Array<{
      studentId: string;
      subjectId: string;
      tp1: number | null;
      tp2: number | null;
      tp3: number | null;
      nilai: number | null;
      deskripsi?: string;
    }>
  ) => void;
}

interface DraftRow {
  tp1Str: string;
  tp2Str: string;
  tp3Str: string;
  nilaiStr: string;
  deskripsi: string;
}

export function InputNilaiView({
  classes,
  students,
  subjects,
  grades,
  initialClassId,
  onBatchSaveGrades,
}: InputNilaiViewProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>(
    initialClassId || classes[0]?.id || ''
  );
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(subjects[0]?.id || '');
  const [subTab, setSubTab] = useState<'input' | 'status'>('input');
  const [drafts, setDrafts] = useState<Record<string, DraftRow>>({});
  const [savedNotice, setSavedNotice] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importNotice, setImportNotice] = useState('');

  const selectedSubject = useMemo(
    () => subjects.find((s) => s.id === selectedSubjectId) || subjects[0],
    [selectedSubjectId, subjects]
  );

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.kelasId === selectedClassId && s.status === 'Aktif')
        .sort((a, b) => a.nama.localeCompare(b.nama)),
    [selectedClassId, students]
  );

  useEffect(() => {
    const next: Record<string, DraftRow> = {};
    classStudents.forEach((student) => {
      if (!selectedSubject) return;
      const key = `${student.id}__${selectedSubject.id}`;
      const existing = grades[key];
      next[student.id] = {
        tp1Str: existing && existing.tp1 !== null && existing.tp1 !== undefined ? String(existing.tp1) : '',
        tp2Str: existing && existing.tp2 !== null && existing.tp2 !== undefined ? String(existing.tp2) : '',
        tp3Str: existing && existing.tp3 !== null && existing.tp3 !== undefined ? String(existing.tp3) : '',
        nilaiStr: existing && existing.nilai !== null && existing.nilai !== undefined ? String(existing.nilai) : '',
        deskripsi: existing?.deskripsi || '',
      };
    });
    setDrafts(next);
    setSavedNotice(false);
  }, [classStudents, grades, selectedSubject]);

  const hasUnsavedChanges = useMemo(() => {
    if (!selectedSubject) return false;
    return classStudents.some((student) => {
      const draft = drafts[student.id];
      if (!draft) return false;
      const existing = grades[`${student.id}__${selectedSubject.id}`];
      const savedTp1 =
        existing && existing.tp1 !== null && existing.tp1 !== undefined ? String(existing.tp1) : '';
      const savedTp2 =
        existing && existing.tp2 !== null && existing.tp2 !== undefined ? String(existing.tp2) : '';
      const savedTp3 =
        existing && existing.tp3 !== null && existing.tp3 !== undefined ? String(existing.tp3) : '';
      const savedNilai =
        existing && existing.nilai !== null && existing.nilai !== undefined
          ? String(existing.nilai)
          : '';
      return (
        draft.tp1Str !== savedTp1 ||
        draft.tp2Str !== savedTp2 ||
        draft.tp3Str !== savedTp3 ||
        draft.nilaiStr !== savedNilai
      );
    });
  }, [classStudents, drafts, grades, selectedSubject]);

  const stats = useMemo(() => {
    if (!selectedSubject) return { avg: '0.0', filled: 0, passed: 0, max: '-', min: '-' };
    let sum = 0;
    let filled = 0;
    let passed = 0;
    let maxVal = -1;
    let minVal = 101;

    classStudents.forEach((s) => {
      const valStr = drafts[s.id]?.nilaiStr ?? '';
      if (valStr !== '') {
        const num = Number(valStr);
        if (!Number.isNaN(num)) {
          filled += 1;
          sum += num;
          if (num >= selectedSubject.kktp) passed += 1;
          if (num > maxVal) maxVal = num;
          if (num < minVal) minVal = num;
        }
      }
    });

    return {
      avg: filled > 0 ? (sum / filled).toFixed(1) : '0.0',
      filled,
      passed,
      max: filled > 0 ? String(maxVal) : '-',
      min: filled > 0 ? String(minVal) : '-',
    };
  }, [classStudents, drafts, selectedSubject]);

  const mapelStatusRows = useMemo(() => {
    const totalSiswa = classStudents.length;
    return subjects.map((sub) => {
      let terisi = 0;
      classStudents.forEach((s) => {
        const g = grades[`${s.id}__${sub.id}`];
        if (g && g.nilai !== null && g.nilai !== undefined) {
          terisi += 1;
        }
      });
      const isComplete = totalSiswa > 0 && terisi === totalSiswa;
      return {
        subject: sub,
        totalSiswa,
        terisi,
        status: isComplete ? ('hijau' as const) : ('kuning' as const),
      };
    });
  }, [classStudents, grades, subjects]);

  const handleFieldChange = (
    studentId: string,
    field: 'tp1Str' | 'tp2Str' | 'tp3Str' | 'nilaiStr',
    raw: string
  ) => {
    if (raw === '') {
      setDrafts((prev) => ({
        ...prev,
        [studentId]: {
          ...prev[studentId],
          [field]: '',
          ...(field === 'nilaiStr' ? { deskripsi: '' } : {}),
        },
      }));
      setSavedNotice(false);
      return;
    }
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(0, Math.min(100, Math.round(parsed)));

    setDrafts((prev) => {
      const cur = prev[studentId] || {
        tp1Str: '',
        tp2Str: '',
        tp3Str: '',
        nilaiStr: '',
        deskripsi: '',
      };
      const updatedDeskripsi =
        field === 'nilaiStr' && selectedSubject
          ? generateDefaultDescription(selectedSubject.nama, clamped, selectedSubject.kktp)
          : cur.deskripsi;

      return {
        ...prev,
        [studentId]: {
          ...cur,
          [field]: String(clamped),
          deskripsi: updatedDeskripsi,
        },
      };
    });
    setSavedNotice(false);
  };

  const parseDraftNum = (val?: string): number | null => {
    if (!val || val.trim() === '') return null;
    const n = Number(val);
    return Number.isNaN(n) ? null : n;
  };

  const handleSaveAll = () => {
    if (!selectedSubject) return;
    const entries = classStudents.map((student) => {
      const row = drafts[student.id];
      return {
        studentId: student.id,
        subjectId: selectedSubject.id,
        tp1: parseDraftNum(row?.tp1Str),
        tp2: parseDraftNum(row?.tp2Str),
        tp3: parseDraftNum(row?.tp3Str),
        nilai: parseDraftNum(row?.nilaiStr),
        deskripsi: row?.deskripsi ?? '',
      };
    });
    onBatchSaveGrades(entries);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId),
    [classes, selectedClassId]
  );

  const normalizeSubjectText = (val: string): string =>
    val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();

  const subjectMatches = (kodeVal: string, mapelVal: string, subject: Subject): boolean => {
    const normKode = normalizeSubjectText(kodeVal);
    const normMapel = normalizeSubjectText(mapelVal);
    const targetKode = normalizeSubjectText(subject.kode);
    const targetNama = normalizeSubjectText(subject.nama);
    const targetNamaShort = normalizeSubjectText(subject.nama.replace(/\(.*?\)/g, ''));

    const kodeOk = !normKode || normKode === targetKode;
    const mapelOk =
      !normMapel ||
      normMapel === targetNama ||
      normMapel === targetNamaShort ||
      normMapel === targetKode;

    return (Boolean(normKode) || Boolean(normMapel)) && kodeOk && mapelOk;
  };

  const sheetMatchesSubject = (sheetName: string, subject: Subject): boolean => {
    const normSheet = normalizeSubjectText(sheetName);
    if (!normSheet) return false;
    const targetKode = normalizeSubjectText(subject.kode);
    const targetNama = normalizeSubjectText(subject.nama);
    const targetNamaShort = normalizeSubjectText(subject.nama.replace(/\(.*?\)/g, ''));
    return (
      normSheet === targetKode ||
      normSheet === normalizeSubjectText(`Nilai ${subject.kode}`) ||
      normSheet === targetNama ||
      normSheet === targetNamaShort ||
      normSheet === normalizeSubjectText(`Nilai ${subject.nama}`)
    );
  };

  const handleDownloadTemplate = () => {
    if (!selectedSubject) return;
    const rows =
      classStudents.length > 0
        ? classStudents.map((s, idx) => {
            const d = drafts[s.id];
            return {
              No: idx + 1,
              NIS: s.nis,
              'Nama Siswa': s.nama,
              'Kode Mapel': selectedSubject.kode,
              'Mata Pelajaran': selectedSubject.nama,
              'TP 1': d?.tp1Str !== '' ? Number(d?.tp1Str) : '',
              'TP 2': d?.tp2Str !== '' ? Number(d?.tp2Str) : '',
              'TP 3': d?.tp3Str !== '' ? Number(d?.tp3Str) : '',
              STS: d?.nilaiStr !== '' ? Number(d?.nilaiStr) : '',
            };
          })
        : [
            {
              No: 1,
              NIS: '262707001',
              'Nama Siswa': 'Contoh Siswa',
              'Kode Mapel': selectedSubject.kode,
              'Mata Pelajaran': selectedSubject.nama,
              'TP 1': 85,
              'TP 2': 88,
              'TP 3': 86,
              STS: 87,
            },
          ];

    const classNameSafe = (selectedClass?.namaKelas || 'Kelas').replace(/[^a-zA-Z0-9_-]/g, '_');
    const subjectCodeSafe = selectedSubject.kode.replace(/[^a-zA-Z0-9_-]/g, '_');
    downloadExcelTemplate(
      `Template_Nilai_STS_${classNameSafe}_${subjectCodeSafe}.xlsx`,
      `Nilai ${selectedSubject.kode}`,
      rows,
      [6, 14, 30, 12, 34, 10, 10, 10, 10]
    );
  };

  type GradeImportPayload = {
    studentId: string;
    subjectId: string;
    tp1: number | null;
    tp2: number | null;
    tp3: number | null;
    nilai: number | null;
  };

  const validateGradeWorkbook = (
    rawRows: Array<Record<string, unknown>>,
    sheetName: string
  ): string | null => {
    if (!selectedSubject) {
      return 'Pilih mata pelajaran terlebih dahulu sebelum mengimpor nilai.';
    }

    let hasAnyRowSubject = false;

    for (let idx = 0; idx < rawRows.length; idx += 1) {
      const row = rawRows[idx];
      const kodeVal = cellToString(
        getCellValue(row, ['Kode Mapel', 'Kode Mata Pelajaran', 'Kode'])
      );
      const mapelVal = cellToString(
        getCellValue(row, ['Mata Pelajaran', 'Mapel', 'Nama Mapel', 'Nama Mata Pelajaran'])
      );

      if (kodeVal || mapelVal) {
        hasAnyRowSubject = true;
        if (!subjectMatches(kodeVal, mapelVal, selectedSubject)) {
          const detectedSubject = subjects.find((s) => subjectMatches(kodeVal, mapelVal, s));
          const detectedLabel = detectedSubject
            ? `${detectedSubject.nama} (${detectedSubject.kode})`
            : [mapelVal, kodeVal].filter(Boolean).join(' / ');
          return `Impor ditolak! Baris ke-${idx + 2} adalah nilai untuk mata pelajaran "${detectedLabel}", sedangkan mata pelajaran yang dipilih saat ini adalah "${selectedSubject.nama} (${selectedSubject.kode})".`;
        }
      }
    }

    if (!hasAnyRowSubject) {
      const otherSheetSubject = subjects.find(
        (s) => s.id !== selectedSubject.id && sheetMatchesSubject(sheetName, s)
      );
      if (otherSheetSubject) {
        return `Impor ditolak! Sheet "${sheetName}" ditujukan untuk mata pelajaran "${otherSheetSubject.nama} (${otherSheetSubject.kode})", bukan "${selectedSubject.nama} (${selectedSubject.kode})".`;
      }
      if (!sheetMatchesSubject(sheetName, selectedSubject)) {
        return `Impor ditolak! File Excel tidak mencantumkan kolom "Kode Mapel" atau "Mata Pelajaran" yang sesuai dengan "${selectedSubject.nama} (${selectedSubject.kode})". Gunakan template Excel untuk mata pelajaran ini agar validasi sesuai.`;
      }
    }

    return null;
  };

  const parseGradeRows = (
    rawRows: Array<Record<string, unknown>>
  ): Array<ParsedImportRow<GradeImportPayload>> => {
    if (!selectedSubject) return [];
    return rawRows.map((row, idx) => {
      const rowNumber = idx + 2;
      const nis = cellToString(getCellValue(row, ['NIS', 'No Induk']));
      const nisn = cellToString(getCellValue(row, ['NISN']));
      const nama = cellToString(
        getCellValue(row, ['Nama Siswa', 'Nama Lengkap', 'Nama Peserta Didik', 'Nama'])
      );
      const kodeVal = cellToString(
        getCellValue(row, ['Kode Mapel', 'Kode Mata Pelajaran', 'Kode'])
      );
      const mapelVal = cellToString(
        getCellValue(row, ['Mata Pelajaran', 'Mapel', 'Nama Mapel', 'Nama Mata Pelajaran'])
      );

      const tp1Parsed = parseScoreCell(getCellValue(row, ['TP 1', 'TP1', 'Nilai TP 1']));
      const tp2Parsed = parseScoreCell(getCellValue(row, ['TP 2', 'TP2', 'Nilai TP 2']));
      const tp3Parsed = parseScoreCell(getCellValue(row, ['TP 3', 'TP3', 'Nilai TP 3']));
      const stsParsed = parseScoreCell(
        getCellValue(row, ['STS', 'Nilai STS', 'Nilai', 'Sumatif Tengah Semester'])
      );

      const student = classStudents.find(
        (s) =>
          (nis && s.nis.trim().toLowerCase() === nis.toLowerCase()) ||
          (nisn && s.nisn.trim().toLowerCase() === nisn.toLowerCase()) ||
          (nama && s.nama.trim().toLowerCase() === nama.toLowerCase())
      );

      const cells = {
        nis: student?.nis || nis || '-',
        nama: student?.nama || nama || '-',
        mapel: kodeVal || mapelVal || selectedSubject.kode,
        tp1: tp1Parsed.value !== null ? String(tp1Parsed.value) : '-',
        tp2: tp2Parsed.value !== null ? String(tp2Parsed.value) : '-',
        tp3: tp3Parsed.value !== null ? String(tp3Parsed.value) : '-',
        sts: stsParsed.value !== null ? String(stsParsed.value) : '-',
      };

      if (!student) {
        return {
          rowNumber,
          status: 'error',
          message: `Siswa "${nama || nis || '-'}" tidak ditemukan di Kelas ${selectedClass?.namaKelas || ''}`,
          cells,
        };
      }

      const firstScoreError =
        tp1Parsed.error || tp2Parsed.error || tp3Parsed.error || stsParsed.error;
      if (firstScoreError) {
        return {
          rowNumber,
          status: 'error',
          message: firstScoreError,
          cells,
        };
      }

      const existing = grades[`${student.id}__${selectedSubject.id}`];
      const hasExisting =
        existing &&
        (existing.nilai !== null ||
          existing.tp1 !== null ||
          existing.tp2 !== null ||
          existing.tp3 !== null);

      return {
        rowNumber,
        status: hasExisting ? 'update' : 'new',
        cells,
        payload: {
          studentId: student.id,
          subjectId: selectedSubject.id,
          tp1: tp1Parsed.value,
          tp2: tp2Parsed.value,
          tp3: tp3Parsed.value,
          nilai: stsParsed.value,
        },
      };
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500" />
        <div className="flex flex-col gap-4 px-5 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/80">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                Penilaian Akademik
              </p>
              <h1 className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                Input Data Nilai STS
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-slate-600">
                Jumlah Siswa Aktif di Kelas Terpilih:{' '}
                <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 font-mono text-xs font-semibold text-amber-800 ring-1 ring-amber-200/70">
                  {classStudents.length} siswa
                </span>
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 self-start lg:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setSubTab('input')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'input'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Input Nilai
            </button>
            <button
              type="button"
              onClick={() => setSubTab('status')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'status'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Status Data Mapel
            </button>
          </div>
        </div>
      </div>

      {/* Selector Bar */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Kelas ({classStudents.length} Siswa)</label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              {classes.map((c) => {
                const count = students.filter((s) => s.kelasId === c.id && s.status === 'Aktif').length;
                return (
                  <option key={c.id} value={c.id}>
                    Kelas {c.namaKelas} ({count} Siswa)
                  </option>
                );
              })}
            </select>
          </div>

          {subTab === 'input' && selectedSubject && (
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Mata Pelajaran
              </label>
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none max-w-xs"
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.nama}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {subTab === 'input' && (
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <div>
              STS Terisi:{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {stats.filled}/{classStudents.length}
              </span>
            </div>
            <span aria-hidden="true">·</span>
            <div>
              Rata-rata STS:{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {stats.avg}
              </span>
            </div>
          </div>
        )}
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

      {subTab === 'status' ? (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-3.5 bg-slate-50/50">
            <h3 className="text-sm font-semibold text-slate-900">Status Pengisian Nilai per Mata Pelajaran</h3>
            <p className="text-xs text-slate-600 mt-0.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500 mr-1" /> <strong className="text-emerald-800">Hijau</strong>: Sudah terkirim semua (100% lengkap) · <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-400 mr-1 ml-2" /> <strong className="text-amber-800">Kuning</strong>: Data belum lengkap / belum diinput.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-blue-900 text-xs font-semibold text-white">
                  <th className="px-4 py-2.5 w-10">No</th>
                  <th className="px-3 py-2.5">Mata Pelajaran</th>
                  <th className="px-3 py-2.5 text-center">Status Pengisian</th>
                  <th className="px-3 py-2.5 text-center">Progres Nilai STS</th>
                  <th className="px-4 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mapelStatusRows.map(({ subject, totalSiswa, terisi, status }, idx) => {
                  const pct = totalSiswa > 0 ? Math.round((terisi / totalSiswa) * 100) : 0;
                  return (
                    <tr
                      key={subject.id}
                      className={status === 'hijau' ? 'bg-emerald-50/40 hover:bg-emerald-50/80' : 'bg-amber-50/30 hover:bg-amber-50/70'}
                    >
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-900">
                        {subject.nama}
                        <span className="ml-2 font-mono text-xs text-slate-500">({subject.kode})</span>
                      </td>
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        {status === 'hijau' ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" /> Sudah Terkirim Semua
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-600" /> Belum Lengkap
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center font-mono tabular-nums text-slate-700">
                        {terisi} / {totalSiswa} siswa ({pct}%)
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSubjectId(subject.id);
                            setSubTab('input');
                          }}
                          className="text-xs font-medium text-blue-700 hover:underline"
                        >
                          Input / Periksa
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 bg-slate-50/50">
            <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                Menampilkan {classStudents.length} siswa di kelas ini. Tekan <span className="font-mono font-medium text-slate-800">Tab</span> untuk berpindah antar kolom.
              </span>
              <span className="inline-flex items-center gap-1.5 text-red-700 font-medium">
                <span className="inline-block h-2.5 w-2.5 rounded-sm border border-red-500 bg-red-100" />
                Nilai &lt; 70 ditandai merah
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsImportOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 transition-colors whitespace-nowrap"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Impor Excel
              </button>
              <button
                type="button"
                onClick={handleSaveAll}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-1.5 text-xs font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                {savedNotice ? <Check className="h-3.5 w-3.5" /> : null}
                {savedNotice ? 'Tersimpan' : 'Simpan Semua Nilai'}
              </button>
              {hasUnsavedChanges ? (
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 whitespace-nowrap"
                >
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  Data belum tersimpan
                </span>
              ) : (
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 whitespace-nowrap"
                >
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Data tersimpan
                </span>
              )}
            </div>
          </div>

          {classStudents.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Belum ada siswa aktif di kelas ini. Tambahkan siswa terlebih dahulu di menu Data Siswa.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-blue-900 text-xs font-semibold text-white">
                    <th className="px-4 py-2.5 w-10">No</th>
                    <th className="px-3 py-2.5 w-24">NIS</th>
                    <th className="px-3 py-2.5 min-w-[180px]">Nama Siswa</th>
                    <th className="px-3 py-2.5 text-center w-24">TP 1</th>
                    <th className="px-3 py-2.5 text-center w-24">TP 2</th>
                    <th className="px-3 py-2.5 text-center w-24">TP 3</th>
                    <th className="px-3 py-2.5 text-center w-24">STS</th>
                    <th className="px-4 py-2.5 text-right w-24">Rata-rata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classStudents.map((student, idx) => {
                    const row = drafts[student.id] || {
                      tp1Str: '',
                      tp2Str: '',
                      tp3Str: '',
                      nilaiStr: '',
                      deskripsi: '',
                    };
                    const isBelow70 = (valStr: string): boolean => {
                      if (valStr.trim() === '') return false;
                      const num = Number(valStr);
                      return !Number.isNaN(num) && num < 70;
                    };
                    const getScoreInputClass = (valStr: string, isSts = false): string => {
                      if (isBelow70(valStr)) {
                        return 'border-red-500 bg-red-50 text-red-700 font-semibold focus:border-red-600';
                      }
                      if (isSts) {
                        return 'border-blue-300 bg-blue-50/20 text-slate-900 font-semibold focus:border-blue-600';
                      }
                      return 'border-slate-300 bg-white text-slate-900 focus:border-blue-600';
                    };

                    const vals = [row.tp1Str, row.tp2Str, row.tp3Str, row.nilaiStr]
                      .filter((v) => v !== '')
                      .map(Number);
                    const avgNum =
                      vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
                    const rowAvg = avgNum !== null ? avgNum.toFixed(1) : '-';

                    return (
                      <tr key={student.id} className="even:bg-slate-50/70 hover:bg-blue-50/50">
                        <td className="px-5 py-2.5 font-mono text-xs tabular-nums text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-slate-600">
                          {student.nis}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-slate-900">
                          {student.nama}
                        </td>
                        {(['tp1Str', 'tp2Str', 'tp3Str'] as const).map((field) => (
                          <td key={field} className="px-3 py-2.5 text-center">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              placeholder="-"
                              value={row[field]}
                              onChange={(e) => handleFieldChange(student.id, field, e.target.value)}
                              className={`w-20 rounded-lg border px-2.5 py-1.5 text-center font-mono tabular-nums text-sm focus:outline-none ${getScoreInputClass(
                                row[field]
                              )}`}
                            />
                          </td>
                        ))}
                        <td className="px-3 py-2.5 text-center">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            placeholder="-"
                            value={row.nilaiStr}
                            onChange={(e) => handleFieldChange(student.id, 'nilaiStr', e.target.value)}
                            className={`w-20 rounded-lg border px-2.5 py-1.5 text-center font-mono tabular-nums text-sm focus:outline-none ${getScoreInputClass(
                              row.nilaiStr,
                              true
                            )}`}
                          />
                        </td>
                        <td
                          className={`px-5 py-2.5 text-right font-mono tabular-nums font-medium ${
                            avgNum !== null && avgNum < 70
                              ? 'text-red-700 font-semibold'
                              : 'text-slate-700'
                          }`}
                        >
                          {rowAvg}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Excel Import Modal */}
      <ExcelImportModal
        key={selectedSubject?.id || 'none'}
        isOpen={isImportOpen}
        title={`Impor Nilai STS — ${selectedSubject?.nama || ''} (${selectedSubject?.kode || ''})`}
        subtitle={`Kelas ${selectedClass?.namaKelas || '-'} · Impor hanya diterima jika mata pelajaran pada file sesuai dengan "${selectedSubject?.nama || ''}".`}
        expectedColumns={[
          'No',
          'NIS',
          'Nama Siswa',
          'Kode Mapel',
          'Mata Pelajaran',
          'TP 1',
          'TP 2',
          'TP 3',
          'STS',
        ]}
        previewColumns={[
          { key: 'nis', label: 'NIS' },
          { key: 'nama', label: 'Nama Siswa' },
          { key: 'mapel', label: 'Mapel', align: 'center' },
          { key: 'tp1', label: 'TP 1', align: 'center' },
          { key: 'tp2', label: 'TP 2', align: 'center' },
          { key: 'tp3', label: 'TP 3', align: 'center' },
          { key: 'sts', label: 'STS', align: 'center' },
        ]}
        onClose={() => setIsImportOpen(false)}
        onDownloadTemplate={handleDownloadTemplate}
        validateWorkbook={validateGradeWorkbook}
        parseRows={parseGradeRows}
        onConfirmImport={(items) => {
          onBatchSaveGrades(items);
          setImportNotice(
            `${items.length} nilai siswa untuk mapel ${selectedSubject?.nama || ''} (${selectedClass?.namaKelas || ''}) berhasil diimpor dari Excel.`
          );
          setTimeout(() => setImportNotice(''), 5000);
        }}
      />
    </div>
  );
}
