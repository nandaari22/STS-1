import { useMemo, useState, useEffect } from 'react';
import { Award, BookOpen, CalendarCheck, CheckCircle2, FileText } from 'lucide-react';
import { getPredicate } from '../data/seedData';
import { SchoolDatabase } from '../types/academic';

interface StudentDashboardProps {
  db: SchoolDatabase;
  selectedStudentId: string;
  onSelectStudent: (studentId: string) => void;
  onOpenPrintRapor: (studentId: string) => void;
}

export function StudentDashboard({
  db,
  selectedStudentId,
  onSelectStudent,
  onOpenPrintRapor,
}: StudentDashboardProps) {
  const activeStudents = useMemo(
    () => db.students.filter((s) => s.status === 'Aktif'),
    [db.students]
  );

  const student = useMemo(
    () => activeStudents.find((s) => s.id === selectedStudentId) || activeStudents[0],
    [activeStudents, selectedStudentId]
  );

  const [classFilter, setClassFilter] = useState<string>(student?.kelasId || db.classes[0]?.id || '');

  useEffect(() => {
    if (student?.kelasId) {
      setClassFilter(student.kelasId);
    }
  }, [student?.kelasId]);

  const studentsInClass = useMemo(
    () => activeStudents.filter((s) => s.kelasId === classFilter),
    [activeStudents, classFilter]
  );

  const classroom = useMemo(
    () => db.classes.find((c) => c.id === student?.kelasId),
    [db.classes, student?.kelasId]
  );

  const homeroomTeacher = useMemo(
    () => db.teachers.find((t) => t.id === classroom?.waliKelasId),
    [classroom?.waliKelasId, db.teachers]
  );

  const subjectRows = useMemo(() => {
    if (!student) return [];
    return [...db.subjects]
      .sort((a, b) => a.urutan - b.urutan)
      .map((subject) => {
        const grade = db.grades[`${student.id}__${subject.id}`];
        const nilai = grade?.nilai ?? null;
        const pred = getPredicate(nilai, subject.kktp);
        return {
          subject,
          tp1: grade?.tp1 ?? null,
          tp2: grade?.tp2 ?? null,
          tp3: grade?.tp3 ?? null,
          nilai,
          predikat: pred,
        };
      });
  }, [db.grades, db.subjects, student]);

  const summary = useMemo(() => {
    const scored = subjectRows.filter((r) => r.nilai !== null);
    const totalScore = scored.reduce((acc, r) => acc + (r.nilai ?? 0), 0);
    const avg = scored.length > 0 ? (totalScore / scored.length).toFixed(1) : '0.0';
    const tuntasCount = scored.filter((r) => r.predikat.tuntas === true).length;
    const highest = scored.reduce(
      (best, cur) => ((cur.nilai ?? 0) > (best?.nilai ?? -1) ? cur : best),
      scored[0] || null
    );

    const att = student ? db.attendance[student.id] : undefined;
    const sakit = att?.sakit ?? 0;
    const izin = att?.izin ?? 0;
    const alpha = att?.alpha ?? 0;
    const totalAbsent = sakit + izin + alpha;
    const effectiveDays = db.profile.hariEfektif || 60;
    const hadirPct = Math.max(0, Math.round(((effectiveDays - totalAbsent) / effectiveDays) * 100));

    return {
      avg,
      scoredCount: scored.length,
      totalSubjects: db.subjects.length,
      tuntasCount,
      highestSubject: highest?.subject.nama || '-',
      highestScore: highest?.nilai ?? '-',
      sakit,
      izin,
      alpha,
      hadirPct,
      catatanWaliKelas:
        att?.catatanWaliKelas || 'Terus tingkatkan semangat belajar dan kedisiplinan di sekolah.',
    };
  }, [db.attendance, db.profile.hariEfektif, db.subjects.length, student, subjectRows]);

  if (!student) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Belum ada data siswa aktif untuk ditampilkan.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Jewel-Tone Student Banner & Selectors */}
      <div className="rounded-2xl bg-gradient-to-r from-blue-900 via-indigo-800 to-violet-800 p-5 sm:p-6 text-white shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-medium text-sky-200">
              Portal Siswa <span aria-hidden="true">·</span> TA {db.profile.tahunAjaran}{' '}
              <span aria-hidden="true">·</span> Semester {db.profile.semester}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">
              {student.nama}
            </h1>
            <p className="mt-1 text-xs text-blue-100">
              <span className="font-mono tabular-nums">NIS {student.nis}</span>
              <span aria-hidden="true"> · </span>
              <span className="font-mono tabular-nums">NISN {student.nisn}</span>
              <span aria-hidden="true"> · </span>
              <span className="font-semibold text-white">Kelas {classroom?.namaKelas || '-'}</span>
              <span aria-hidden="true"> · </span>
              <span>Wali Kelas: {homeroomTeacher?.nama || '-'}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-2.5 shrink-0">
            <div>
              <label className="block text-[11px] font-medium text-sky-200 mb-1">
                Jenjang / Kelas
              </label>
              <select
                value={classFilter}
                onChange={(e) => {
                  const newClassId = e.target.value;
                  setClassFilter(newClassId);
                  const firstStu = activeStudents.find((s) => s.kelasId === newClassId);
                  if (firstStu) {
                    onSelectStudent(firstStu.id);
                  }
                }}
                aria-label="Pilih Kelas Jenjang"
                className="rounded-lg border border-white/25 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none"
              >
                {db.classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    Kelas {cls.namaKelas} (Tingkat {cls.tingkat})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-sky-200 mb-1">
                Nama Siswa
              </label>
              <select
                value={student.id}
                onChange={(e) => onSelectStudent(e.target.value)}
                aria-label="Pilih Profil Siswa"
                className="rounded-lg border border-white/25 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none max-w-[220px]"
              >
                {studentsInClass.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nama} (NIS: {m.nis})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => onOpenPrintRapor(student.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              <FileText className="h-4 w-4" />
              Cetak Rapor STS
            </button>
          </div>
        </div>
      </div>

      {/* 4-Column Jewel-Tone KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl bg-gradient-to-br from-blue-700 to-indigo-800 p-5 text-white shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-blue-100">
            <span>Rata-Rata Nilai STS</span>
            <BookOpen className="h-4 w-4 text-sky-300" />
          </div>
          <p className="mt-2 text-3xl font-bold tracking-tight font-mono tabular-nums">
            {summary.avg}
          </p>
          <p className="mt-2 text-xs text-blue-100 tabular-nums">
            {summary.scoredCount} dari {summary.totalSubjects} mapel ternilai
          </p>
        </div>

        <div className="rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white shadow-xs">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-emerald-50">
            <span>Ketuntasan KKTP</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-200" />
          </div>
          <p className="mt-2 text-3xl font-bold tracking-tight font-mono tabular-nums">
            {summary.tuntasCount}/{summary.scoredCount}
          </p>
          <p className="mt-2 text-xs text-emerald-50">
            {summary.tuntasCount === summary.scoredCount && summary.scoredCount > 0
              ? 'Semua mapel memenuhi KKTP'
              : `${summary.scoredCount - summary.tuntasCount} mapel perlu bimbingan`}
          </p>
        </div>

        <div className="rounded-xl bg-gradient-to-br from-amber-600 to-orange-700 p-5 text-white shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-amber-50">
            <span>Persentase Kehadiran</span>
            <CalendarCheck className="h-4 w-4 text-amber-200" />
          </div>
          <p className="mt-2 text-3xl font-bold tracking-tight font-mono tabular-nums">
            {summary.hadirPct}%
          </p>
          <p className="mt-2 text-xs text-amber-50 tabular-nums">
            Sakit {summary.sakit} <span aria-hidden="true">·</span> Izin {summary.izin}{' '}
            <span aria-hidden="true">·</span> Alpha {summary.alpha}
          </p>
        </div>

        <div className="rounded-xl bg-gradient-to-br from-violet-700 to-purple-800 p-5 text-white shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-violet-100">
            <span>Capaian Tertinggi</span>
            <Award className="h-4 w-4 text-amber-300" />
          </div>
          <p className="mt-2 text-3xl font-bold tracking-tight font-mono tabular-nums">
            {summary.highestScore}
          </p>
          <p className="mt-2 text-xs text-violet-100 truncate" title={summary.highestSubject}>
            {summary.highestSubject}
          </p>
        </div>
      </div>

      {/* Chart + Homeroom Note & Attendance Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 bg-gradient-to-r from-slate-50 to-blue-50/40 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Grafik Capaian Nilai STS vs KKTP
              </h2>
              <p className="text-xs text-slate-500">
                Garis penanda vertikal menunjukkan batas Kriteria Ketercapaian Tujuan Pembelajaran
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-blue-600" /> Tuntas
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-rose-600" /> Perlu Bimbingan
              </span>
            </div>
          </div>

          <div className="p-5 space-y-3">
            {subjectRows.map(({ subject, nilai, predikat }) => {
              const widthPct = nilai !== null ? Math.min(100, Math.max(0, nilai)) : 0;
              return (
                <div key={subject.id} className="grid grid-cols-12 items-center gap-3 text-xs">
                  <div
                    className="col-span-4 sm:col-span-3 truncate font-medium text-slate-700"
                    title={subject.nama}
                  >
                    <span className="font-mono text-indigo-600 mr-1">{subject.kode}</span>
                    {subject.nama}
                  </div>
                  <div className="col-span-6 sm:col-span-7 relative h-4 rounded bg-slate-100 overflow-hidden">
                    {nilai !== null && (
                      <div
                        className={`h-full rounded transition-all ${
                          predikat.tuntas
                            ? 'bg-gradient-to-r from-blue-600 to-teal-500'
                            : 'bg-gradient-to-r from-rose-500 to-red-600'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    )}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-slate-900/70"
                      style={{ left: `${subject.kktp}%` }}
                      title={`KKTP: ${subject.kktp}`}
                    />
                  </div>
                  <div className="col-span-2 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {nilai !== null ? nilai : '-'}
                    <span className="ml-1 font-normal text-slate-400">/{subject.kktp}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Catatan Wali Kelas & Rekap Absensi */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 bg-gradient-to-r from-indigo-50/80 to-blue-50/40 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">Catatan Wali Kelas</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {homeroomTeacher?.nama || 'Wali Kelas'} <span aria-hidden="true">·</span> Kelas{' '}
                {classroom?.namaKelas}
              </p>
            </div>
            <div className="p-5">
              <p className="text-sm leading-relaxed text-slate-700">
                “{summary.catatanWaliKelas}”
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="p-5 pb-4 border-b border-slate-200 bg-gradient-to-r from-emerald-50/60 to-teal-50/40">
              <h2 className="text-base font-semibold text-slate-900">Rekap Ketidakhadiran</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Dari {db.profile.hariEfektif} hari efektif semester berjalan
              </p>
            </div>
            <div className="grid grid-cols-3 divide-x divide-slate-200 text-center">
              <div className="p-4">
                <p className="text-xs font-medium text-blue-700">Sakit</p>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {summary.sakit}
                </p>
              </div>
              <div className="p-4">
                <p className="text-xs font-medium text-amber-700">Izin</p>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {summary.izin}
                </p>
              </div>
              <div className="p-4">
                <p className="text-xs font-medium text-rose-700">Alpha</p>
                <p
                  className={`mt-1 text-2xl font-bold font-mono tabular-nums ${
                    summary.alpha > 0 ? 'text-rose-700' : 'text-slate-900'
                  }`}
                >
                  {summary.alpha}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Subject Grades Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 bg-gradient-to-r from-slate-50 to-indigo-50/40 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Rincian Nilai TP &amp; STS per Mata Pelajaran
          </h2>
          <p className="text-xs text-slate-500">
            Susunan nilai TP 1, TP 2, TP 3, Sumatif Tengah Semester (STS), dan status ketuntasan KKTP
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="bg-gradient-to-r from-indigo-900 to-blue-900 text-xs font-semibold text-white">
                <th className="px-5 py-3 w-12">No</th>
                <th className="px-4 py-3">Mata Pelajaran</th>
                <th className="px-3 py-3 text-right">KKTP</th>
                <th className="px-3 py-3 text-right">TP 1</th>
                <th className="px-3 py-3 text-right">TP 2</th>
                <th className="px-3 py-3 text-right">TP 3</th>
                <th className="px-4 py-3 text-right">STS</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {subjectRows.map(({ subject, tp1, tp2, tp3, nilai, predikat }, idx) => (
                <tr key={subject.id} className="even:bg-slate-50/60 hover:bg-blue-50/50 transition-colors">
                  <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-500">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{subject.nama}</p>
                    <p className="text-xs text-slate-500">{subject.kelompok}</p>
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-500">
                    {subject.kktp}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700">
                    {tp1 !== null ? tp1 : '-'}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700">
                    {tp2 !== null ? tp2 : '-'}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700">
                    {tp3 !== null ? tp3 : '-'}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-mono tabular-nums font-bold ${
                      predikat.tuntas === false ? 'text-rose-700' : 'text-indigo-700'
                    }`}
                  >
                    {nilai !== null ? nilai : '-'}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap">
                    {nilai === null ? (
                      <span className="text-xs text-slate-400">Belum dinilai</span>
                    ) : predikat.tuntas ? (
                      <span className="text-xs font-semibold text-emerald-700">Tuntas</span>
                    ) : (
                      <span className="text-xs font-semibold text-rose-700">Perlu Bimbingan</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
