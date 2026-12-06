import {
  AttendanceRecord,
  ClassRoom,
  HomeroomTeacher,
  KopLineKey,
  KopLineStyle,
  KopRaporConfig,
  SchoolDatabase,
  SchoolProfile,
  StsGrade,
  Student,
  Subject,
} from '../types/academic';

export const DEFAULT_KOP_STYLES: Record<KopLineKey, KopLineStyle> = {
  baris1: { bold: true, italic: false, fontSize: 12 },
  baris2: { bold: true, italic: false, fontSize: 20 },
  baris3: { bold: false, italic: false, fontSize: 12 },
  baris4: { bold: false, italic: false, fontSize: 11 },
  baris5: { bold: false, italic: false, fontSize: 11 },
  baris6: { bold: true, italic: false, fontSize: 15 },
  baris7: { bold: false, italic: false, fontSize: 12 },
};

export function buildDefaultKopRapor(profile: Omit<SchoolProfile, 'kopRapor'>): KopRaporConfig {
  return {
    baris1: `PEMERINTAH ${profile.provinsi.toUpperCase()} · DINAS PENDIDIKAN`,
    baris2: profile.namaSekolah.toUpperCase(),
    baris3: `${profile.alamat}, Kec. ${profile.kecamatan}, ${profile.kota} · NPSN: ${profile.npsn}`,
    baris4: `Telp. ${profile.telepon} · Email: ${profile.email}`,
    baris5: '',
    baris6: 'LAPORAN HASIL BELAJAR SUMATIF TENGAH SEMESTER (STS)',
    baris7: 'Kurikulum Merdeka · Fase D (Tingkat SMP)',
    styles: {
      baris1: { ...DEFAULT_KOP_STYLES.baris1 },
      baris2: { ...DEFAULT_KOP_STYLES.baris2 },
      baris3: { ...DEFAULT_KOP_STYLES.baris3 },
      baris4: { ...DEFAULT_KOP_STYLES.baris4 },
      baris5: { ...DEFAULT_KOP_STYLES.baris5 },
      baris6: { ...DEFAULT_KOP_STYLES.baris6 },
      baris7: { ...DEFAULT_KOP_STYLES.baris7 },
    },
  };
}

const BASE_SCHOOL_PROFILE: Omit<SchoolProfile, 'kopRapor'> = {
  namaSekolah: 'SMP Negeri 1 Nusantara',
  npsn: '20532184',
  alamat: 'Jl. Pendidikan No. 45',
  kelurahan: 'Menteng',
  kecamatan: 'Menteng',
  kota: 'Kota Jakarta Pusat',
  provinsi: 'DKI Jakarta',
  telepon: '(021) 3190-4421',
  email: 'akademik@smpn1nusantara.sch.id',
  kepalaSekolah: 'Dr. Hendra Wijaya, M.Pd.',
  nipKepalaSekolah: '19710412 199802 1 003',
  tahunAjaran: '2026/2027',
  semester: 'Ganjil',
  tanggalRapor: '19 Oktober 2026',
  hariEfektif: 62,
};

export const INITIAL_SCHOOL_PROFILE: SchoolProfile = {
  ...BASE_SCHOOL_PROFILE,
  kopRapor: buildDefaultKopRapor(BASE_SCHOOL_PROFILE),
};

