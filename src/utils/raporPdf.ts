import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { buildDefaultKopRapor, DEFAULT_KOP_STYLES } from '../data/seedData';
import { KopLineKey, KopLineStyle, SchoolDatabase, Student } from '../types/academic';

export type PaperSizeOption = 'A4' | 'F4';

export const PAPER_DIMENSIONS: Record<PaperSizeOption, { width: number; height: number; label: string }> = {
  A4: { width: 210, height: 297, label: 'A4 (210 × 297 mm)' },
  F4: { width: 215, height: 330, label: 'F4 / Folio (215 × 330 mm)' },
};

const DEFAULT_CREST_SVG = `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M32 4L56 13V31C56 44.5 45.8 55.9 32 60C18.2 55.9 8 44.5 8 31V13L32 4Z" fill="#eff6ff" stroke="#1e3a8a" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M32 9.5L50.5 16.5V30.5C50.5 41.2 42.6 50.3 32 54C21.4 50.3 13.5 41.2 13.5 30.5V16.5L32 9.5Z" stroke="#2563eb" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M21 25C24.5 23.5 28.5 24 32 26.5C35.5 24 39.5 23.5 43 25V39.5C39.5 38 35.5 38.5 32 41C28.5 38.5 24.5 38 21 39.5V25Z" fill="#ffffff" stroke="#1e3a8a" stroke-width="2" stroke-linejoin="round"/>
  <path d="M32 26.5V41" stroke="#1e3a8a" stroke-width="1.8" stroke-linecap="round"/>
  <circle cx="32" cy="18.5" r="2.8" fill="#d97706"/>
  <path d="M26 46H38" stroke="#d97706" stroke-width="2" stroke-linecap="round"/>
</svg>`;

