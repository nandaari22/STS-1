import { useCallback, useEffect, useState } from 'react';
import { buildDefaultKopRapor, buildInitialDatabase, generateDefaultDescription } from '../data/seedData';
import {
  AttendanceRecord,
  ClassRoom,
  HomeroomTeacher,
  SchoolDatabase,
  SchoolProfile,
  Student,
} from '../types/academic';

const STORAGE_KEY = 'sists_smp_database_v1';

function clampScore(val: number | null | undefined): number | null {
  if (val === null || val === undefined || Number.isNaN(val)) return null;
  return Math.max(0, Math.min(100, Math.round(val)));
}

function loadDatabase(): SchoolDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialDatabase();
    const parsed = JSON.parse(raw) as SchoolDatabase;
    if (!parsed.classes || !parsed.students || !parsed.subjects || !parsed.teachers) {
      return buildInitialDatabase();
    }
    // Backfill tp1, tp2, tp3 if upgrading from earlier stored state
    const migratedGrades: SchoolDatabase['grades'] = {};
    Object.entries(parsed.grades || {}).forEach(([key, g]) => {
      const hasTp = g.tp1 !== undefined && g.tp2 !== undefined && g.tp3 !== undefined;
      if (hasTp) {
        migratedGrades[key] = g;
      } else {
        const base = g.nilai;
        migratedGrades[key] = {
          ...g,
          tp1: base === null ? null : Math.min(99, Math.max(65, base - 1)),
          tp2: base === null ? null : Math.min(99, Math.max(65, base + 1)),
          tp3: base === null ? null : base,
        };
      }
    });

    const defaultKop = buildDefaultKopRapor(parsed.profile);
    const existingKop = parsed.profile.kopRapor;
    const migratedProfile: SchoolProfile = {
      ...parsed.profile,
      kopRapor: existingKop
        ? {
            ...defaultKop,
            ...existingKop,
            styles: {
              ...defaultKop.styles,
              ...(existingKop.styles || {}),
            },
          }
        : defaultKop,
    };

    return { ...parsed, profile: migratedProfile, grades: migratedGrades };
  } catch {
    return buildInitialDatabase();
  }
}

