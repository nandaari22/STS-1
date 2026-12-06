import * as XLSX from 'xlsx';

export async function readExcelWorkbookSheet(
  file: File
): Promise<{ sheetName: string; rows: Array<Record<string, unknown>> }> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return { sheetName: '', rows: [] };
  const sheet = workbook.Sheets[firstSheetName];
  if (!sheet) return { sheetName: firstSheetName, rows: [] };
  return {
    sheetName: firstSheetName,
    rows: XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' }),
  };
}

export async function readExcelRows(file: File): Promise<Array<Record<string, unknown>>> {
  const { rows } = await readExcelWorkbookSheet(file);
  return rows;
}

export function downloadExcelTemplate(
  filename: string,
  sheetName: string,
  rows: Array<Record<string, unknown>>,
  colWidths?: number[]
) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  if (colWidths && colWidths.length > 0) {
    worksheet['!cols'] = colWidths.map((wch) => ({ wch }));
  }
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, filename);
}

export function normalizeHeader(key: string): string {
  return key
    .toLowerCase()
    .replace(/[_/.-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getCellValue(row: Record<string, unknown>, aliases: string[]): unknown {
  const entries = Object.entries(row);
  for (const alias of aliases) {
    const normAlias = normalizeHeader(alias);
    const match = entries.find(([k]) => normalizeHeader(k) === normAlias);
    if (match !== undefined) return match[1];
  }
  for (const alias of aliases) {
    const normAlias = normalizeHeader(alias);
    const match = entries.find(([k]) => normalizeHeader(k).includes(normAlias));
    if (match !== undefined) return match[1];
  }
  return '';
}

export function cellToString(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(val).trim();
}

export function formatExcelDate(val: unknown, fallback = '2014-01-01'): string {
  if (val === null || val === undefined || val === '') return fallback;
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof val === 'number') {
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const dmyMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return fallback;
}

export function parseTingkat(val: unknown): 7 | 8 | 9 | null {
  const s = cellToString(val).toUpperCase().replace(/^KELAS\s+/i, '').trim();
  if (s === '7' || s === 'VII') return 7;
  if (s === '8' || s === 'VIII') return 8;
  if (s === '9' || s === 'IX') return 9;
  return null;
}

export function parseJenisKelamin(val: unknown, defaultVal: 'L' | 'P' = 'L'): 'L' | 'P' {
  const s = cellToString(val).toLowerCase();
  if (!s) return defaultVal;
  if (s === 'p' || s.startsWith('perempuan') || s.startsWith('wanita') || s === 'pr') return 'P';
  if (s === 'l' || s.startsWith('laki') || s.startsWith('pria') || s === 'lk') return 'L';
  return defaultVal;
}

export function parseStatusKepegawaian(val: unknown): 'PNS' | 'PPPK' | 'GTY' {
  const s = cellToString(val).toUpperCase();
  if (s.includes('PPPK') || s.includes('P3K')) return 'PPPK';
  if (s.includes('GTY') || s.includes('HONOR') || s.includes('GTT')) return 'GTY';
  return 'PNS';
}

export function parseScoreCell(val: unknown): { value: number | null; error?: string } {
  if (val === null || val === undefined) return { value: null };
  const s = String(val).trim();
  if (s === '' || s === '-') return { value: null };
  const normalized = s.replace(',', '.');
  const num = Number(normalized);
  if (Number.isNaN(num)) {
    return { value: null, error: `Nilai "${s}" bukan angka` };
  }
  if (num < 0 || num > 100) {
    return { value: null, error: `Nilai ${num} di luar rentang 0-100` };
  }
  return { value: Math.round(num) };
}

export function normalizeClassName(name: string): string {
  return name.toLowerCase().replace(/[\s-]+/g, '').trim();
}
