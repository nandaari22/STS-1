export type UserRole = 'admin' | 'guru' | 'siswa';

export type MenuKey =
  | 'dashboard'
  | 'data-kelas'
  | 'data-siswa'
  | 'data-wali-kelas'
  | 'input-nilai'
  | 'input-ketidakhadiran'
  | 'cetak-rapor'
  | 'pengaturan-app';

export interface KopLineStyle {
  bold: boolean;
  italic: boolean;
  fontSize: number;
}

export type KopLineKey =
  | 'baris1'
  | 'baris2'
  | 'baris3'
  | 'baris4'
  | 'baris5'
  | 'baris6'
  | 'baris7';

export interface KopRaporConfig {
  baris1: string;
  baris2: string;
  baris3: string;
  baris4: string;
  baris5: string;
  baris6: string;
  baris7: string;
  styles: Record<KopLineKey, KopLineStyle>;
}

export interface SchoolProfile {
  namaSekolah: string;
  npsn: string;
  alamat: string;
  kelurahan: string;
  kecamatan: string;
  kota: string;
  provinsi: string;
  telepon: string;
  email: string;
  kepalaSekolah: string;
  nipKepalaSekolah: string;
  tahunAjaran: string;
  semester: 'Ganjil' | 'Genap';
  tanggalRapor: string;
  hariEfektif: number;
  kopRapor?: KopRaporConfig;
  logoKiri?: string;
  logoKanan?: string;
  appName?: string;
  appLogo?: string;
}

export interface HomeroomTeacher {
  id: string;
  nip: string;
  nama: string;
  jenisKelamin: 'L' | 'P';
  mataPelajaranAmpuan: string;
  telepon: string;
  email: string;
  statusKepegawaian: 'PNS' | 'PPPK' | 'GTY';
}

export interface ClassRoom {
  id: string;
  namaKelas: string;
  tingkat: 7 | 8 | 9;
  waliKelasId: string;
  ruang: string;
  kapasitas: number;
  tahunAjaran: string;
}

export interface Student {
  id: string;
  nis: string;
  nisn: string;
  nama: string;
  jenisKelamin: 'L' | 'P';
  tempatLahir: string;
  tanggalLahir: string;
  kelasId: string;
  namaOrangTua: string;
  alamat: string;
  status: 'Aktif' | 'Mutasi';
}

export interface Subject {
  id: string;
  kode: string;
  nama: string;
  kelompok: 'Mata Pelajaran Wajib' | 'Muatan Lokal';
  kktp: number;
  urutan: number;
}

export interface StsGrade {
  studentId: string;
  subjectId: string;
  tp1: number | null;
  tp2: number | null;
  tp3: number | null;
  nilai: number | null;
  deskripsi: string;
  updatedAt: string;
}

export interface AttendanceRecord {
  studentId: string;
  sakit: number;
  izin: number;
  alpha: number;
  catatanWaliKelas: string;
}

export interface SchoolDatabase {
  profile: SchoolProfile;
  teachers: HomeroomTeacher[];
  classes: ClassRoom[];
  students: Student[];
  subjects: Subject[];
  grades: Record<string, StsGrade>;
  attendance: Record<string, AttendanceRecord>;
}