export const INITIAL_SUBJECTS: Subject[] = [
  { id: 'mapel-pai', kode: 'PAI', nama: 'Pendidikan Agama dan Budi Pekerti', kelompok: 'Mata Pelajaran Wajib', kktp: 78, urutan: 1 },
  { id: 'mapel-pp', kode: 'PPKn', nama: 'Pendidikan Pancasila', kelompok: 'Mata Pelajaran Wajib', kktp: 78, urutan: 2 },
  { id: 'mapel-bind', kode: 'BIN', nama: 'Bahasa Indonesia', kelompok: 'Mata Pelajaran Wajib', kktp: 75, urutan: 3 },
  { id: 'mapel-mat', kode: 'MTK', nama: 'Matematika', kelompok: 'Mata Pelajaran Wajib', kktp: 72, urutan: 4 },
  { id: 'mapel-ipa', kode: 'IPA', nama: 'Ilmu Pengetahuan Alam (IPA)', kelompok: 'Mata Pelajaran Wajib', kktp: 74, urutan: 5 },
  { id: 'mapel-ips', kode: 'IPS', nama: 'Ilmu Pengetahuan Sosial (IPS)', kelompok: 'Mata Pelajaran Wajib', kktp: 75, urutan: 6 },
  { id: 'mapel-bing', kode: 'BIG', nama: 'Bahasa Inggris', kelompok: 'Mata Pelajaran Wajib', kktp: 74, urutan: 7 },
  { id: 'mapel-pjok', kode: 'PJOK', nama: 'Pendidikan Jasmani, Olahraga, dan Kesehatan', kelompok: 'Mata Pelajaran Wajib', kktp: 78, urutan: 8 },
  { id: 'mapel-inf', kode: 'INF', nama: 'Informatika', kelompok: 'Mata Pelajaran Wajib', kktp: 75, urutan: 9 },
  { id: 'mapel-sb', kode: 'SBD', nama: 'Seni Budaya dan Prakarya', kelompok: 'Mata Pelajaran Wajib', kktp: 76, urutan: 10 },
  { id: 'mapel-mulok', kode: 'BDR', nama: 'Bahasa Daerah (Muatan Lokal)', kelompok: 'Muatan Lokal', kktp: 75, urutan: 11 },
];

export const INITIAL_TEACHERS: HomeroomTeacher[] = [
  {
    id: 'guru-1',
    nip: '19840517 201001 2 014',
    nama: 'Dra. Sri Wahyuni, M.Pd.',
    jenisKelamin: 'P',
    mataPelajaranAmpuan: 'Bahasa Indonesia',
    telepon: '0812-8834-1092',
    email: 'sri.wahyuni@smpn1nusantara.sch.id',
    statusKepegawaian: 'PNS',
  },
  {
    id: 'guru-2',
    nip: '19881103 201403 1 008',
    nama: 'Budi Santoso, S.Pd.',
    jenisKelamin: 'L',
    mataPelajaranAmpuan: 'Matematika',
    telepon: '0813-4419-7720',
    email: 'budi.santoso@smpn1nusantara.sch.id',
    statusKepegawaian: 'PNS',
  },
  {
    id: 'guru-3',
    nip: '19910224 201903 2 011',
    nama: 'Rina Kusumawati, S.Si., M.Pd.',
    jenisKelamin: 'P',
    mataPelajaranAmpuan: 'Ilmu Pengetahuan Alam (IPA)',
    telepon: '0856-9012-3341',
    email: 'rina.kusuma@smpn1nusantara.sch.id',
    statusKepegawaian: 'PNS',
  },
  {
    id: 'guru-4',
    nip: '19930715 202221 1 005',
    nama: 'Ahmad Fauzi, S.Pd.',
    jenisKelamin: 'L',
    mataPelajaranAmpuan: 'Ilmu Pengetahuan Sosial (IPS)',
    telepon: '0819-7721-5408',
    email: 'ahmad.fauzi@smpn1nusantara.sch.id',
    statusKepegawaian: 'PPPK',
  },
  {
    id: 'guru-5',
    nip: '19890910 201504 2 007',
    nama: 'Nadia Permata Sari, S.Pd.',
    jenisKelamin: 'P',
    mataPelajaranAmpuan: 'Bahasa Inggris',
    telepon: '0812-7745-8901',
    email: 'nadia.permata@smpn1nusantara.sch.id',
    statusKepegawaian: 'PNS',
  },
  {
    id: 'guru-6',
    nip: '19950128 202321 1 002',
    nama: 'Dimas Prasetyo, S.Kom.',
    jenisKelamin: 'L',
    mataPelajaranAmpuan: 'Informatika',
    telepon: '0857-1120-9432',
    email: 'dimas.prasetyo@smpn1nusantara.sch.id',
    statusKepegawaian: 'PPPK',
  },
];

