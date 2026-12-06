import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileDown,
  FileText,
  Printer,
  Settings2,
  Users,
  User,
} from 'lucide-react';
import { buildDefaultKopRapor, DEFAULT_KOP_STYLES } from '../data/seedData';
import { KopLineKey, KopLineStyle, SchoolDatabase, Student, Subject } from '../types/academic';
import { exportRaporPdf, PAPER_DIMENSIONS, PaperSizeOption } from '../utils/raporPdf';
import { SchoolCrest } from './SchoolCrest';

interface CetakRaporViewProps {
  db: SchoolDatabase;
  initialClassId?: string;
  initialStudentId?: string;
  lockedStudentId?: string;
  onOpenSettings?: () => void;
}

interface RaporSheetProps {
  db: SchoolDatabase;
  student: Student;
  wajibSubjects: Subject[];
  mulokSubjects: Subject[];
  sortedSubjects: Subject[];
  paperSize: PaperSizeOption;
  addPageBreakAfter?: boolean;
  pageLabel?: string;
}

function RaporSheet({
  db,
  student,
  wajibSubjects,
  mulokSubjects,
  sortedSubjects,
  paperSize,
  addPageBreakAfter = false,
  pageLabel,
}: RaporSheetProps) {
  const classroom = db.classes.find((c) => c.id === student.kelasId);
  const waliKelas = db.teachers.find((t) => t.id === classroom?.waliKelasId);

  const kop = useMemo(
    () => db.profile.kopRapor || buildDefaultKopRapor(db.profile),
    [db.profile]
  );

  const getKopLineStyle = (key: KopLineKey): React.CSSProperties => {
    const st: KopLineStyle = kop.styles?.[key] || DEFAULT_KOP_STYLES[key];
    return {
      fontWeight: st.bold ? 700 : 400,
      fontStyle: st.italic ? 'italic' : 'normal',
      fontSize: `${st.fontSize}px`,
      lineHeight: 1.35,
    };
  };

  const gradeStats = useMemo(() => {
    let totalTp1 = 0;
    let countTp1 = 0;
    let totalTp2 = 0;
    let countTp2 = 0;
    let totalTp3 = 0;
    let countTp3 = 0;
    let total = 0;
    let count = 0;

    sortedSubjects.forEach((sub) => {
      const g = db.grades[`${student.id}__${sub.id}`];
      if (!g) return;
      if (g.tp1 !== null && g.tp1 !== undefined) {
        totalTp1 += g.tp1;
        countTp1 += 1;
      }
      if (g.tp2 !== null && g.tp2 !== undefined) {
        totalTp2 += g.tp2;
        countTp2 += 1;
      }
      if (g.tp3 !== null && g.tp3 !== undefined) {
        totalTp3 += g.tp3;
        countTp3 += 1;
      }
      if (g.nilai !== null && g.nilai !== undefined) {
        total += g.nilai;
        count += 1;
      }
    });
    return {
      avgTp1: countTp1 > 0 ? (totalTp1 / countTp1).toFixed(1) : '-',
      avgTp2: countTp2 > 0 ? (totalTp2 / countTp2).toFixed(1) : '-',
      avgTp3: countTp3 > 0 ? (totalTp3 / countTp3).toFixed(1) : '-',
      avg: count > 0 ? (total / count).toFixed(1) : '-',
    };
  }, [db.grades, sortedSubjects, student.id]);

  const attendance = db.attendance[student.id] || {
    studentId: student.id,
    sakit: 0,
    izin: 0,
    alpha: 0,
    catatanWaliKelas: 'Menunjukkan sikap belajar yang baik dan disiplin.',
  };

  return (
    <div className={addPageBreakAfter ? 'print-page-break' : ''}>
      {pageLabel && (
        <div className="no-print mx-auto mb-2 flex max-w-[840px] items-center justify-between px-1 text-xs text-slate-500">
          <span className="font-medium text-slate-700">{pageLabel}</span>
          <span className="font-mono">{PAPER_DIMENSIONS[paperSize].label}</span>
        </div>
      )}

      <div
        className={`print-only-container mx-auto rounded-xl border border-slate-300 bg-white p-8 sm:p-10 shadow-sm text-black ${
          paperSize === 'F4' ? 'max-w-[840px] min-h-[1180px]' : 'max-w-[820px]'
        }`}
      >
        {/* Kop Sekolah (Baris 1 - 5) dengan Logo Kiri dan Kanan */}
        <div className="flex items-center justify-between border-b-[3px] border-double border-black pb-3.5">
          {db.profile.logoKiri ? (
            <img src={db.profile.logoKiri} alt="Logo Kiri" className="h-16 w-16 object-contain shrink-0" />
          ) : (
            <SchoolCrest className="h-16 w-16 shrink-0" />
          )}
          <div className="flex-1 text-center text-black space-y-0.5 px-3">
            {(['baris1', 'baris2', 'baris3', 'baris4', 'baris5'] as KopLineKey[]).map((key) => {
              const text = kop[key];
              if (!text || !text.trim()) return null;
              return (
                <p key={key} style={getKopLineStyle(key)} className="text-black">
                  {text}
                </p>
              );
            })}
          </div>
          {db.profile.logoKanan ? (
            <img src={db.profile.logoKanan} alt="Logo Kanan" className="h-16 w-16 object-contain shrink-0" />
          ) : (
            <SchoolCrest className="h-16 w-16 shrink-0" />
          )}
        </div>

        {/* Document Title (Baris 6 - 7) */}
        <div className="mt-4 text-center text-black space-y-0.5">
          {(['baris6', 'baris7'] as KopLineKey[]).map((key) => {
            const text = kop[key];
            if (!text || !text.trim()) return null;
            return (
              <p key={key} style={getKopLineStyle(key)} className="text-black">
                {text}
              </p>
            );
          })}
        </div>

        {/* Student Identity Grid */}
        <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-1 border-y border-black py-3 text-xs text-black sm:grid-cols-2 print:grid-cols-2">
          <table className="w-full border-collapse">
            <tbody>
              <tr>
                <td className="w-[126px] py-0.5 pr-1 align-top font-medium text-black whitespace-nowrap">
                  Nama Peserta Didik
                </td>
                <td className="w-3 py-0.5 text-center align-top font-bold text-black">:</td>
                <td className="py-0.5 pl-1 align-top font-bold text-black">{student.nama}</td>
              </tr>
              <tr>
                <td className="w-[126px] py-0.5 pr-1 align-top font-medium text-black whitespace-nowrap">
                  NIS / NISN
                </td>
                <td className="w-3 py-0.5 text-center align-top font-bold text-black">:</td>
                <td className="py-0.5 pl-1 align-top font-mono tabular-nums font-medium text-black">
                  {student.nis} / {student.nisn}
                </td>
              </tr>
              <tr>
                <td className="w-[126px] py-0.5 pr-1 align-top font-medium text-black whitespace-nowrap">
                  Nama Sekolah
                </td>
                <td className="w-3 py-0.5 text-center align-top font-bold text-black">:</td>
                <td className="py-0.5 pl-1 align-top font-medium text-black">
                  {db.profile.namaSekolah}
                </td>
              </tr>
            </tbody>
          </table>

          <table className="w-full border-collapse">
            <tbody>
              <tr>
                <td className="w-[116px] py-0.5 pr-1 align-top font-medium text-black whitespace-nowrap">
                  Kelas / Fase
                </td>
                <td className="w-3 py-0.5 text-center align-top font-bold text-black">:</td>
                <td className="py-0.5 pl-1 align-top font-bold text-black">
                  {classroom?.namaKelas || '-'} / Fase D
                </td>
              </tr>
              <tr>
                <td className="w-[116px] py-0.5 pr-1 align-top font-medium text-black whitespace-nowrap">
                  Semester
                </td>
                <td className="w-3 py-0.5 text-center align-top font-bold text-black">:</td>
                <td className="py-0.5 pl-1 align-top font-medium text-black">
                  {db.profile.semester}
                </td>
              </tr>
              <tr>
                <td className="w-[116px] py-0.5 pr-1 align-top font-medium text-black whitespace-nowrap">
                  Tahun Pelajaran
                </td>
                <td className="w-3 py-0.5 text-center align-top font-bold text-black">:</td>
                <td className="py-0.5 pl-1 align-top font-mono tabular-nums font-medium text-black">
                  {db.profile.tahunAjaran}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Grades Table */}
        <div className="mt-5">
          <h4 className="text-xs font-bold text-black mb-2">
            A. Capaian Nilai Tujuan Pembelajaran (TP) & Sumatif Tengah Semester (STS)
          </h4>
          <table className="w-full border-collapse border border-black text-xs text-black">
            <thead>
              <tr className="bg-slate-200/80 text-black font-bold">
                <th className="border border-black px-2.5 py-2 text-center w-10">No</th>
                <th className="border border-black px-3 py-2 text-left">Mata Pelajaran</th>
                <th className="border border-black px-3 py-2 text-center w-20">TP 1</th>
                <th className="border border-black px-3 py-2 text-center w-20">TP 2</th>
                <th className="border border-black px-3 py-2 text-center w-20">TP 3</th>
                <th className="border border-black px-3 py-2 text-center w-24">STS</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td
                  colSpan={6}
                  className="border border-black bg-slate-100 px-3 py-1.5 font-bold text-black"
                >
                  Kelompok Mata Pelajaran Wajib
                </td>
              </tr>
              {wajibSubjects.map((sub, idx) => {
                const grade = db.grades[`${student.id}__${sub.id}`];
                const tp1 = grade?.tp1 ?? null;
                const tp2 = grade?.tp2 ?? null;
                const tp3 = grade?.tp3 ?? null;
                const sts = grade?.nilai ?? null;

                return (
                  <tr key={sub.id}>
                    <td className="border border-black px-2.5 py-2 text-center font-mono tabular-nums font-medium text-black">
                      {idx + 1}
                    </td>
                    <td className="border border-black px-3 py-2 font-medium text-black">
                      {sub.nama}
                    </td>
                    <td className="border border-black px-3 py-2 text-center font-mono tabular-nums font-normal text-black">
                      {tp1 !== null ? tp1 : '-'}
                    </td>
                    <td className="border border-black px-3 py-2 text-center font-mono tabular-nums font-normal text-black">
                      {tp2 !== null ? tp2 : '-'}
                    </td>
                    <td className="border border-black px-3 py-2 text-center font-mono tabular-nums font-normal text-black">
                      {tp3 !== null ? tp3 : '-'}
                    </td>
                    <td className="border border-black px-3 py-2 text-center font-mono tabular-nums font-bold text-black">
                      {sts !== null ? sts : '-'}
                    </td>
                  </tr>
                );
              })}

              {mulokSubjects.length > 0 && (
                <>
                  <tr>
                    <td
                      colSpan={6}
                      className="border border-black bg-slate-100 px-3 py-1.5 font-bold text-black"
                    >
                      Muatan Lokal
                    </td>
                  </tr>
                  {mulokSubjects.map((sub, idx) => {
                    const grade = db.grades[`${student.id}__${sub.id}`];
                    const tp1 = grade?.tp1 ?? null;
                    const tp2 = grade?.tp2 ?? null;
                    const tp3 = grade?.tp3 ?? null;
                    const sts = grade?.nilai ?? null;

                    return (
                      <tr key={sub.id}>
                        <td className="border border-black px-2.5 py-2 text-center font-mono tabular-nums font-medium text-black">
                          {wajibSubjects.length + idx + 1}
                        </td>
                        <td className="border border-black px-3 py-2 font-medium text-black">
                          {sub.nama}
                        </td>
                        <td className="border border-black px-3 py-2 text-center font-mono tabular-nums font-normal text-black">
                          {tp1 !== null ? tp1 : '-'}
                        </td>
                        <td className="border border-black px-3 py-2 text-center font-mono tabular-nums font-normal text-black">
                          {tp2 !== null ? tp2 : '-'}
                        </td>
                        <td className="border border-black px-3 py-2 text-center font-mono tabular-nums font-normal text-black">
                          {tp3 !== null ? tp3 : '-'}
                        </td>
                        <td className="border border-black px-3 py-2 text-center font-mono tabular-nums font-bold text-black">
                          {sts !== null ? sts : '-'}
                        </td>
                      </tr>
                    );
                  })}
                </>
              )}

              <tr className="bg-slate-100 font-bold text-black">
                <td colSpan={2} className="border border-black px-3 py-2 text-right">
                  Rata-Rata Nilai
                </td>
                <td className="border border-black px-3 py-2 text-center font-mono tabular-nums">
                  {gradeStats.avgTp1}
                </td>
                <td className="border border-black px-3 py-2 text-center font-mono tabular-nums">
                  {gradeStats.avgTp2}
                </td>
                <td className="border border-black px-3 py-2 text-center font-mono tabular-nums">
                  {gradeStats.avgTp3}
                </td>
                <td className="border border-black px-3 py-2 text-center font-mono tabular-nums">
                  {gradeStats.avg}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Attendance & Homeroom Notes */}
        <div className="print-break-inside-avoid mt-5 grid grid-cols-1 gap-5 sm:grid-cols-12 print:grid-cols-12 text-xs text-black">
          <div className="sm:col-span-5 print:col-span-5">
            <h4 className="font-bold text-black mb-2">B. Ketidakhadiran</h4>
            <table className="w-full border-collapse border border-black text-black">
              <tbody>
                <tr>
                  <td className="border border-black px-3 py-1.5 font-medium">Sakit</td>
                  <td className="border border-black px-3 py-1.5 text-right font-mono tabular-nums font-bold">
                    {attendance.sakit} hari
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-3 py-1.5 font-medium">Izin</td>
                  <td className="border border-black px-3 py-1.5 text-right font-mono tabular-nums font-bold">
                    {attendance.izin} hari
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-3 py-1.5 font-medium">
                    Tanpa Keterangan (Alpha)
                  </td>
                  <td className="border border-black px-3 py-1.5 text-right font-mono tabular-nums font-bold">
                    {attendance.alpha} hari
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="sm:col-span-7 print:col-span-7 flex flex-col">
            <h4 className="font-bold text-black mb-2">C. Catatan Wali Kelas</h4>
            <div className="flex-1 border border-black p-3 leading-relaxed font-medium text-black">
              {attendance.catatanWaliKelas || '-'}
            </div>
          </div>
        </div>

        {/* Signature Block */}
        <div className="print-break-inside-avoid mt-8 text-xs text-black space-y-7">
          <div className="grid grid-cols-2 gap-12 px-6">
            <div className="text-center">
              <p className="font-medium text-black">Mengetahui,</p>
              <p className="font-semibold text-black">Orang Tua / Wali Peserta Didik</p>
              <div className="h-16" />
              <p className="font-bold text-sm underline decoration-black underline-offset-4 text-black">
                ........................................
              </p>
            </div>

            <div className="text-center">
              <p className="font-medium text-black">
                {db.profile.kota}, {db.profile.tanggalRapor}
              </p>
              <p className="font-semibold text-black">Wali Kelas {classroom?.namaKelas || ''}</p>
              <div className="h-16" />
              <p className="font-bold text-sm underline decoration-black underline-offset-4 text-black">
                {waliKelas?.nama || '........................................'}
              </p>
              <p className="font-normal text-[11px] text-black mt-0.5">
                NIP. {waliKelas?.nip || '-'}
              </p>
            </div>
          </div>

          <div className="flex justify-center">
            <div className="text-center w-72">
              <p className="font-medium text-black">Mengetahui,</p>
              <p className="font-semibold text-black">Kepala Sekolah</p>
              <div className="h-16" />
              <p className="font-bold text-sm underline decoration-black underline-offset-4 text-black">
                {db.profile.kepalaSekolah}
              </p>
              <p className="font-normal text-[11px] text-black mt-0.5">
                NIP. {db.profile.nipKepalaSekolah}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CetakRaporView({
  db,
  initialClassId,
  initialStudentId,
  lockedStudentId,
  onOpenSettings,
}: CetakRaporViewProps) {
  const initialStudent =
    db.students.find((s) => s.id === (lockedStudentId || initialStudentId)) ||
    db.students.find((s) => s.kelasId === initialClassId && s.status === 'Aktif') ||
    db.students.find((s) => s.status === 'Aktif');

  const [selectedClassId, setSelectedClassId] = useState<string>(
    initialStudent?.kelasId || initialClassId || db.classes[0]?.id || ''
  );
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    initialStudent?.id || ''
  );
  const [printScope, setPrintScope] = useState<'single' | 'class'>('single');
  const [paperSize, setPaperSize] = useState<PaperSizeOption>('A4');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState('');

  const effectiveStudent = useMemo(() => {
    if (lockedStudentId) {
      return db.students.find((s) => s.id === lockedStudentId) || initialStudent;
    }
    const found = db.students.find((s) => s.id === selectedStudentId);
    if (found && found.kelasId === selectedClassId) return found;
    return db.students.find((s) => s.kelasId === selectedClassId && s.status === 'Aktif');
  }, [db.students, initialStudent, lockedStudentId, selectedClassId, selectedStudentId]);

  const classStudents = useMemo(
    () =>
      db.students
        .filter((s) => s.kelasId === selectedClassId && s.status === 'Aktif')
        .sort((a, b) => a.nama.localeCompare(b.nama)),
    [db.students, selectedClassId]
  );

  const selectedClass = db.classes.find((c) => c.id === selectedClassId);
  const currentIdx = classStudents.findIndex((s) => s.id === effectiveStudent?.id);

  const sortedSubjects = useMemo(
    () => [...db.subjects].sort((a, b) => a.urutan - b.urutan),
    [db.subjects]
  );
  const wajibSubjects = sortedSubjects.filter((s) => s.kelompok === 'Mata Pelajaran Wajib');
  const mulokSubjects = sortedSubjects.filter((s) => s.kelompok === 'Muatan Lokal');

  const studentsToRender = useMemo(() => {
    if (!lockedStudentId && printScope === 'class') {
      return classStudents;
    }
    return effectiveStudent ? [effectiveStudent] : [];
  }, [classStudents, effectiveStudent, lockedStudentId, printScope]);

  const handleClassChange = (newClassId: string) => {
    setSelectedClassId(newClassId);
    const first = db.students
      .filter((s) => s.kelasId === newClassId && s.status === 'Aktif')
      .sort((a, b) => a.nama.localeCompare(b.nama))[0];
    if (first) setSelectedStudentId(first.id);
  };

  const handlePrevNext = (delta: -1 | 1) => {
    if (classStudents.length === 0 || currentIdx === -1) return;
    const nextIdx = (currentIdx + delta + classStudents.length) % classStudents.length;
    setSelectedStudentId(classStudents[nextIdx].id);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSavePdf = async () => {
    if (studentsToRender.length === 0 || isExportingPdf) return;
    setIsExportingPdf(true);
    setPdfNotice('');
    try {
      await exportRaporPdf({
        db,
        students: studentsToRender,
        paperSize,
      });
      setPdfNotice(
        studentsToRender.length > 1
          ? `PDF Rapor Full 1 Kelas ${selectedClass?.namaKelas || ''} (${studentsToRender.length} siswa, format ${paperSize}) berhasil diunduh.`
          : `PDF Rapor ${studentsToRender[0].nama} (format ${paperSize}) berhasil diunduh.`
      );
      setTimeout(() => setPdfNotice(''), 5000);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const pageSizeCss =
    paperSize === 'F4' ? '215mm 330mm' : '210mm 297mm';

  return (
    <div className="space-y-6 print:space-y-0">
      {/* Dynamic @page size for native print (A4 vs F4) */}
      <style>{`@media print { @page { size: ${pageSizeCss}; margin: 12mm 14mm; } }`}</style>

      {/* Control Toolbar (hidden when printing) */}
      <div className="no-print rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-indigo-500 via-blue-600 to-sky-500" />
        <div className="flex flex-col gap-4 px-5 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/80">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
                Laporan Hasil Belajar
              </p>
              <h1 className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                Cetak Rapor STS
              </h1>
              <p className="mt-1 max-w-2xl text-xs sm:text-sm text-slate-600 leading-relaxed">
                Pratinjau dokumen resmi Rapor Sumatif Tengah Semester ukuran {PAPER_DIMENSIONS[paperSize].label} untuk 1 siswa atau full 1 kelas.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Settings2 className="h-4 w-4 text-slate-500" />
                Kop Sekolah
              </button>
            )}
            <button
              type="button"
              onClick={handlePrint}
              disabled={studentsToRender.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3.5 py-2 text-xs sm:text-sm font-medium text-blue-800 hover:bg-blue-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="h-4 w-4" />
              {printScope === 'class' && !lockedStudentId ? 'Cetak 1 Kelas' : 'Cetak'}
            </button>
            <button
              type="button"
              onClick={() => void handleSavePdf()}
              disabled={studentsToRender.length === 0 || isExportingPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <FileDown className="h-4 w-4" />
              {isExportingPdf
                ? 'Menyimpan PDF...'
                : printScope === 'class' && !lockedStudentId
                ? `Simpan PDF 1 Kelas (${paperSize})`
                : `Simpan PDF (${paperSize})`}
            </button>
          </div>
        </div>
      </div>

      {pdfNotice && (
        <div className="no-print flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{pdfNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setPdfNotice('')}
            className="text-xs font-medium underline hover:text-emerald-950"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Options & Student Selector Bar (hidden on print) */}
      <div className="no-print flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap items-end gap-3">
            {!lockedStudentId && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Kelas</label>
                  <select
                    value={selectedClassId}
                    onChange={(e) => handleClassChange(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    {db.classes.map((c) => {
                      const count = db.students.filter(
                        (s) => s.kelasId === c.id && s.status === 'Aktif'
                      ).length;
                      return (
                        <option key={c.id} value={c.id}>
                          Kelas {c.namaKelas} ({count} Siswa)
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Mode Cetak</label>
                  <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setPrintScope('single')}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        printScope === 'single'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <User className="h-3.5 w-3.5" />
                      1 Siswa
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrintScope('class')}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        printScope === 'class'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" />
                      Full 1 Kelas ({classStudents.length})
                    </button>
                  </div>
                </div>

                {printScope === 'single' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                      Peserta Didik
                    </label>
                    <select
                      value={effectiveStudent?.id || ''}
                      onChange={(e) => setSelectedStudentId(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none min-w-[230px]"
                    >
                      {classStudents.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nama} ({s.nis})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Ukuran Kertas</label>
              <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
                {(['A4', 'F4'] as const).map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setPaperSize(size)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      paperSize === size
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {size === 'A4' ? 'A4 (210×297 mm)' : 'F4 (215×330 mm)'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {!lockedStudentId && printScope === 'single' && (
            <div className="flex items-center gap-2 self-end lg:self-center">
              <span className="text-xs font-mono tabular-nums text-slate-500 mr-1">
                {classStudents.length > 0 && currentIdx >= 0
                  ? `${currentIdx + 1} / ${classStudents.length}`
                  : '0 / 0'}
              </span>
              <button
                type="button"
                onClick={() => handlePrevNext(-1)}
                disabled={classStudents.length <= 1}
                className="rounded-lg border border-slate-300 p-2 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                aria-label="Siswa sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handlePrevNext(1)}
                disabled={classStudents.length <= 1}
                className="rounded-lg border border-slate-300 p-2 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                aria-label="Siswa berikutnya"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Printable Rapor Sheets */}
      {studentsToRender.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          Tidak ada siswa aktif pada kelas ini untuk dicetak rapornya.
        </div>
      ) : (
        <div className="space-y-8 print:space-y-0">
          {studentsToRender.map((student, idx) => (
            <RaporSheet
              key={student.id}
              db={db}
              student={student}
              wajibSubjects={wajibSubjects}
              mulokSubjects={mulokSubjects}
              sortedSubjects={sortedSubjects}
              paperSize={paperSize}
              addPageBreakAfter={idx < studentsToRender.length - 1}
              pageLabel={
                studentsToRender.length > 1
                  ? `Halaman ${idx + 1} dari ${studentsToRender.length} — ${student.nama} (${student.nis})`
                  : undefined
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
