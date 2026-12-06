import { useEffect, useMemo, useState } from 'react';
import { CalendarX2, Check, Minus, Plus, Search } from 'lucide-react';
import { AttendanceRecord, ClassRoom, Student } from '../types/academic';

interface InputKetidakhadiranViewProps {
  classes: ClassRoom[];
  students: Student[];
  attendance: Record<string, AttendanceRecord>;
  hariEfektif: number;
  initialClassId?: string;
  onBatchSaveAttendance: (records: AttendanceRecord[]) => void;
}

export function InputKetidakhadiranView({
  classes,
  students,
  attendance,
  hariEfektif,
  initialClassId,
  onBatchSaveAttendance,
}: InputKetidakhadiranViewProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>(
    initialClassId || classes[0]?.id || ''
  );
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Record<string, AttendanceRecord>>({});
  const [savedNotice, setSavedNotice] = useState(false);

  const classStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .filter(
        (s) =>
          s.kelasId === selectedClassId &&
          s.status === 'Aktif' &&
          (!q || s.nama.toLowerCase().includes(q) || s.nis.includes(q))
      )
      .sort((a, b) => a.nama.localeCompare(b.nama));
  }, [search, selectedClassId, students]);

  useEffect(() => {
    const next: Record<string, AttendanceRecord> = {};
    students
      .filter((s) => s.kelasId === selectedClassId && s.status === 'Aktif')
      .forEach((student) => {
        next[student.id] = attendance[student.id] || {
          studentId: student.id,
          sakit: 0,
          izin: 0,
          alpha: 0,
          catatanWaliKelas: 'Menunjukkan sikap belajar yang baik dan aktif mengikuti pembelajaran.',
        };
      });
    setDrafts(next);
    setSavedNotice(false);
  }, [attendance, selectedClassId, students]);

  const totals = useMemo(() => {
    let sakit = 0;
    let izin = 0;
    let alpha = 0;
    Object.values(drafts).forEach((d) => {
      sakit += d.sakit;
      izin += d.izin;
      alpha += d.alpha;
    });
    return { sakit, izin, alpha };
  }, [drafts]);

  const adjustCount = (
    studentId: string,
    field: 'sakit' | 'izin' | 'alpha',
    deltaOrValue: number,
    isAbsolute = false
  ) => {
    setDrafts((prev) => {
      const current = prev[studentId] || {
        studentId,
        sakit: 0,
        izin: 0,
        alpha: 0,
        catatanWaliKelas: '',
      };
      const nextVal = isAbsolute
        ? Math.max(0, Math.round(deltaOrValue))
        : Math.max(0, current[field] + deltaOrValue);
      return {
        ...prev,
        [studentId]: { ...current, [field]: nextVal },
      };
    });
    setSavedNotice(false);
  };

  const updateNote = (studentId: string, catatanWaliKelas: string) => {
    setDrafts((prev) => {
      const current = prev[studentId] || {
        studentId,
        sakit: 0,
        izin: 0,
        alpha: 0,
        catatanWaliKelas: '',
      };
      return {
        ...prev,
        [studentId]: { ...current, catatanWaliKelas },
      };
    });
    setSavedNotice(false);
  };

  const handleSave = () => {
    onBatchSaveAttendance(Object.values(drafts));
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-500" />
        <div className="flex flex-col gap-4 px-5 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-200/80">
              <CalendarX2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-700">
                Presensi &amp; Pembinaan
              </p>
              <h1 className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                Input Ketidakhadiran &amp; Catatan Wali Kelas
              </h1>
              <p className="mt-1 max-w-2xl text-xs sm:text-sm text-slate-600 leading-relaxed">
                Rekam jumlah ketidakhadiran (Sakit, Izin, Tanpa Keterangan/Alpha) serta catatan perkembangan siswa untuk dicetak pada Rapor STS.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
          >
            {savedNotice ? <Check className="h-4 w-4" /> : null}
            {savedNotice ? 'Data Kehadiran Tersimpan' : 'Simpan Ketidakhadiran'}
          </button>
        </div>
      </div>

      {/* Filter & Summary Bar */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.namaKelas}
              </option>
            ))}
          </select>

          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau NIS..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span>
            Hari Efektif:{' '}
            <strong className="font-mono tabular-nums text-slate-900">{hariEfektif} hari</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Total Sakit:{' '}
            <strong className="font-mono tabular-nums text-slate-900">{totals.sakit}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Total Izin:{' '}
            <strong className="font-mono tabular-nums text-slate-900">{totals.izin}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Total Alpha:{' '}
            <strong className="font-mono tabular-nums text-rose-700">{totals.alpha}</strong>
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {classStudents.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Tidak ada siswa yang sesuai di kelas ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-blue-900 text-xs font-semibold text-white">
                  <th className="px-4 py-2.5 w-10">No</th>
                  <th className="px-3 py-2.5 min-w-[180px]">Nama Siswa</th>
                  <th className="px-3 py-2.5 text-center">Sakit (Hari)</th>
                  <th className="px-3 py-2.5 text-center">Izin (Hari)</th>
                  <th className="px-3 py-2.5 text-center">Alpha (Hari)</th>
                  <th className="px-3 py-2.5 text-right">Kehadiran</th>
                  <th className="px-4 py-2.5 min-w-[260px]">Catatan Wali Kelas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classStudents.map((student, idx) => {
                  const rec = drafts[student.id] || {
                    studentId: student.id,
                    sakit: 0,
                    izin: 0,
                    alpha: 0,
                    catatanWaliKelas: '',
                  };
                  const totalAbsent = rec.sakit + rec.izin + rec.alpha;
                  const pct = Math.max(
                    0,
                    Math.round(((hariEfektif - totalAbsent) / (hariEfektif || 60)) * 100)
                  );

                  return (
                    <tr key={student.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{student.nama}</div>
                        <div className="font-mono text-xs tabular-nums text-slate-400">
                          NIS {student.nis}
                        </div>
                      </td>

                      {(['sakit', 'izin', 'alpha'] as const).map((field) => (
                        <td key={field} className="px-3 py-3">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => adjustCount(student.id, field, -1)}
                              className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                              aria-label={`Kurangi ${field}`}
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              max={hariEfektif}
                              value={rec[field]}
                              onChange={(e) =>
                                adjustCount(student.id, field, Number(e.target.value) || 0, true)
                              }
                              className={`w-12 rounded border py-1 text-center font-mono tabular-nums text-sm font-medium focus:outline-none ${
                                field === 'alpha' && rec.alpha > 0
                                  ? 'border-rose-300 bg-rose-50/50 text-rose-700'
                                  : 'border-slate-300 bg-white text-slate-900'
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() => adjustCount(student.id, field, 1)}
                              className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                              aria-label={`Tambah ${field}`}
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                      ))}

                      <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            pct < 90 ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {pct}%
                        </span>
                      </td>

                      <td className="px-5 py-3">
                        <input
                          type="text"
                          value={rec.catatanWaliKelas}
                          onChange={(e) => updateNote(student.id, e.target.value)}
                          placeholder="Catatan pembinaan wali kelas..."
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-600 focus:outline-none"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