export const INITIAL_CLASSES: ClassRoom[] = [
  { id: 'kelas-7a', namaKelas: 'VII-A', tingkat: 7, waliKelasId: 'guru-1', ruang: 'R.101', kapasitas: 32, tahunAjaran: '2026/2027' },
  { id: 'kelas-7b', namaKelas: 'VII-B', tingkat: 7, waliKelasId: 'guru-4', ruang: 'R.102', kapasitas: 32, tahunAjaran: '2026/2027' },
  { id: 'kelas-8a', namaKelas: 'VIII-A', tingkat: 8, waliKelasId: 'guru-2', ruang: 'R.201', kapasitas: 32, tahunAjaran: '2026/2027' },
  { id: 'kelas-8b', namaKelas: 'VIII-B', tingkat: 8, waliKelasId: 'guru-5', ruang: 'R.202', kapasitas: 32, tahunAjaran: '2026/2027' },
  { id: 'kelas-9a', namaKelas: 'IX-A', tingkat: 9, waliKelasId: 'guru-3', ruang: 'R.301', kapasitas: 32, tahunAjaran: '2026/2027' },
];

export const INITIAL_STUDENTS: Student[] = [
  // VII-A
  { id: 'sis-1', nis: '262707001', nisn: '0134829101', nama: 'Alya Putri Ramadhani', jenisKelamin: 'P', tempatLahir: 'Jakarta', tanggalLahir: '2014-05-14', kelasId: 'kelas-7a', namaOrangTua: 'Irwan Setiawan', alamat: 'Jl. Cikini Raya No. 18, Jakarta Pusat', status: 'Aktif' },
  { id: 'sis-2', nis: '262707002', nisn: '0134829102', nama: 'Bagas Aditya Pratama', jenisKelamin: 'L', tempatLahir: 'Bekasi', tanggalLahir: '2014-02-22', kelasId: 'kelas-7a', namaOrangTua: 'Hendra Pratama', alamat: 'Jl. Salemba Tengah No. 7, Jakarta Pusat', status: 'Aktif' },
  { id: 'sis-3', nis: '262707003', nisn: '0134829103', nama: 'Citra Dewi Anggraini', jenisKelamin: 'P', tempatLahir: 'Jakarta', tanggalLahir: '2014-08-09', kelasId: 'kelas-7a', namaOrangTua: 'Bambang Anggraini', alamat: 'Jl. Kramat Kwitang No. 29, Jakarta Pusat', status: 'Aktif' },
  { id: 'sis-4', nis: '262707004', nisn: '0134829104', nama: 'Daffa Rizky Maulana', jenisKelamin: 'L', tempatLahir: 'Depok', tanggalLahir: '2014-01-30', kelasId: 'kelas-7a', namaOrangTua: 'Taufik Maulana', alamat: 'Jl. Percetakan Negara No. 12, Jakarta Pusat', status: 'Aktif' },
  { id: 'sis-5', nis: '262707005', nisn: '0134829105', nama: 'Elsa Nabila Khairunnisa', jenisKelamin: 'P', tempatLahir: 'Bogor', tanggalLahir: '2014-06-19', kelasId: 'kelas-7a', namaOrangTua: 'Sudirman', alamat: 'Jl. Johar Baru II No. 4, Jakarta Pusat', status: 'Aktif' },
  { id: 'sis-6', nis: '262707006', nisn: '0134829106', nama: 'Fajar Nugroho Saputra', jenisKelamin: 'L', tempatLahir: 'Jakarta', tanggalLahir: '2014-04-11', kelasId: 'kelas-7a', namaOrangTua: 'Agus Saputra', alamat: 'Jl. Cempaka Putih Tengah No. 21, Jakarta Pusat', status: 'Aktif' },

  // VII-B
  { id: 'sis-7', nis: '262707007', nisn: '0134829107', nama: 'Gita Savitri Maharani', jenisKelamin: 'P', tempatLahir: 'Tangerang', tanggalLahir: '2014-03-17', kelasId: 'kelas-7b', namaOrangTua: 'Wahyu Maharani', alamat: 'Jl. Tanah Abang III No. 15, Jakarta Pusat', status: 'Aktif' },
  { id: 'sis-8', nis: '262707008', nisn: '0134829108', nama: 'Hafiz Ramadhan Putra', jenisKelamin: 'L', tempatLahir: 'Jakarta', tanggalLahir: '2014-07-25', kelasId: 'kelas-7b', namaOrangTua: 'Zulkifli Putra', alamat: 'Jl. Kebon Sirih Barat No. 9, Jakarta Pusat', status: 'Aktif' },
  { id: 'sis-9', nis: '262707009', nisn: '0134829109', nama: 'Intan Permata Cahyani', jenisKelamin: 'P', tempatLahir: 'Bandung', tanggalLahir: '2014-09-02', kelasId: 'kelas-7b', namaOrangTua: 'Dedi Cahyani', alamat: 'Jl. Raden Saleh No. 33, Jakarta Pusat', status: 'Aktif' },
  { id: 'sis-10', nis: '262707010', nisn: '0134829110', nama: 'Jihan Aulia Zahra', jenisKelamin: 'P', tempatLahir: 'Jakarta', tanggalLahir: '2014-11-12', kelasId: 'kelas-7b', namaOrangTua: 'Rahmat Hidayat', alamat: 'Jl. Gunung Sahari IV No. 11, Jakarta Pusat', status: 'Aktif' },
  { id: 'sis-11', nis: '262707011', nisn: '0134829111', nama: 'Kevin Alexander Wijaya', jenisKelamin: 'L', tempatLahir: 'Jakarta', tanggalLahir: '2014-05-28', kelasId: 'kelas-7b', namaOrangTua: 'Haryanto Wijaya', alamat: 'Jl. Mangga Besar VIII No. 5, Jakarta Barat', status: 'Aktif' },

  // VIII-A
  { id: 'sis-12', nis: '252608001', nisn: '0124829201', nama: 'Larasati Ayuningtyas', jenisKelamin: 'P', tempatLahir: 'Yogyakarta', tanggalLahir: '2013-02-14', kelasId: 'kelas-8a', namaOrangTua: 'Prabowo Kusumo', alamat: 'Jl. Teuku Umar No. 22, Jakarta Pusat', status: 'Aktif' },
  { id: 'sis-13', nis: '252608002', nisn: '0124829202', nama: 'Muhammad Raihan Hakim', jenisKelamin: 'L', tempatLahir: 'Jakarta', tanggalLahir: '2013-04-08', kelasId: 'kelas-8a', namaOrangTua: 'Lukman Hakim', alamat: 'Jl. Matraman Raya No. 41, Jakarta Timur', status: 'Aktif' },
  { id: 'sis-14', nis: '252608003', nisn: '0124829203', nama: 'Nayla Azzahra Putri', jenisKelamin: 'P', tempatLahir: 'Jakarta', tanggalLahir: '2013-07-19', kelasId: 'kelas-8a', namaOrangTua: 'Faisal Rahman', alamat: 'Jl. Pramuka Sari No. 16, Jakarta Pusat', status: 'Aktif' },
  { id: 'sis-15', nis: '252608004', nisn: '0124829204', nama: 'Oktavianus Dimas Surya', jenisKelamin: 'L', tempatLahir: 'Semarang', tanggalLahir: '2013-10-05', kelasId: 'kelas-8a', namaOrangTua: 'Yohanes Surya', alamat: 'Jl. Letjen Suprapto No. 27, Jakarta Pusat', status: 'Aktif' },
  { id: 'sis-16', nis: '252608005', nisn: '0124829205', nama: 'Putri Salsabila Azis', jenisKelamin: 'P', tempatLahir: 'Jakarta', tanggalLahir: '2013-01-23', kelasId: 'kelas-8a', namaOrangTua: 'Abdul Azis', alamat: 'Jl. Paseban Timur No. 8, Jakarta Pusat', status: 'Aktif' },

  // VIII-B
  { id: 'sis-17', nis: '252608006', nisn: '0124829206', nama: 'Qonita Nurul Izzah', jenisKelamin: 'P', tempatLahir: 'Depok', tanggalLahir: '2013-03-29', kelasId: 'kelas-8b', namaOrangTua: 'Ridwan Kamiluddin', alamat: 'Jl. Utan Kayu No. 19, Jakarta Timur', status: 'Aktif' },
  { id: 'sis-18', nis: '252608007', nisn: '0124829207', nama: 'Raka Pratama Yudha', jenisKelamin: 'L', tempatLahir: 'Jakarta', tanggalLahir: '2013-06-11', kelasId: 'kelas-8b', namaOrangTua: 'Teguh Yudha', alamat: 'Jl. Kemayoran Gempol No. 14, Jakarta Pusat', status: 'Aktif' },
  { id: 'sis-19', nis: '252608008', nisn: '0124829208', nama: 'Siti Rahmawati Nuraini', jenisKelamin: 'P', tempatLahir: 'Bekasi', tanggalLahir: '2013-08-21', kelasId: 'kelas-8b', namaOrangTua: 'Mulyono', alamat: 'Jl. Serdang Baru No. 30, Jakarta Pusat', status: 'Aktif' },
  { id: 'sis-20', nis: '252608009', nisn: '0124829209', nama: 'Tegar Firmansyah', jenisKelamin: 'L', tempatLahir: 'Jakarta', tanggalLahir: '2013-09-15', kelasId: 'kelas-8b', namaOrangTua: 'Suharto', alamat: 'Jl. Cempaka Baru No. 3, Jakarta Pusat', status: 'Aktif' },

  // IX-A
  { id: 'sis-21', nis: '242509001', nisn: '0114829301', nama: 'Umar Faruq Al-Ghifari', jenisKelamin: 'L', tempatLahir: 'Jakarta', tanggalLahir: '2012-01-18', kelasId: 'kelas-9a', namaOrangTua: 'Hasyim Asyari', alamat: 'Jl. Diponegoro No. 50, Jakarta Pusat', status: 'Aktif' },
  { id: 'sis-22', nis: '242509002', nisn: '0114829302', nama: 'Vania Marshanda Putri', jenisKelamin: 'P', tempatLahir: 'Jakarta', tanggalLahir: '2012-05-07', kelasId: 'kelas-9a', namaOrangTua: 'Rudi Hartono', alamat: 'Jl. Proklamasi No. 12, Jakarta Pusat', status: 'Aktif' },
  { id: 'sis-23', nis: '242509003', nisn: '0114829303', nama: 'Wildan Syahputra', jenisKelamin: 'L', tempatLahir: 'Surabaya', tanggalLahir: '2012-03-24', kelasId: 'kelas-9a', namaOrangTua: 'Eko Syahputra', alamat: 'Jl. Tambak No. 25, Jakarta Pusat', status: 'Aktif' },
  { id: 'sis-24', nis: '242509004', nisn: '0114829304', nama: 'Zahra Amelia Kartika', jenisKelamin: 'P', tempatLahir: 'Jakarta', tanggalLahir: '2012-07-11', kelasId: 'kelas-9a', namaOrangTua: 'Surya Kartika', alamat: 'Jl. Pegangsaan Timur No. 6, Jakarta Pusat', status: 'Aktif' },
];

