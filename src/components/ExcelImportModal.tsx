import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { readExcelWorkbookSheet } from '../utils/excelImport';

export interface PreviewColumn {
  key: string;
  label: string;
  align?: 'left' | 'center' | 'right';
}

export interface ParsedImportRow<T> {
  rowNumber: number;
  status: 'new' | 'update' | 'error';
  message?: string;
  cells: Record<string, string>;
  payload?: T;
}

interface ExcelImportModalProps<T> {
  isOpen: boolean;
  title: string;
  subtitle: string;
  expectedColumns: string[];
  previewColumns: PreviewColumn[];
  onClose: () => void;
  onDownloadTemplate: () => void;
  validateWorkbook?: (rawRows: Array<Record<string, unknown>>, sheetName: string) => string | null;
  parseRows: (rawRows: Array<Record<string, unknown>>, sheetName: string) => Array<ParsedImportRow<T>>;
  onConfirmImport: (validPayloads: T[]) => void;
}

export function ExcelImportModal<T>({
  isOpen,
  title,
  subtitle,
  expectedColumns,
  previewColumns,
  onClose,
  onDownloadTemplate,
  validateWorkbook,
  parseRows,
  onConfirmImport,
}: ExcelImportModalProps<T>) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>('');
  const [parsedRows, setParsedRows] = useState<Array<ParsedImportRow<T>>>([]);
  const [readError, setReadError] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);

  if (!isOpen) return null;

  const resetFile = () => {
    setFileName('');
    setParsedRows([]);
    setReadError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    resetFile();
    onClose();
  };

  const processFile = async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !['xlsx', 'xls', 'csv'].includes(ext)) {
      setReadError('Format file tidak didukung. Gunakan file Excel (.xlsx, .xls) atau .csv.');
      setParsedRows([]);
      setFileName(file.name);
      return;
    }

    try {
      setReadError('');
      setFileName(file.name);
      const { sheetName, rows: rawRows } = await readExcelWorkbookSheet(file);
      if (rawRows.length === 0) {
        setReadError('File Excel kosong atau tidak memiliki baris data.');
        setParsedRows([]);
        return;
      }
      if (validateWorkbook) {
        const rejectionMessage = validateWorkbook(rawRows, sheetName);
        if (rejectionMessage) {
          setReadError(rejectionMessage);
          setParsedRows([]);
          return;
        }
      }
      const parsed = parseRows(rawRows, sheetName);
      setParsedRows(parsed);
    } catch (err) {
      setReadError(
        'Gagal membaca file Excel: ' + (err instanceof Error ? err.message : 'Format file tidak valid')
      );
      setParsedRows([]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const validPayloads = parsedRows
    .filter((r) => r.status !== 'error' && r.payload !== undefined)
    .map((r) => r.payload as T);

  const newCount = parsedRows.filter((r) => r.status === 'new').length;
  const updateCount = parsedRows.filter((r) => r.status === 'update').length;
  const errorCount = parsedRows.filter((r) => r.status === 'error').length;

  const handleConfirm = () => {
    if (validPayloads.length === 0) return;
    onConfirmImport(validPayloads);
    resetFile();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-4xl rounded-xl border border-slate-200 bg-white shadow-xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
              <p className="text-xs text-slate-600 mt-0.5">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Tutup modal impor Excel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Template & Format Info */}
          <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-blue-900">
                Format Kolom Excel (.xlsx / .xls / .csv)
              </p>
              <p className="text-xs text-blue-800/90">
                Kolom yang didukung: <span className="font-mono font-medium">{expectedColumns.join(', ')}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={onDownloadTemplate}
              className="inline-flex items-center gap-2 rounded-lg border border-blue-300 bg-white px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh Template Excel
            </button>
          </div>

          {/* Upload Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
              isDragging
                ? 'border-blue-600 bg-blue-50/70'
                : 'border-slate-300 bg-slate-50/60 hover:border-blue-400 hover:bg-slate-50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <Upload className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-900">
              {fileName ? `File dipilih: ${fileName}` : 'Klik untuk pilih file Excel atau seret ke sini'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Mendukung file Microsoft Excel (.xlsx, .xls) maupun CSV (.csv)
            </p>
          </div>

          {/* Read / Rejection Error */}
          {readError && (
            <div className="flex items-start justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3.5 text-xs text-rose-900">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                <div className="space-y-1">
                  <p className="font-semibold text-rose-900">Impor Tidak Dapat Diproses</p>
                  <p className="text-rose-800 leading-relaxed">{readError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={resetFile}
                className="text-xs font-medium text-rose-700 hover:text-rose-950 underline shrink-0"
              >
                Ganti File
              </button>
            </div>
          )}

          {/* Preview Summary + Table */}
          {parsedRows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-medium text-slate-700">
                    Total terbaca: <strong className="font-mono">{parsedRows.length}</strong> baris
                  </span>
                  {newCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {newCount} Data Baru
                    </span>
                  )}
                  {updateCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2.5 py-1 font-medium text-blue-700 border border-blue-200">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {updateCount} Pembaruan
                    </span>
                  )}
                  {errorCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2.5 py-1 font-medium text-rose-700 border border-rose-200">
                      <AlertCircle className="h-3.5 w-3.5" />
                      {errorCount} Bermasalah (dilewati)
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={resetFile}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 underline"
                >
                  Ganti File
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="max-h-64 overflow-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-blue-900 text-white font-semibold">
                      <tr>
                        <th className="px-3 py-2 w-12">Baris</th>
                        <th className="px-3 py-2 w-24">Status</th>
                        {previewColumns.map((col) => (
                          <th
                            key={col.key}
                            className={`px-3 py-2 ${
                              col.align === 'right'
                                ? 'text-right'
                                : col.align === 'center'
                                ? 'text-center'
                                : 'text-left'
                            }`}
                          >
                            {col.label}
                          </th>
                        ))}
                        <th className="px-3 py-2">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsedRows.map((row) => (
                        <tr
                          key={row.rowNumber}
                          className={
                            row.status === 'error'
                              ? 'bg-rose-50/70'
                              : row.status === 'update'
                              ? 'bg-blue-50/30'
                              : 'even:bg-slate-50/70'
                          }
                        >
                          <td className="px-3 py-2 font-mono tabular-nums text-slate-500">
                            {row.rowNumber}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            {row.status === 'new' && (
                              <span className="inline-block rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                Baru
                              </span>
                            )}
                            {row.status === 'update' && (
                              <span className="inline-block rounded bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
                                Perbarui
                              </span>
                            )}
                            {row.status === 'error' && (
                              <span className="inline-block rounded bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                                Gagal
                              </span>
                            )}
                          </td>
                          {previewColumns.map((col) => (
                            <td
                              key={col.key}
                              className={`px-3 py-2 text-slate-800 ${
                                col.align === 'right'
                                  ? 'text-right font-mono tabular-nums'
                                  : col.align === 'center'
                                  ? 'text-center font-mono tabular-nums'
                                  : 'text-left'
                              }`}
                            >
                              {row.cells[col.key] || '-'}
                            </td>
                          ))}
                          <td className="px-3 py-2 text-slate-600">
                            {row.message ? (
                              <span className={row.status === 'error' ? 'text-rose-700 font-medium' : ''}>
                                {row.message}
                              </span>
                            ) : (
                              'Siap diimpor'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-6 py-4 bg-slate-50/60">
          <p className="text-xs text-slate-500">
            {validPayloads.length > 0
              ? `${validPayloads.length} baris valid siap disimpan ke sistem.`
              : 'Pilih file Excel yang valid untuk melanjutkan.'}
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={validPayloads.length === 0}
              onClick={handleConfirm}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Upload className="h-4 w-4" />
              Impor {validPayloads.length > 0 ? `${validPayloads.length} Data` : 'Data'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
