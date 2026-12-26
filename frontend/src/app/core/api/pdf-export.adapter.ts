import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class PdfExportAdapter {
  async download(headers: string[], rows: unknown[][], title: string, filename: string, rtl = false): Promise<void> {
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
    const document = new jsPDF({ orientation: headers.length > 6 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
    document.setFontSize(16);
    document.setTextColor(31, 42, 55);
    document.text(title, rtl ? document.internal.pageSize.getWidth() - 40 : 40, 38, { align: rtl ? 'right' : 'left' });
    document.setFontSize(8);
    document.setTextColor(115, 126, 140);
    document.text(`Generated ${new Date().toLocaleString()}`, rtl ? document.internal.pageSize.getWidth() - 40 : 40, 54, { align: rtl ? 'right' : 'left' });
    autoTable(document, {
      head: [headers],
      body: rows.map(row => row.map(value => value === null || value === undefined ? '' : String(value))),
      startY: 68,
      styles: { fontSize: 8, cellPadding: 5, overflow: 'linebreak', halign: rtl ? 'right' : 'left' },
      headStyles: { fillColor: [255, 106, 0], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [247, 248, 250] },
      margin: { left: 40, right: 40 }
    });
    document.save(filename);
  }
}
