import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  FileText,
  GraduationCap,
  School,
  Search,
  Trophy,
} from 'lucide-react';
import { MenuKey, SchoolDatabase } from '../types/academic';

interface TeacherDashboardProps {
  db: SchoolDatabase;
  onNavigate: (menu: MenuKey, options?: { classId?: string; studentId?: string }) => void;
}

type GradeFilter = 'all' | 7 | 8 | 9;

export function TeacherDashboard({ db, onNavigate }: TeacherDashboardProps) {
  const [gradeFilter, setGradeFilter] = useState<GradeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const activeStudents = useMemo(
    () => db.students.filter((s) => s.status === 'Aktif'),
    [db.students]
  );

  const metrics = useMemo(() => {
    const totalExpectedGrades = activeStudents.length * db.subjects.length;
    let filledGrades = 0;
    let sumGrades = 0;
    let passedGrades = 0;

    const subjectMap = new Map(db.subjects.map((sub) => [sub.id, sub]));

    activeStudents.forEach((student) => {
      db.subjects.forEach((subject) => {
        const rec = db.grades[`${student.id}__${subject.id}`];
        if (rec && rec.nilai !== null) {
          filledGrades += 1;
          sumGrades += rec.nilai;
          const kktp = subjectMap.get(subject.id)?.kktp ?? 75;
          if (rec.nilai >= kktp) passedGrades += 1;
        }
      });
    });

    let totalSakit = 0;
    let totalIzin = 0;
    let totalAlpha = 0;
    activeStudents.forEach((student) => {
      const att = db.attendance[student.id];
      if (att) {
        totalSakit += att.sakit;
        totalIzin += att.izin;
        totalAlpha += att.alpha;
      }
    });

    const completionPct =
      totalExpectedGrades > 0 ? Math.round((filledGrades / totalExpectedGrades) * 100) : 0;
    const avgScore = filledGrades > 0 ? (sumGrades / filledGrades).toFixed(1) : '0.0';
    const masteryPct = filledGrades > 0 ? Math.round((passedGrades / filledGrades) * 100) : 0;

    return {
      totalClasses: db.classes.length,
      totalStudents: activeStudents.length,
      totalTeachers: db.teachers.length,
      filledGrades,
      totalExpectedGrades,
      completionPct,
      avgScore,
      masteryPct,
      totalSakit,
      totalIzin,
      totalAlpha,
    };
  }, [activeStudents, db.attendance, db.classes.length, db.grades, db.subjects, db.teachers.length]);

  const classSummaries = useMemo(() => {
    return db.classes.map((cls) => {
      const wali = db.teachers.find((t) => t.id === cls.waliKelasId);
      const classStudents = activeStudents.filter((s) => s.kelasId === cls.id);
      const expected = classStudents.length * db.subjects.length;
      let filled = 0;
      let sum = 0;
      let alphaCount = 0;

      classStudents.forEach((student) => {
        const att = db.attendance[student.id];
        if (att) alphaCount += att.alpha;
        db.subjects.forEach((sub) => {
          const g = db.grades[`${student.id}__${sub.id}`];
          if (g && g.nilai !== null) {
            filled += 1;
            sum += g.nilai;
          }
        });
      });

      return {
        cls,
        waliName: wali?.nama || 'Belum ditugaskan',
        studentCount: classStudents.length,
        filled,
        expected,
        completionPct: expected > 0 ? Math.round((filled / expected) * 100) : 0,
        avgScore: filled > 0 ? Number((sum / filled).toFixed(1)) : 0,
        alphaCount,
      };
    });
  }, [activeStudents, db.attendance, db.classes, db.grades, db.subjects, db.teachers]);

  const filteredClassSummaries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return classSummaries.filter(({ cls, waliName }) => {
      const matchesGrade = gradeFilter === 'all' || cls.tingkat === gradeFilter;
      const matchesSearch =
        !q ||
        cls.namaKelas.toLowerCase().includes(q) ||
        waliName.toLowerCase().includes(q) ||
        (cls.ruang || '').toLowerCase().includes(q);
      return matchesGrade && matchesSearch;
    });
  }, [classSummaries, gradeFilter, searchQuery]);

  const topSubjectsPerGrade = useMemo(() => {
    const grades = [7, 8, 9] as const;
    return grades.map((tingkat) => {
      const classIds = new Set(db.classes.filter((c) => c.tingkat === tingkat).map((c) => c.id));
      const gradeStudents = activeStudents.filter((s) => classIds.has(s.kelasId));

      const subjectStats = db.subjects.map((subject) => {
        let sum = 0;
        let count = 0;
        gradeStudents.forEach((student) => {
          const rec = db.grades[`${student.id}__${subject.id}`];
          if (rec && rec.nilai !== null) {
            sum += rec.nilai;
            count += 1;
          }
        });
        return {
          subjectId: subject.id,
          subjectName: subject.nama,
          code: subject.kode,
          avgScore: count > 0 ? Number((sum / count).toFixed(1)) : 0,
          gradedCount: count,
        };
      });

      const top5 = subjectStats
        .filter((s) => s.gradedCount > 0)
        .sort((a, b) => b.avgScore - a.avgScore)
        .slice(0, 5);

      return {
        tingkat,
        label: `Kelas ${tingkat === 7 ? 'VII' : tingkat === 8 ? 'VIII' : 'IX'}`,
        studentCount: gradeStudents.length,
        top5,
      };
    });
  }, [activeStudents, db.classes, db.grades, db.subjects]);

  const topStudentsPerGrade = useMemo(() => {
    const classMap = new Map(db.classes.map((c) => [c.id, c]));
    const grades = [7, 8, 9] as const;

    return grades.map((tingkat) => {
      const ranked = activeStudents
        .filter((student) => classMap.get(student.kelasId)?.tingkat === tingkat)
        .map((student) => {
          let sum = 0;
          let count = 0;
          db.subjects.forEach((subject) => {
            const rec = db.grades[`${student.id}__${subject.id}`];
            if (rec && rec.nilai !== null) {
              sum += rec.nilai;
              count += 1;
            }
          });
          return {
            studentId: student.id,
            nama: student.nama,
            kelasId: student.kelasId,
            namaKelas: classMap.get(student.kelasId)?.namaKelas || '-',
            avgScore: count > 0 ? sum / count : 0,
            gradedCount: count,
          };
        })
        .filter((item) => item.gradedCount > 0)
        .sort(
          (a, b) =>
            b.avgScore - a.avgScore ||
            b.gradedCount - a.gradedCount ||
            a.nama.localeCompare(b.nama)
        )
        .slice(0, 3);

      return {
        tingkat,
        label: `Kelas ${tingkat === 7 ? 'VII' : tingkat === 8 ? 'VIII' : 'IX'}`,
        topStudents: ranked,
      };
    });
  }, [activeStudents, db.classes, db.grades, db.subjects]);

  return (
    <div className="space-y-6">
      {/* Elegant Jewel-Tone Hero Header */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-900 via-blue-800 to-teal-700 p-5 sm:p-6 text-white shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-sky-200">
              Ringkasan Akademik <span aria-hidden="true">·</span> TA {db.profile.tahunAjaran}{' '}
              <span aria-hidden="true">·</span> Semester {db.profile.semester}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">
              Dashboard Sumatif Tengah Semester
            </h1>
            <p className="mt-1 text-sm text-blue-100">
              Pantau progres input nilai TP &amp; STS, rekap ketidakhadiran, dan kesiapan cetak rapor{' '}
              {db.profile.namaSekolah}.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('input-nilai')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/25 transition-colors whitespace-nowrap shrink-0"
            >
              <ClipboardCheck className="h-4 w-4 text-sky-200" />
              Input Nilai STS
            </button>
            <button
              type="button"
              onClick={() => onNavigate('cetak-rapor')}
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
        <div className="rounded-xl bg-gradient-to-br from-blue-700 to-indigo-800 p-5 text-white shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-blue-100">
              <span>Rombongan Belajar</span>
              <School className="h-4 w-4 text-sky-300" />
            </div>
            <p className="mt-2 text-3xl font-bold tracking-tight font-mono tabular-nums">
              {metrics.totalClasses}
            </p>
            <p className="mt-1 text-xs text-blue-100 tabular-nums">
              {metrics.totalTeachers} wali kelas <span aria-hidden="true">·</span> Jenjang VII–IX
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('data-kelas')}
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-sky-200 hover:text-white self-start"
          >
            Kelola Data Kelas <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-emerald-50">
              <span>Peserta Didik Aktif</span>
              <GraduationCap className="h-4 w-4 text-emerald-200" />
            </div>
            <p className="mt-2 text-3xl font-bold tracking-tight font-mono tabular-nums">
              {metrics.totalStudents}
            </p>
            <p className="mt-1 text-xs text-emerald-50 tabular-nums">
              {db.subjects.length} mata pelajaran SMP
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('data-siswa')}
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-100 hover:text-white self-start"
          >
            Kelola Data Siswa <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="rounded-xl bg-gradient-to-br from-amber-600 to-orange-700 p-5 text-white shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-amber-50">
              <span>Progres Input STS</span>
              <span className="font-semibold text-white">
                {metrics.completionPct === 100 ? 'Lengkap' : 'Berjalan'}
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <p className="text-3xl font-bold tracking-tight font-mono tabular-nums">
                {metrics.completionPct}%
              </p>
              <span className="text-xs font-mono tabular-nums text-amber-100">
                {metrics.filledGrades}/{metrics.totalExpectedGrades} entri
              </span>
            </div>
          </div>
          <div className="mt-4">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/25">
              <div
                className="h-full rounded-full bg-white transition-all duration-300"
                style={{ width: `${metrics.completionPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-gradient-to-br from-violet-700 to-purple-800 p-5 text-white shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-violet-100">
              <span>Rata-Rata STS Sekolah</span>
              <BookOpen className="h-4 w-4 text-violet-200" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <p className="text-3xl font-bold tracking-tight font-mono tabular-nums">
                {metrics.avgScore}
              </p>
              <span className="text-xs font-semibold text-emerald-300 tabular-nums">
                {metrics.masteryPct}% tuntas
              </span>
            </div>
          </div>
          <p className="mt-4 text-xs text-violet-100 tabular-nums">
            Absen: {metrics.totalSakit} Sakit <span aria-hidden="true">·</span> {metrics.totalIzin}{' '}
            Izin <span aria-hidden="true">·</span> {metrics.totalAlpha} Alpha
          </p>
        </div>
      </div>

      {/* Main Split: 8 cols Class Readiness Table + 4 cols Top Students per Grade */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left 8 cols: Class Readiness Table */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4 space-y-3 bg-gradient-to-r from-slate-50 to-blue-50/40">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Rekap Kesiapan STS per Kelas
                </h2>
                <p className="text-xs text-slate-500">
                  Progres pengisian nilai, rata-rata capaian, dan akses cepat per rombel
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('data-wali-kelas')}
                className="text-xs font-semibold text-indigo-700 hover:text-indigo-800 whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                Data Wali Kelas →
              </button>
            </div>

            {/* Filter & Search Toolbar */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between pt-1">
              <div className="inline-flex items-center gap-1 rounded-lg bg-indigo-50/90 p-1 self-start">
                {(
                  [
                    { value: 'all', label: 'Semua' },
                    { value: 7, label: 'Kelas VII' },
                    { value: 8, label: 'Kelas VIII' },
                    { value: 9, label: 'Kelas IX' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={String(tab.value)}
                    type="button"
                    onClick={() => setGradeFilter(tab.value)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      gradeFilter === tab.value
                        ? 'bg-indigo-700 text-white shadow-2xs'
                        : 'text-indigo-900/75 hover:text-indigo-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kelas atau wali..."
                  aria-label="Cari kelas atau wali kelas"
                  className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            {filteredClassSummaries.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Tidak ada rombongan belajar yang sesuai filter.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Ubah kata kunci pencarian atau pilih tab semua jenjang.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setGradeFilter('all');
                    setSearchQuery('');
                  }}
                  className="mt-3 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  Reset Filter
                </button>
              </div>
            ) : (
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="bg-gradient-to-r from-indigo-900 to-blue-900 text-xs font-semibold text-white">
                    <th className="px-5 py-3">Kelas</th>
                    <th className="px-4 py-3">Wali Kelas</th>
                    <th className="px-3 py-3 text-right">Siswa</th>
                    <th className="px-3 py-3 text-right">Rata-rata</th>
                    <th className="px-4 py-3">Progres Nilai</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredClassSummaries.map(
                    ({ cls, waliName, studentCount, completionPct, avgScore }) => {
                      const statusLabel =
                        completionPct === 100
                          ? 'Lengkap'
                          : completionPct > 0
                          ? 'Berjalan'
                          : 'Belum Diisi';
                      const statusColor =
                        completionPct === 100
                          ? 'text-emerald-700'
                          : completionPct > 0
                          ? 'text-amber-700'
                          : 'text-slate-500';
                      const barColor =
                        completionPct === 100
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                          : completionPct > 0
                          ? 'bg-gradient-to-r from-blue-600 to-indigo-600'
                          : 'bg-slate-300';

                      return (
                        <tr key={cls.id} className="even:bg-slate-50/60 hover:bg-blue-50/50 transition-colors">
                          <td className="px-5 py-3 whitespace-nowrap">
                            <span className="font-semibold text-slate-900">{cls.namaKelas}</span>
                            {cls.ruang && (
                              <span className="ml-2 text-xs text-slate-500">
                                <span aria-hidden="true">· </span>
                                {cls.ruang}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-700">{waliName}</td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700">
                            {studentCount}
                          </td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums font-semibold text-indigo-700">
                            {avgScore > 0 ? avgScore.toFixed(1) : '-'}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className={`h-full rounded-full ${barColor}`}
                                  style={{ width: `${completionPct}%` }}
                                />
                              </div>
                              <span className="font-mono text-xs tabular-nums text-slate-700 w-9 text-right">
                                {completionPct}%
                              </span>
                              <span className={`hidden xl:inline text-xs font-medium ${statusColor}`}>
                                {statusLabel}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => onNavigate('input-nilai', { classId: cls.id })}
                                className="text-xs font-semibold text-blue-700 hover:underline"
                              >
                                Input Nilai
                              </button>
                              <button
                                type="button"
                                onClick={() => onNavigate('cetak-rapor', { classId: cls.id })}
                                className="text-xs font-semibold text-emerald-700 hover:underline"
                              >
                                Rapor
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    }
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right 4 cols: Top Students per Grade */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center gap-3 border-b border-slate-200 bg-gradient-to-r from-amber-50/80 to-orange-50/40 px-5 py-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
              <Trophy className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900 truncate">
                Nilai Terbaik per Jenjang
              </h2>
              <p className="text-xs text-slate-500 truncate">
                3 peraih rata-rata STS tertinggi
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-200">
            {topStudentsPerGrade.map((group) => {
              const gradeTitleColor =
                group.tingkat === 7
                  ? 'text-blue-700'
                  : group.tingkat === 8
                  ? 'text-emerald-700'
                  : 'text-violet-700';

              return (
                <div key={group.tingkat} className="px-5 py-4">
                  <div className="flex items-center justify-between mb-2.5">
                    <h3 className={`text-xs font-bold ${gradeTitleColor}`}>{group.label}</h3>
                    <span className="text-xs text-slate-500 tabular-nums">
                      Top {group.topStudents.length} Siswa
                    </span>
                  </div>

                  {group.topStudents.length === 0 ? (
                    <p className="py-2 text-xs text-slate-400">Belum ada nilai STS terisi.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {group.topStudents.map((student, idx) => {
                        const rankColor =
                          idx === 0
                            ? 'text-amber-600'
                            : idx === 1
                            ? 'text-slate-500'
                            : 'text-orange-600';

                        return (
                          <button
                            key={student.studentId}
                            type="button"
                            onClick={() =>
                              onNavigate('cetak-rapor', {
                                classId: student.kelasId,
                                studentId: student.studentId,
                              })
                            }
                            className="flex w-full items-center justify-between gap-3 py-2 text-left hover:bg-slate-50 -mx-2 px-2 rounded-md transition-colors"
                          >
                            <div className="flex items-baseline gap-2.5 min-w-0">
                              <span className={`font-mono text-xs font-bold tabular-nums w-4 shrink-0 ${rankColor}`}>
                                0{idx + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="text-[13px] font-medium text-slate-900 truncate">
                                  {student.nama}
                                </p>
                                <p className="text-xs text-slate-500">
                                  Kelas {student.namaKelas}
                                </p>
                              </div>
                            </div>
                            <span className={`shrink-0 font-mono text-xs font-bold tabular-nums ${gradeTitleColor}`}>
                              {student.avgScore.toFixed(1)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top 5 Subjects per Grade Level — Clean 3-Column Colorful Grid */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 bg-gradient-to-r from-slate-50 to-indigo-50/40 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Mata Pelajaran Top 5 per Jenjang Kelas
          </h2>
          <p className="text-xs text-slate-500">
            Peringkat 5 mata pelajaran dengan rata-rata nilai STS tertinggi di setiap tingkat
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          {topSubjectsPerGrade.map((gradeGroup) => {
            const gradeAvg =
              gradeGroup.top5.length > 0
                ? (
                    gradeGroup.top5.reduce((acc, s) => acc + s.avgScore, 0) /
                    gradeGroup.top5.length
                  ).toFixed(1)
                : '0.0';

            const accentText =
              gradeGroup.tingkat === 7
                ? 'text-blue-700'
                : gradeGroup.tingkat === 8
                ? 'text-emerald-700'
                : 'text-violet-700';

            const barGradient =
              gradeGroup.tingkat === 7
                ? 'bg-gradient-to-r from-blue-600 to-indigo-500'
                : gradeGroup.tingkat === 8
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                : 'bg-gradient-to-r from-violet-600 to-purple-500';

            return (
              <div key={gradeGroup.tingkat} className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-baseline justify-between mb-3">
                    <h3 className={`text-sm font-bold ${accentText}`}>{gradeGroup.label}</h3>
                    <span className="text-xs text-slate-500 font-mono tabular-nums">
                      {gradeGroup.studentCount} siswa aktif
                    </span>
                  </div>

                  {gradeGroup.top5.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400">
                      Belum ada data nilai terisi untuk jenjang ini.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {gradeGroup.top5.map((sub, idx) => (
                        <div key={sub.subjectId} className="py-2.5 first:pt-1 last:pb-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-baseline gap-2.5 min-w-0">
                              <span className="font-mono text-xs font-semibold tabular-nums text-slate-400 w-4 shrink-0">
                                0{idx + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="text-[13px] font-medium text-slate-900 truncate">
                                  {sub.subjectName}
                                </p>
                                <p className="text-[11px] font-mono text-slate-500">{sub.code}</p>
                              </div>
                            </div>
                            <span className={`shrink-0 font-mono text-xs font-bold tabular-nums ${accentText}`}>
                              {sub.avgScore.toFixed(1)}
                            </span>
                          </div>
                          <div className="mt-1.5 ml-6.5 h-1.5 w-full max-w-[calc(100%-1.625rem)] overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${barGradient}`}
                              style={{ width: `${Math.min(100, sub.avgScore)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Rata-rata Top 5 Jenjang</span>
                  <span className={`font-mono font-bold tabular-nums ${accentText}`}>
                    {gradeAvg}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