export function generateDefaultDescription(subjectName: string, nilai: number | null, kktp: number): string {
  if (nilai === null || Number.isNaN(nilai)) {
    return '';
  }
  if (nilai >= 90) {
    return `Menunjukkan penguasaan sangat baik dan konsisten pada materi ${subjectName} serta mampu mengaplikasikan konsep dalam pemecahan masalah.`;
  }
  if (nilai >= kktp + 6) {
    return `Menunjukkan penguasaan baik pada capaian pembelajaran ${subjectName} pada Sumatif Tengah Semester.`;
  }
  if (nilai >= kktp) {
    return `Telah mencapai ketuntasan pada kompetensi dasar ${subjectName}, pertahankan ketelitian dan latihan mandiri.`;
  }
  return `Memerlukan bimbingan lanjutan pada materi esensial ${subjectName} untuk mencapai kriteria ketuntasan minimal (${kktp}).`;
}

export function getPredicate(nilai: number | null, kktp: number): {
  label: string;
  huruf: string;
  tuntas: boolean | null;
} {
  if (nilai === null) {
    return { label: 'Belum Dinilai', huruf: '-', tuntas: null };
  }
  if (nilai >= 90) return { label: 'Sangat Baik', huruf: 'A', tuntas: true };
  if (nilai >= 80) return { label: 'Baik', huruf: 'B', tuntas: true };
  if (nilai >= kktp) return { label: 'Cukup', huruf: 'C', tuntas: true };
  return { label: 'Perlu Bimbingan', huruf: 'D', tuntas: false };
}