export function useSchoolStore() {
  const [db, setDb] = useState<SchoolDatabase>(() => loadDatabase());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota issues
    }
  }, [db]);

  const resetDatabase = useCallback(() => {
    const fresh = buildInitialDatabase();
    setDb(fresh);
  }, []);

  const restoreDatabase = useCallback((newDb: SchoolDatabase) => {
    setDb(newDb);
  }, []);

  const updateProfile = useCallback((profile: SchoolProfile) => {
    setDb((prev) => ({ ...prev, profile }));
  }, []);

  // Classes CRUD
  const addClass = useCallback((cls: Omit<ClassRoom, 'id'>) => {
    const id = `kelas-${Date.now()}`;
    setDb((prev) => ({
      ...prev,
      classes: [...prev.classes, { ...cls, id }],
    }));
    return id;
  }, []);

  const updateClass = useCallback((cls: ClassRoom) => {
    setDb((prev) => ({
      ...prev,
      classes: prev.classes.map((c) => (c.id === cls.id ? cls : c)),
    }));
  }, []);

  const deleteClass = useCallback((classId: string) => {
    setDb((prev) => ({
      ...prev,
      classes: prev.classes.filter((c) => c.id !== classId),
    }));
  }, []);

  const deleteAllClasses = useCallback(() => {
    setDb((prev) => ({
      ...prev,
      classes: [],
      students: prev.students.map((s) => ({ ...s, kelasId: '' })),
    }));
  }, []);

  // Teachers CRUD
  const addTeacher = useCallback((teacher: Omit<HomeroomTeacher, 'id'>, assignedClassId?: string) => {
    const id = `guru-${Date.now()}`;
    setDb((prev) => ({
      ...prev,
      teachers: [...prev.teachers, { ...teacher, id }],
      classes: assignedClassId
        ? prev.classes.map((c) => (c.id === assignedClassId ? { ...c, waliKelasId: id } : c))
        : prev.classes,
    }));
    return id;
  }, []);

  const updateTeacher = useCallback((teacher: HomeroomTeacher, assignedClassId?: string) => {
    setDb((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) => (t.id === teacher.id ? teacher : t)),
      classes:
        assignedClassId !== undefined
          ? prev.classes.map((c) => {
              if (c.id === assignedClassId) return { ...c, waliKelasId: teacher.id };
              if (c.waliKelasId === teacher.id && c.id !== assignedClassId) return { ...c, waliKelasId: '' };
              return c;
            })
          : prev.classes,
    }));
  }, []);

  const deleteTeacher = useCallback((teacherId: string) => {
    setDb((prev) => ({
      ...prev,
      teachers: prev.teachers.filter((t) => t.id !== teacherId),
      classes: prev.classes.map((c) => (c.waliKelasId === teacherId ? { ...c, waliKelasId: '' } : c)),
    }));
  }, []);

  const deleteAllTeachers = useCallback(() => {
    setDb((prev) => ({
      ...prev,
      teachers: [],
      classes: prev.classes.map((c) => ({ ...c, waliKelasId: '' })),
    }));
  }, []);

  // Students CRUD
  const addStudent = useCallback((student: Omit<Student, 'id'>) => {
    const id = `sis-${Date.now()}`;
    setDb((prev) => {
      const nextGrades = { ...prev.grades };
      prev.subjects.forEach((subject) => {
        nextGrades[`${id}__${subject.id}`] = {
          studentId: id,
          subjectId: subject.id,
          tp1: null,
          tp2: null,
          tp3: null,
          nilai: null,
          deskripsi: '',
          updatedAt: new Date().toISOString(),
        };
      });
      return {
        ...prev,
        students: [...prev.students, { ...student, id }],
        grades: nextGrades,
        attendance: {
          ...prev.attendance,
          [id]: {
            studentId: id,
            sakit: 0,
            izin: 0,
            alpha: 0,
            catatanWaliKelas: 'Menunjukkan sikap belajar yang baik dan aktif mengikuti pembelajaran.',
          },
        },
      };
    });
    return id;
  }, []);

  const updateStudent = useCallback((student: Student) => {
    setDb((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === student.id ? student : s)),
    }));
  }, []);

  const deleteStudent = useCallback((studentId: string) => {
    setDb((prev) => {
      const nextGrades = { ...prev.grades };
      Object.keys(nextGrades).forEach((key) => {
        if (key.startsWith(`${studentId}__`)) delete nextGrades[key];
      });
      const nextAttendance = { ...prev.attendance };
      delete nextAttendance[studentId];
      return {
        ...prev,
        students: prev.students.filter((s) => s.id !== studentId),
        grades: nextGrades,
        attendance: nextAttendance,
      };
    });
  }, []);

  const deleteAllStudents = useCallback(() => {
    setDb((prev) => ({
      ...prev,
      students: [],
      grades: {},
      attendance: {},
    }));
  }, []);

  // Grades Upsert (single & batch)
  const updateGrade = useCallback(
    (
      studentId: string,
      subjectId: string,
      scores: { tp1?: number | null; tp2?: number | null; tp3?: number | null; nilai?: number | null },
      customDeskripsi?: string
    ) => {
      setDb((prev) => {
        const subject = prev.subjects.find((s) => s.id === subjectId);
        const key = `${studentId}__${subjectId}`;
        const existing = prev.grades[key];
        const cleanSts =
          scores.nilai !== undefined ? clampScore(scores.nilai) : existing?.nilai ?? null;
        const cleanTp1 = scores.tp1 !== undefined ? clampScore(scores.tp1) : existing?.tp1 ?? null;
        const cleanTp2 = scores.tp2 !== undefined ? clampScore(scores.tp2) : existing?.tp2 ?? null;
        const cleanTp3 = scores.tp3 !== undefined ? clampScore(scores.tp3) : existing?.tp3 ?? null;

        const deskripsi =
          customDeskripsi !== undefined
            ? customDeskripsi
            : subject
            ? generateDefaultDescription(subject.nama, cleanSts, subject.kktp)
            : existing?.deskripsi || '';

        return {
          ...prev,
          grades: {
            ...prev.grades,
            [key]: {
              studentId,
              subjectId,
              tp1: cleanTp1,
              tp2: cleanTp2,
              tp3: cleanTp3,
              nilai: cleanSts,
              deskripsi,
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    []
  );

  const batchUpdateGrades = useCallback(
    (
      entries: Array<{
        studentId: string;
        subjectId: string;
        tp1: number | null;
        tp2: number | null;
        tp3: number | null;
        nilai: number | null;
        deskripsi?: string;
      }>
    ) => {
      setDb((prev) => {
        const nextGrades = { ...prev.grades };
        entries.forEach((entry) => {
          const subject = prev.subjects.find((s) => s.id === entry.subjectId);
          const key = `${entry.studentId}__${entry.subjectId}`;
          const cleanScore = clampScore(entry.nilai);
          const cleanTp1 = clampScore(entry.tp1);
          const cleanTp2 = clampScore(entry.tp2);
          const cleanTp3 = clampScore(entry.tp3);

          const deskripsi =
            entry.deskripsi !== undefined
              ? entry.deskripsi
              : subject
              ? generateDefaultDescription(subject.nama, cleanScore, subject.kktp)
              : '';

          nextGrades[key] = {
            studentId: entry.studentId,
            subjectId: entry.subjectId,
            tp1: cleanTp1,
            tp2: cleanTp2,
            tp3: cleanTp3,
            nilai: cleanScore,
            deskripsi,
            updatedAt: new Date().toISOString(),
          };
        });
        return { ...prev, grades: nextGrades };
      });
    },
    []
  );

  // Attendance Upsert (single & batch)
  const updateAttendance = useCallback((record: AttendanceRecord) => {
    setDb((prev) => ({
      ...prev,
      attendance: {
        ...prev.attendance,
        [record.studentId]: {
          ...record,
          sakit: Math.max(0, Math.round(record.sakit)),
          izin: Math.max(0, Math.round(record.izin)),
          alpha: Math.max(0, Math.round(record.alpha)),
        },
      },
    }));
  }, []);

  const batchUpdateAttendance = useCallback((records: AttendanceRecord[]) => {
    setDb((prev) => {
      const next = { ...prev.attendance };
      records.forEach((record) => {
        next[record.studentId] = {
          ...record,
          sakit: Math.max(0, Math.round(record.sakit)),
          izin: Math.max(0, Math.round(record.izin)),
          alpha: Math.max(0, Math.round(record.alpha)),
        };
      });
      return { ...prev, attendance: next };
    });
  }, []);

  // Batch Excel Imports
  const batchImportClasses = useCallback((items: Array<Omit<ClassRoom, 'id'>>) => {
    setDb((prev) => {
      const nextClasses = [...prev.classes];
      const baseTs = Date.now();
      items.forEach((item, idx) => {
        const normName = item.namaKelas.trim().toLowerCase();
        const existingIdx = nextClasses.findIndex(
          (c) => c.namaKelas.trim().toLowerCase() === normName
        );
        if (existingIdx >= 0) {
          nextClasses[existingIdx] = {
            ...nextClasses[existingIdx],
            ...item,
            waliKelasId: item.waliKelasId || nextClasses[existingIdx].waliKelasId,
          };
        } else {
          nextClasses.push({
            ...item,
            id: `kelas-${baseTs}-${idx}`,
          });
        }
      });
      return { ...prev, classes: nextClasses };
    });
  }, []);

  const batchImportTeachers = useCallback(
    (items: Array<{ teacher: Omit<HomeroomTeacher, 'id'>; assignedClassId?: string }>) => {
      setDb((prev) => {
        const nextTeachers = [...prev.teachers];
        let nextClasses = [...prev.classes];
        const baseTs = Date.now();

        items.forEach(({ teacher, assignedClassId }, idx) => {
          const cleanNip = teacher.nip.replace(/\s+/g, '').toLowerCase();
          const cleanName = teacher.nama.trim().toLowerCase();
          const existingIdx = nextTeachers.findIndex(
            (t) =>
              (cleanNip && t.nip.replace(/\s+/g, '').toLowerCase() === cleanNip) ||
              t.nama.trim().toLowerCase() === cleanName
          );

          let teacherId: string;
          if (existingIdx >= 0) {
            teacherId = nextTeachers[existingIdx].id;
            nextTeachers[existingIdx] = { ...teacher, id: teacherId };
          } else {
            teacherId = `guru-${baseTs}-${idx}`;
            nextTeachers.push({ ...teacher, id: teacherId });
          }

          if (assignedClassId) {
            nextClasses = nextClasses.map((c) => {
              if (c.id === assignedClassId) return { ...c, waliKelasId: teacherId };
              if (c.waliKelasId === teacherId && c.id !== assignedClassId) {
                return { ...c, waliKelasId: '' };
              }
              return c;
            });
          }
        });

        return { ...prev, teachers: nextTeachers, classes: nextClasses };
      });
    },
    []
  );

  const batchImportStudents = useCallback((items: Array<Omit<Student, 'id'>>) => {
    setDb((prev) => {
      const nextStudents = [...prev.students];
      const nextGrades = { ...prev.grades };
      const nextAttendance = { ...prev.attendance };
      const baseTs = Date.now();

      items.forEach((item, idx) => {
        const cleanNis = item.nis.trim().toLowerCase();
        const cleanNisn = item.nisn.trim().toLowerCase();
        const existingIdx = nextStudents.findIndex(
          (s) =>
            (cleanNis && s.nis.trim().toLowerCase() === cleanNis) ||
            (cleanNisn && s.nisn.trim().toLowerCase() === cleanNisn)
        );

        if (existingIdx >= 0) {
          nextStudents[existingIdx] = {
            ...nextStudents[existingIdx],
            ...item,
          };
        } else {
          const newId = `sis-${baseTs}-${idx}`;
          nextStudents.push({ ...item, id: newId });
          prev.subjects.forEach((subject) => {
            nextGrades[`${newId}__${subject.id}`] = {
              studentId: newId,
              subjectId: subject.id,
              tp1: null,
              tp2: null,
              tp3: null,
              nilai: null,
              deskripsi: '',
              updatedAt: new Date().toISOString(),
            };
          });
          nextAttendance[newId] = {
            studentId: newId,
            sakit: 0,
            izin: 0,
            alpha: 0,
            catatanWaliKelas: 'Menunjukkan sikap belajar yang baik dan aktif mengikuti pembelajaran.',
          };
        }
      });

      return {
        ...prev,
        students: nextStudents,
        grades: nextGrades,
        attendance: nextAttendance,
      };
    });
  }, []);

  return {
    db,
    resetDatabase,
    restoreDatabase,
    updateProfile,
    addClass,
    updateClass,
    deleteClass,
    deleteAllClasses,
    batchImportClasses,
    addTeacher,
    updateTeacher,
    deleteTeacher,
    deleteAllTeachers,
    batchImportTeachers,
    addStudent,
    updateStudent,
    deleteStudent,
    deleteAllStudents,
    batchImportStudents,
    updateGrade,
    batchUpdateGrades,
    updateAttendance,
    batchUpdateAttendance,
  };
}
