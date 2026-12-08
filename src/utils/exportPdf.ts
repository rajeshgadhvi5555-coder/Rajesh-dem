import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface PdfTableInput {
  title: string;
  subtitle: string;
  dealershipName: string;
  headers: string[];
  rows: (string | number)[][];
  summaryLines?: { label: string; value: string }[];
  fileName: string;
}

export function exportTableToPdf(input: PdfTableInput) {
  const doc = new jsPDF({ orientation: input.headers.length > 6 ? 'landscape' : 'portrait' });

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 26, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text(`${input.dealershipName} — ${input.title}`, 14, 12);

  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(input.subtitle, 14, 20);

  let startY = 34;

  if (input.summaryLines && input.summaryLines.length > 0) {
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10);
    input.summaryLines.forEach((line) => {
      const wrapped = doc.splitTextToSize(`${line.label}: ${line.value}`, doc.internal.pageSize.getWidth() - 28);
      doc.text(wrapped, 14, startY);
      startY += wrapped.length * 5 + 2;
    });
    startY += 4;
  }

  autoTable(doc, {
    startY,
    head: [input.headers],
    body: input.rows.map((r) => r.map((c) => String(c))),
    styles: {
      fontSize: 8.5,
      cellPadding: 3,
      textColor: [15, 23, 42],
    },
    headStyles: {
      fillColor: [200, 16, 46],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 14, right: 14 },
  });

  const safeName = input.fileName.endsWith('.pdf') ? input.fileName : `${input.fileName}.pdf`;
  doc.save(safeName);
}