function deterministicScore(studentIdx: number, subjectIdx: number): number {
  const base = 76 + ((studentIdx * 7 + subjectIdx * 11) % 21);
  // Make a few realistic scores slightly below KKTP so remedial analytics & warnings are meaningful
  if ((studentIdx + subjectIdx) % 13 === 0) return 68;
  if ((studentIdx * 3 + subjectIdx) % 19 === 0) return 70;
  return Math.min(97, base);
}

export function buildInitialDatabase(): SchoolDatabase {
  const grades: Record<string, StsGrade> = {};
  const attendance: Record<string, AttendanceRecord> = {};

  INITIAL_STUDENTS.forEach((student, sIdx) => {
    // Leave 1 student in IX-A partially ungraded to demonstrate progress tracking cleanly
    INITIAL_SUBJECTS.forEach((subject, mIdx) => {
      const key = `${student.id}__${subject.id}`;
      const isPendingSample = student.id === 'sis-24' && mIdx >= 8;
      const nilai = isPendingSample ? null : deterministicScore(sIdx + 1, mIdx + 1);
      const tp1 =
        nilai === null ? null : Math.min(99, Math.max(65, nilai + (((sIdx + mIdx) % 5) - 2)));
      const tp2 =
        nilai === null ? null : Math.min(99, Math.max(65, nilai + (((sIdx * 2 + mIdx) % 5) - 2)));
      const tp3 =
        nilai === null ? null : Math.min(99, Math.max(65, nilai + (((sIdx + mIdx * 2) % 5) - 2)));

      grades[key] = {
        studentId: student.id,
        subjectId: subject.id,
        tp1,
        tp2,
        tp3,
        nilai,
        deskripsi: generateDefaultDescription(subject.nama, nilai, subject.kktp),
        updatedAt: '2026-10-15T09:30:00Z',
      };
    });

    const sakit = sIdx % 4 === 0 ? 1 : sIdx % 7 === 0 ? 2 : 0;
    const izin = sIdx % 5 === 0 ? 1 : 0;
    const alpha = sIdx === 5 || sIdx === 15 ? 1 : 0;

    let catatan = 'Menunjukkan sikap belajar yang aktif, disiplin, dan bertanggung jawab di kelas.';
    if (alpha > 0) {
      catatan = 'Perlu meningkatkan kedisiplinan kehadiran serta komunikasi antara orang tua dan wali kelas.';
    } else if (sIdx % 3 === 0) {
      catatan = 'Prestasi akademik sangat stabil. Terus pertahankan semangat belajar dan partisipasi diskusi.';
    }

    attendance[student.id] = {
      studentId: student.id,
      sakit,
      izin,
      alpha,
      catatanWaliKelas: catatan,
    };
  });

  return {
    profile: INITIAL_SCHOOL_PROFILE,
    teachers: INITIAL_TEACHERS,
    classes: INITIAL_CLASSES,
    students: INITIAL_STUDENTS,
    subjects: INITIAL_SUBJECTS,
    grades,
    attendance,
  };
}
