import React, { useState } from 'react';
import { Bold, Italic, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { buildDefaultKopRapor, DEFAULT_KOP_STYLES } from '../data/seedData';
import { KopLineKey, KopLineStyle, KopRaporConfig, SchoolProfile } from '../types/academic';
import { SchoolCrest } from './SchoolCrest';

interface SchoolSettingsModalProps {
  profile: SchoolProfile;
  initialTab?: 'kop' | 'identitas';
  onSave: (profile: SchoolProfile) => void;
  onClose: () => void;
}

const KOP_LINE_META: Array<{
  key: KopLineKey;
  label: string;
  hint: string;
  placeholder: string;
  section?: 'kop' | 'judul';
}> = [
  {
    key: 'baris1',
    label: 'Baris 1',
    hint: 'Instansi / Dinas Pendidikan',
    placeholder: 'PEMERINTAH DKI JAKARTA · DINAS PENDIDIKAN',
    section: 'kop',
  },
  {
    key: 'baris2',
    label: 'Baris 2',
    hint: 'Nama Sekolah',
    placeholder: 'SMP NEGERI 1 NUSANTARA',
    section: 'kop',
  },
  {
    key: 'baris3',
    label: 'Baris 3',
    hint: 'Alamat & NPSN',
    placeholder: 'Jl. Pendidikan No. 45, Kec. Menteng, Kota Jakarta Pusat · NPSN: 20532184',
    section: 'kop',
  },
  {
    key: 'baris4',
    label: 'Baris 4',
    hint: 'Telepon & Email',
    placeholder: 'Telp. (021) 3190-4421 · Email: akademik@smpn1nusantara.sch.id',
    section: 'kop',
  },
  {
    key: 'baris5',
    label: 'Baris 5 (Opsional)',
    hint: 'Keterangan tambahan jika masih ada yang perlu diisi',
    placeholder: 'Opsional — contoh: Website: www.smpn1nusantara.sch.id · Terakreditasi A',
    section: 'kop',
  },
  {
    key: 'baris6',
    label: 'Baris 6',
    hint: 'Judul Utama Rapor',
    placeholder: 'LAPORAN HASIL BELAJAR SUMATIF TENGAH SEMESTER (STS)',
    section: 'judul',
  },
  {
    key: 'baris7',
    label: 'Baris 7',
    hint: 'Subjudul Kurikulum / Fase',
    placeholder: 'Kurikulum Merdeka · Fase D (Tingkat SMP)',
    section: 'judul',
  },
];

export function SchoolSettingsModal({
  profile,
  initialTab = 'identitas',
  onSave,
  onClose,
}: SchoolSettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'kop' | 'identitas'>(initialTab);
  const [form, setForm] = useState<SchoolProfile>(() => ({
    ...profile,
    kopRapor: profile.kopRapor || buildDefaultKopRapor(profile),
  }));

  const kop: KopRaporConfig = form.kopRapor || buildDefaultKopRapor(form);

  const updateKopText = (key: KopLineKey, value: string) => {
    setForm((prev) => {
      const currentKop = prev.kopRapor || buildDefaultKopRapor(prev);
      return {
        ...prev,
        kopRapor: {
          ...currentKop,
          [key]: value,
        },
      };
    });
  };

  const updateKopStyle = (key: KopLineKey, patch: Partial<KopLineStyle>) => {
    setForm((prev) => {
      const currentKop = prev.kopRapor || buildDefaultKopRapor(prev);
      const currentStyle = currentKop.styles[key] || DEFAULT_KOP_STYLES[key];
      const nextFontSize =
        patch.fontSize !== undefined
          ? Math.max(8, Math.min(36, Math.round(patch.fontSize)))
          : currentStyle.fontSize;

      return {
        ...prev,
        kopRapor: {
          ...currentKop,
          styles: {
            ...currentKop.styles,
            [key]: {
              ...currentStyle,
              ...patch,
              fontSize: nextFontSize,
            },
          },
        },
      };
    });
  };

  const handleResetDefaultKop = () => {
    setForm((prev) => ({
      ...prev,
      kopRapor: buildDefaultKopRapor(prev),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-4xl rounded-xl border border-slate-200 bg-white shadow-xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 shrink-0">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Pengaturan Kop Sekolah & Data Rapor
            </h2>
            <p className="text-xs text-slate-500">
              Sesuaikan teks baris 1–7, logo kop rapor, kepala sekolah, tahun pelajaran, semester, dan tanggal pembagian rapor.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            aria-label="Tutup pengaturan"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-5 pt-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('kop')}
            className={`rounded-t-lg border px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === 'kop'
                ? 'border-slate-200 border-b-white bg-white text-blue-700 -mb-px'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Kop Sekolah & Judul (Baris 1–7)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('identitas')}
            className={`rounded-t-lg border px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === 'identitas'
                ? 'border-slate-200 border-b-white bg-white text-blue-700 -mb-px'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Kepala Sekolah & Tahun Pelajaran
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {activeTab === 'kop' ? (
              <>
                {/* Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-3.5 py-2.5">
                  <p className="text-xs text-blue-900 font-medium">
                    Atur isi teks dan format huruf untuk setiap baris pada Kop Sekolah & Judul Rapor.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleResetDefaultKop}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset Standar
                    </button>
                  </div>
                </div>

                {/* Logo Customization Section */}
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Pengaturan Logo Kiri & Kanan Kop Rapor
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Logo Kiri (URL Gambar / Unggah File)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="url"
                          value={form.logoKiri || ''}
                          onChange={(e) => setForm({ ...form, logoKiri: e.target.value })}
                          placeholder="https://example.com/logo-kiri.png"
                          className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                        />
                        {form.logoKiri && (
                          <button
                            type="button"
                            onClick={() => setForm({ ...form, logoKiri: '' })}
                            className="text-xs text-rose-600 hover:underline shrink-0"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-[10px] text-slate-500">
                        Atau unggah file gambar lokal:
                      </p>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (uploadEvent) => {
                              setForm({ ...form, logoKiri: uploadEvent.target?.result as string });
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="mt-1 text-xs text-slate-600 file:mr-2 file:rounded file:border-0 file:bg-blue-50 file:px-2 file:py-1 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Logo Kanan (URL Gambar / Unggah File)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="url"
                          value={form.logoKanan || ''}
                          onChange={(e) => setForm({ ...form, logoKanan: e.target.value })}
                          placeholder="https://example.com/logo-kanan.png"
                          className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                        />
                        {form.logoKanan && (
                          <button
                            type="button"
                            onClick={() => setForm({ ...form, logoKanan: '' })}
                            className="text-xs text-rose-600 hover:underline shrink-0"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-[10px] text-slate-500">
                        Atau unggah file gambar lokal:
                      </p>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (uploadEvent) => {
                              setForm({ ...form, logoKanan: uploadEvent.target?.result as string });
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="mt-1 text-xs text-slate-600 file:mr-2 file:rounded file:border-0 file:bg-blue-50 file:px-2 file:py-1 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
                      />
                    </div>
                  </div>
                </div>

                {/* Baris 1 - 7 Editor */}
                <div className="space-y-2.5">
                  {KOP_LINE_META.map((item, idx) => {
                    const style = kop.styles[item.key] || DEFAULT_KOP_STYLES[item.key];
                    const isNormal = !style.bold && !style.italic;

                    return (
                      <React.Fragment key={item.key}>
                        {idx === 5 && (
                          <div className="pt-2 pb-0.5 flex items-center gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              Bagian Judul Dokumen Rapor
                            </span>
                            <div className="h-px flex-1 bg-slate-200" />
                          </div>
                        )}
                        <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center rounded bg-blue-900 px-2 py-0.5 text-[11px] font-bold text-white">
                                {item.label}
                              </span>
                              <span className="text-xs font-medium text-slate-700">
                                {item.hint}
                              </span>
                            </div>

                            {/* Format Controls: Normal, Tebal, Miring, Ukuran Font */}
                            <div className="flex flex-wrap items-center gap-1.5">
                              <div
                                className="inline-flex items-center rounded-md border border-slate-300 bg-white p-0.5"
                                role="group"
                                aria-label={`Gaya huruf ${item.label}`}
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateKopStyle(item.key, { bold: false, italic: false })
                                  }
                                  className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                                    isNormal
                                      ? 'bg-blue-700 text-white'
                                      : 'text-slate-600 hover:bg-slate-100'
                                  }`}
                                  title="Tulisan Normal"
                                >
                                  Normal
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateKopStyle(item.key, { bold: !style.bold })
                                  }
                                  className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-bold transition-colors ${
                                    style.bold
                                      ? 'bg-blue-700 text-white'
                                      : 'text-slate-700 hover:bg-slate-100'
                                  }`}
                                  title="Tulisan Tebal"
                                >
                                  <Bold className="h-3 w-3" />
                                  Tebal
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateKopStyle(item.key, { italic: !style.italic })
                                  }
                                  className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] italic font-medium transition-colors ${
                                    style.italic
                                      ? 'bg-blue-700 text-white'
                                      : 'text-slate-700 hover:bg-slate-100'
                                  }`}
                                  title="Tulisan Miring"
                                >
                                  <Italic className="h-3 w-3" />
                                  Miring
                                </button>
                              </div>

                              {/* Font Size Stepper */}
                              <div className="inline-flex items-center rounded-md border border-slate-300 bg-white">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateKopStyle(item.key, { fontSize: style.fontSize - 1 })
                                  }
                                  className="px-1.5 py-1 text-slate-600 hover:bg-slate-100 rounded-l-md"
                                  aria-label={`Perkecil ukuran font ${item.label}`}
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <input
                                  type="number"
                                  min={8}
                                  max={36}
                                  value={style.fontSize}
                                  onChange={(e) =>
                                    updateKopStyle(item.key, {
                                      fontSize: Number(e.target.value) || 12,
                                    })
                                  }
                                  className="w-11 border-x border-slate-200 py-0.5 text-center font-mono text-xs font-semibold text-slate-900 focus:outline-none"
                                  aria-label={`Ukuran font ${item.label}`}
                                />
                                <span className="pr-1.5 text-[10px] font-mono text-slate-500">
                                  px
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateKopStyle(item.key, { fontSize: style.fontSize + 1 })
                                  }
                                  className="px-1.5 py-1 text-slate-600 hover:bg-slate-100 rounded-r-md border-l border-slate-200"
                                  aria-label={`Perbesar ukuran font ${item.label}`}
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          </div>

                          <input
                            type="text"
                            value={kop[item.key]}
                            onChange={(e) => updateKopText(item.key, e.target.value)}
                            placeholder={item.placeholder}
                            className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                          />
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>

                {/* Live Mini Preview */}
                <div className="rounded-lg border border-slate-300 bg-white p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-3">
                    Pratinjau Kop Sekolah & Judul Rapor
                  </p>
                  <div className="flex items-center justify-between border-b-2 border-black pb-3">
                    {form.logoKiri ? (
                      <img src={form.logoKiri} alt="Logo Kiri" className="h-14 w-14 object-contain shrink-0" />
                    ) : (
                      <SchoolCrest className="h-14 w-14 shrink-0" />
                    )}
                    <div className="flex-1 text-center text-black space-y-0.5 px-2">
                      {(['baris1', 'baris2', 'baris3', 'baris4', 'baris5'] as KopLineKey[]).map(
                        (k) => {
                          const text = kop[k];
                          if (!text.trim()) return null;
                          const st = kop.styles[k];
                          return (
                            <p
                              key={k}
                              style={{
                                fontWeight: st.bold ? 700 : 400,
                                fontStyle: st.italic ? 'italic' : 'normal',
                                fontSize: `${st.fontSize}px`,
                                lineHeight: 1.35,
                              }}
                              className="text-black"
                            >
                              {text}
                            </p>
                          );
                        }
                      )}
                    </div>
                    {form.logoKanan ? (
                      <img src={form.logoKanan} alt="Logo Kanan" className="h-14 w-14 object-contain shrink-0" />
                    ) : (
                      <SchoolCrest className="h-14 w-14 shrink-0" />
                    )}
                  </div>
                  <div className="mt-3 text-center text-black space-y-0.5">
                    {(['baris6', 'baris7'] as KopLineKey[]).map((k) => {
                      const text = kop[k];
                      if (!text.trim()) return null;
                      const st = kop.styles[k];
                      return (
                        <p
                          key={k}
                          style={{
                            fontWeight: st.bold ? 700 : 400,
                            fontStyle: st.italic ? 'italic' : 'normal',
                            fontSize: `${st.fontSize}px`,
                            lineHeight: 1.35,
                          }}
                          className="text-black"
                        >
                          {text}
                        </p>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Nama Kepala Sekolah
                  </label>
                  <input
                    type="text"
                    required
                    value={form.kepalaSekolah}
                    onChange={(e) => setForm({ ...form, kepalaSekolah: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    NIP Kepala Sekolah
                  </label>
                  <input
                    type="text"
                    value={form.nipKepalaSekolah}
                    onChange={(e) => setForm({ ...form, nipKepalaSekolah: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Tahun Pelajaran
                  </label>
                  <input
                    type="text"
                    required
                    value={form.tahunAjaran}
                    onChange={(e) => setForm({ ...form, tahunAjaran: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Semester
                  </label>
                  <select
                    value={form.semester}
                    onChange={(e) =>
                      setForm({ ...form, semester: e.target.value as 'Ganjil' | 'Genap' })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none bg-white"
                  >
                    <option value="Ganjil">Ganjil</option>
                    <option value="Genap">Genap</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Tanggal Pembagian Rapor
                  </label>
                  <input
                    type="text"
                    required
                    value={form.tanggalRapor}
                    onChange={(e) => setForm({ ...form, tanggalRapor: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-5 py-3.5 bg-slate-50 rounded-b-xl shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              Simpan Pengaturan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