function rasterizeImageToPng(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 192;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.clearRect(0, 0, size, size);
        const ratio = Math.min(size / (img.width || size), size / (img.height || size));
        const drawW = (img.width || size) * ratio;
        const drawH = (img.height || size) * ratio;
        const dx = (size - drawW) / 2;
        const dy = (size - drawH) / 2;
        ctx.drawImage(img, dx, dy, drawW, drawH);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function resolveLogoPng(customLogo?: string): Promise<string | null> {
  if (customLogo) {
    const png = await rasterizeImageToPng(customLogo);
    if (png) return png;
  }
  const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(DEFAULT_CREST_SVG)}`;
  return rasterizeImageToPng(svgDataUrl);
}

function getFontStyleName(st: KopLineStyle): 'normal' | 'bold' | 'italic' | 'bolditalic' {
  if (st.bold && st.italic) return 'bolditalic';
  if (st.bold) return 'bold';
  if (st.italic) return 'italic';
  return 'normal';
}

function sanitizePdfText(text: string): string {
  return text
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, '\u00B7');
}

function sanitizeFileSegment(text: string): string {
  return text.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
}

export async function exportRaporPdf(options: {
  db: SchoolDatabase;
  students: Student[];
  paperSize: PaperSizeOption;
  fileName?: string;
}): Promise<void> {
  const { db, students, paperSize, fileName } = options;
  if (students.length === 0) return;

  const isF4 = paperSize === 'F4';
  const { width: pageW, height: pageH } = PAPER_DIMENSIONS[paperSize];
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [pageW, pageH],
  });

  const marginX = 14;
  const contentW = pageW - marginX * 2;
  const kop = db.profile.kopRapor || buildDefaultKopRapor(db.profile);
  const sortedSubjects = [...db.subjects].sort((a, b) => a.urutan - b.urutan);
  const wajibSubjects = sortedSubjects.filter((s) => s.kelompok === 'Mata Pelajaran Wajib');
  const mulokSubjects = sortedSubjects.filter((s) => s.kelompok === 'Muatan Lokal');

  const [logoKiriPng, logoKananPng] = await Promise.all([
    resolveLogoPng(db.profile.logoKiri),
    resolveLogoPng(db.profile.logoKanan),
  ]);

  students.forEach((student, studentIndex) => {
    if (studentIndex > 0) {
      doc.addPage([pageW, pageH], 'portrait');
    }

    const classroom = db.classes.find((c) => c.id === student.kelasId);
    const waliKelas = db.teachers.find((t) => t.id === classroom?.waliKelasId);
    const attendance = db.attendance[student.id] || {
      studentId: student.id,
      sakit: 0,
      izin: 0,
      alpha: 0,
      catatanWaliKelas: 'Menunjukkan sikap belajar yang baik dan disiplin.',
    };

    let y = isF4 ? 13 : 11;

    // Konstanta konversi agar proporsi dan jarak baris 1-7 di PDF persis seperti pratinjau layar
    const PT_TO_MM = 25.4 / 72;
    const PX_TO_PT = 0.7;
    const LINE_HEIGHT_RATIO = 1.35;
    const PARA_GAP_MM = 0.5; // setara space-y-0.5 (2px)

    const buildKopItems = (keys: KopLineKey[], maxWidth: number) => {
      const items: Array<{
        lines: string[];
        ptSize: number;
        fontMm: number;
        fontStyle: 'normal' | 'bold' | 'italic' | 'bolditalic';
        lineBoxH: number;
      }> = [];

      keys.forEach((key) => {
        const raw = kop[key];
        if (!raw || !raw.trim()) return;
        const st = kop.styles?.[key] || DEFAULT_KOP_STYLES[key];
        const ptSize = Math.max(6, Math.min(22, st.fontSize * PX_TO_PT));
        const fontMm = ptSize * PT_TO_MM;
        const lineBoxH = fontMm * LINE_HEIGHT_RATIO;
        const fontStyle = getFontStyleName(st);
        doc.setFont('helvetica', fontStyle);
        doc.setFontSize(ptSize);
        const wrapped = doc.splitTextToSize(sanitizePdfText(raw.trim()), maxWidth) as string[];
        items.push({ lines: wrapped, ptSize, fontMm, fontStyle, lineBoxH });
      });

      return items;
    };

    const drawCenteredKopItems = (
      items: ReturnType<typeof buildKopItems>,
      startY: number,
      centerXPos: number
    ): number => {
      let cursorY = startY;
      items.forEach((item, idx) => {
        if (idx > 0) {
          cursorY += PARA_GAP_MM;
        }
        doc.setFont('helvetica', item.fontStyle);
        doc.setFontSize(item.ptSize);
        doc.setTextColor(0, 0, 0);
        item.lines.forEach((line) => {
          // Pusatkan teks secara vertikal di dalam line-box (line-height 1.35)
          const baselineY = cursorY + item.lineBoxH / 2 + item.fontMm * 0.34;
          doc.text(line, centerXPos, baselineY, { align: 'center' });
          cursorY += item.lineBoxH;
        });
      });
      return cursorY;
    };

    // 1. Kop Sekolah (Baris 1 - 5) dengan Logo Kiri dan Kanan
    const logoSize = 16;
    const kopStartY = y;
    const textMaxW = contentW - (logoSize + 4) * 2;
    const centerX = pageW / 2;

    const kopLinesToDraw = buildKopItems(
      ['baris1', 'baris2', 'baris3', 'baris4', 'baris5'],
      textMaxW
    );

    const totalKopTextH = kopLinesToDraw.reduce((acc, item, idx) => {
      const gap = idx > 0 ? PARA_GAP_MM : 0;
      return acc + gap + item.lines.length * item.lineBoxH;
    }, 0);
    const kopRowH = Math.max(logoSize, totalKopTextH);
    const kopEndY = kopStartY + kopRowH + 3.4; // setara pb-3.5 sebelum garis ganda

    const textStartY = kopStartY + (kopRowH - totalKopTextH) / 2;
    drawCenteredKopItems(kopLinesToDraw, textStartY, centerX);

    const logoTopY = kopStartY + (kopRowH - logoSize) / 2;
    if (logoKiriPng) {
      doc.addImage(logoKiriPng, 'PNG', marginX, logoTopY, logoSize, logoSize);
    }
    if (logoKananPng) {
      doc.addImage(logoKananPng, 'PNG', pageW - marginX - logoSize, logoTopY, logoSize, logoSize);
    }

    // Garis ganda di bawah Kop
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.65);
    doc.line(marginX, kopEndY, pageW - marginX, kopEndY);
    doc.setLineWidth(0.25);
    doc.line(marginX, kopEndY + 1.1, pageW - marginX, kopEndY + 1.1);

    // 2. Judul Dokumen (Baris 6 - 7) dengan jarak mt-4 dari garis ganda
    const titleStartY = kopEndY + 1.1 + 3.9;
    const titleLinesToDraw = buildKopItems(['baris6', 'baris7'], contentW);
    const titleEndY =
      titleLinesToDraw.length > 0
        ? drawCenteredKopItems(titleLinesToDraw, titleStartY, centerX)
        : titleStartY;

    // Jarak mt-5 sebelum garis atas blok identitas siswa
    y = titleEndY + 4.9;

    // 3. Identitas Peserta Didik (sejajar dan rapi dengan pembatas atas/bawah simetris)
    doc.setLineWidth(0.35);
    doc.line(marginX, y, pageW - marginX, y);
    y += 4.6;

    const leftLabelX = marginX;
    const leftColonX = marginX + 34;
    const leftValX = marginX + 36.5;

    const rightLabelX = marginX + contentW * 0.56;
    const rightColonX = rightLabelX + 29;
    const rightValX = rightLabelX + 31.5;
    const leftValMaxW = rightLabelX - leftValX - 4;
    const rightValMaxW = pageW - marginX - rightValX;

    const idRows = [
      {
        lLabel: 'Nama Peserta Didik',
        lVal: sanitizePdfText(student.nama),
        lBold: true,
        rLabel: 'Kelas / Fase',
        rVal: `${classroom?.namaKelas || '-'} / Fase D`,
        rBold: true,
      },
      {
        lLabel: 'NIS / NISN',
        lVal: `${student.nis} / ${student.nisn}`,
        lBold: false,
        rLabel: 'Semester',
        rVal: db.profile.semester,
        rBold: false,
      },
      {
        lLabel: 'Nama Sekolah',
        lVal: sanitizePdfText(db.profile.namaSekolah),
        lBold: false,
        rLabel: 'Tahun Pelajaran',
        rVal: db.profile.tahunAjaran,
        rBold: false,
      },
    ];

    doc.setFontSize(8.5);
    const idRowStep = isF4 ? 5.0 : 4.6;
    idRows.forEach((r) => {
      doc.setFont('helvetica', 'normal');
      doc.text(r.lLabel, leftLabelX, y);
      doc.setFont('helvetica', 'bold');
      doc.text(':', leftColonX, y);
      doc.setFont('helvetica', r.lBold ? 'bold' : 'normal');
      const leftWrapped = doc.splitTextToSize(r.lVal, leftValMaxW) as string[];
      doc.text(leftWrapped[0] || '-', leftValX, y);

      doc.setFont('helvetica', 'normal');
      doc.text(r.rLabel, rightLabelX, y);
      doc.setFont('helvetica', 'bold');
      doc.text(':', rightColonX, y);
      doc.setFont('helvetica', r.rBold ? 'bold' : 'normal');
      const rightWrapped = doc.splitTextToSize(r.rVal, rightValMaxW) as string[];
      doc.text(rightWrapped[0] || '-', rightValX, y);
      y += idRowStep;
    });

    // Bottom line with symmetric gap below last identity row
    doc.line(marginX, y - 1.3, pageW - marginX, y - 1.3);
    y += isF4 ? 6.5 : 5.5;

    // 4. Bagian A: Tabel Nilai TP & STS
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(0, 0, 0);
    doc.text(
      'A. Capaian Nilai Tujuan Pembelajaran (TP) & Sumatif Tengah Semester (STS)',
      marginX,
      y
    );
    y += 3;

    let totalTp1 = 0;
    let countTp1 = 0;
    let totalTp2 = 0;
    let countTp2 = 0;
    let totalTp3 = 0;
    let countTp3 = 0;
    let totalSts = 0;
    let countSts = 0;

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
        totalSts += g.nilai;
        countSts += 1;
      }
    });

    type TableCellConfig =
      | string
      | {
          content: string;
          colSpan?: number;
          styles?: Record<string, unknown>;
        };

    const tableBody: TableCellConfig[][] = [];

    tableBody.push([
      {
        content: 'Kelompok Mata Pelajaran Wajib',
        colSpan: 6,
        styles: {
          fillColor: [241, 245, 249],
          fontStyle: 'bold',
          halign: 'left',
        },
      },
    ]);

    wajibSubjects.forEach((sub, idx) => {
      const grade = db.grades[`${student.id}__${sub.id}`];
      const tp1 = grade?.tp1 ?? null;
      const tp2 = grade?.tp2 ?? null;
      const tp3 = grade?.tp3 ?? null;
      const sts = grade?.nilai ?? null;

      tableBody.push([
        { content: String(idx + 1), styles: { halign: 'center' } },
        { content: sanitizePdfText(sub.nama), styles: { halign: 'left' } },
        { content: tp1 !== null ? String(tp1) : '-', styles: { halign: 'center' } },
        { content: tp2 !== null ? String(tp2) : '-', styles: { halign: 'center' } },
        { content: tp3 !== null ? String(tp3) : '-', styles: { halign: 'center' } },
        {
          content: sts !== null ? String(sts) : '-',
          styles: {
            halign: 'center',
            fontStyle: 'bold',
            textColor: [0, 0, 0],
          },
        },
      ]);
    });

    if (mulokSubjects.length > 0) {
      tableBody.push([
        {
          content: 'Muatan Lokal',
          colSpan: 6,
          styles: {
            fillColor: [241, 245, 249],
            fontStyle: 'bold',
            halign: 'left',
          },
        },
      ]);

      mulokSubjects.forEach((sub, idx) => {
        const grade = db.grades[`${student.id}__${sub.id}`];
        const tp1 = grade?.tp1 ?? null;
        const tp2 = grade?.tp2 ?? null;
        const tp3 = grade?.tp3 ?? null;
        const sts = grade?.nilai ?? null;

        tableBody.push([
          { content: String(wajibSubjects.length + idx + 1), styles: { halign: 'center' } },
          { content: sanitizePdfText(sub.nama), styles: { halign: 'left' } },
          { content: tp1 !== null ? String(tp1) : '-', styles: { halign: 'center' } },
          { content: tp2 !== null ? String(tp2) : '-', styles: { halign: 'center' } },
          { content: tp3 !== null ? String(tp3) : '-', styles: { halign: 'center' } },
          {
            content: sts !== null ? String(sts) : '-',
            styles: {
              halign: 'center',
              fontStyle: 'bold',
              textColor: [0, 0, 0],
            },
          },
        ]);
      });
    }

    tableBody.push([
      {
        content: 'Rata-Rata Nilai',
        colSpan: 2,
        styles: { fillColor: [241, 245, 249], fontStyle: 'bold', halign: 'right' },
      },
      {
        content: countTp1 > 0 ? (totalTp1 / countTp1).toFixed(1) : '-',
        styles: { fillColor: [241, 245, 249], fontStyle: 'bold', halign: 'center' },
      },
      {
        content: countTp2 > 0 ? (totalTp2 / countTp2).toFixed(1) : '-',
        styles: { fillColor: [241, 245, 249], fontStyle: 'bold', halign: 'center' },
      },
      {
        content: countTp3 > 0 ? (totalTp3 / countTp3).toFixed(1) : '-',
        styles: { fillColor: [241, 245, 249], fontStyle: 'bold', halign: 'center' },
      },
      {
        content: countSts > 0 ? (totalSts / countSts).toFixed(1) : '-',
        styles: { fillColor: [241, 245, 249], fontStyle: 'bold', halign: 'center' },
      },
    ]);

    const tablePadY = isF4 ? 2.1 : 1.6;
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'grid',
      head: [['No', 'Mata Pelajaran', 'TP 1', 'TP 2', 'TP 3', 'STS']],
      body: tableBody as never,
      styles: {
        font: 'helvetica',
        fontSize: isF4 ? 8.5 : 8.2,
        textColor: [0, 0, 0],
        lineColor: [0, 0, 0],
        lineWidth: 0.25,
        cellPadding: { top: tablePadY, right: 2.5, bottom: tablePadY, left: 2.5 },
        valign: 'middle',
      },
      headStyles: {
        fillColor: [226, 232, 240],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        halign: 'center',
      },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: contentW - 10 - 18 * 3 - 20, halign: 'left' },
        2: { cellWidth: 18, halign: 'center' },
        3: { cellWidth: 18, halign: 'center' },
        4: { cellWidth: 18, halign: 'center' },
        5: { cellWidth: 20, halign: 'center' },
      },
    });

    const finalTableY =
      (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 85;
    y = finalTableY + (isF4 ? 7.5 : 6);

    // 5. Bagian B (Ketidakhadiran) & Bagian C (Catatan Wali Kelas)
    const leftBoxW = contentW * 0.42;
    const gapBox = 6;
    const rightBoxX = marginX + leftBoxW + gapBox;
    const rightBoxW = contentW - leftBoxW - gapBox;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.6);
    doc.setTextColor(0, 0, 0);
    doc.text('B. Ketidakhadiran', marginX, y);
    doc.text('C. Catatan Wali Kelas', rightBoxX, y);

    const boxStartY = y + 3;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    const noteText = sanitizePdfText(attendance.catatanWaliKelas || '-');
    const noteLines = doc.splitTextToSize(noteText, rightBoxW - 6) as string[];
    const neededNoteH = noteLines.length * 3.9 + 5.5;

    const attPadY = isF4 ? 1.9 : 1.6;
    autoTable(doc, {
      startY: boxStartY,
      margin: { left: marginX, right: pageW - marginX - leftBoxW },
      tableWidth: leftBoxW,
      theme: 'grid',
      body: [
        [
          { content: 'Sakit', styles: { halign: 'left' } },
          { content: `${attendance.sakit} hari`, styles: { halign: 'right', fontStyle: 'bold' } },
        ],
        [
          { content: 'Izin', styles: { halign: 'left' } },
          { content: `${attendance.izin} hari`, styles: { halign: 'right', fontStyle: 'bold' } },
        ],
        [
          { content: 'Tanpa Keterangan (Alpha)', styles: { halign: 'left' } },
          { content: `${attendance.alpha} hari`, styles: { halign: 'right', fontStyle: 'bold' } },
        ],
      ],
      styles: {
        font: 'helvetica',
        fontSize: 8.2,
        textColor: [0, 0, 0],
        lineColor: [0, 0, 0],
        lineWidth: 0.25,
        cellPadding: { top: attPadY, right: 2.8, bottom: attPadY, left: 2.8 },
        valign: 'middle',
      },
    });

    const attEndY =
      (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? boxStartY + 18;
    const boxH = Math.max(attEndY - boxStartY, neededNoteH, 18);

    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.25);
    doc.rect(rightBoxX, boxStartY, rightBoxW, boxH);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.text(noteLines, rightBoxX + 3, boxStartY + 5);

    y = boxStartY + boxH + (isF4 ? 10 : 8);

    // 6. Blok Tanda Tangan (otomatis pindah halaman hanya jika benar-benar tidak muat)
    const sigDrop = isF4 ? 19 : 16.5;
    const sigMidGap = isF4 ? 10 : 7.5;
    const totalSigHeight = 4.4 + sigDrop + 4.4 + sigMidGap + 4.4 + sigDrop + 4.4;

    if (y + totalSigHeight > pageH - 10) {
      doc.addPage([pageW, pageH], 'portrait');
      y = 18;
    }

    const col1X = marginX + contentW * 0.25;
    const col2X = marginX + contentW * 0.75;

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.text('Mengetahui,', col1X, y, { align: 'center' });
    doc.text(
      sanitizePdfText(`${db.profile.kota}, ${db.profile.tanggalRapor}`),
      col2X,
      y,
      { align: 'center' }
    );

    y += 4.4;
    doc.setFont('helvetica', 'bold');
    doc.text('Orang Tua / Wali Peserta Didik', col1X, y, { align: 'center' });
    doc.text(sanitizePdfText(`Wali Kelas ${classroom?.namaKelas || ''}`), col2X, y, {
      align: 'center',
    });

    y += sigDrop;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    const parentLine = '........................................';
    doc.text(parentLine, col1X, y, { align: 'center' });

    const waliName = sanitizePdfText(waliKelas?.nama || '........................................');
    doc.text(waliName, col2X, y, { align: 'center' });
    const waliNameW = doc.getTextWidth(waliName);
    doc.setLineWidth(0.3);
    doc.line(col2X - waliNameW / 2, y + 1.1, col2X + waliNameW / 2, y + 1.1);

    y += 4.4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`NIP. ${waliKelas?.nip || '-'}`, col2X, y, { align: 'center' });

    y += sigMidGap;
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.text('Mengetahui,', centerX, y, { align: 'center' });
    y += 4.4;
    doc.setFont('helvetica', 'bold');
    doc.text('Kepala Sekolah', centerX, y, { align: 'center' });

    y += sigDrop;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    const kepsekName = sanitizePdfText(
      db.profile.kepalaSekolah || '........................................'
    );
    doc.text(kepsekName, centerX, y, { align: 'center' });
    const kepsekW = doc.getTextWidth(kepsekName);
    doc.line(centerX - kepsekW / 2, y + 1.1, centerX + kepsekW / 2, y + 1.1);

    y += 4.4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`NIP. ${db.profile.nipKepalaSekolah || '-'}`, centerX, y, { align: 'center' });
  });

  const defaultName =
    students.length === 1
      ? `Rapor_STS_${sanitizeFileSegment(students[0].nama)}_${paperSize}.pdf`
      : `Rapor_STS_Kelas_${sanitizeFileSegment(
          db.classes.find((c) => c.id === students[0].kelasId)?.namaKelas || 'Semua'
        )}_${paperSize}.pdf`;

  doc.save(fileName || defaultName);
}
