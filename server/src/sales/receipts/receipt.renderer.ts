import PDFDocument = require('pdfkit');

export interface ReceiptPayment {
  paidDate: string; // YYYY-MM-DD
  method: string; // cash | mpesa | bank | other
  reference: string | null;
  amount: number;
}

export interface ReceiptLine {
  description: string;
  quantity: number;
  unit: string | null;
  unitPrice: number;
  total: number;
}

export interface ReceiptData {
  farmName: string;
  receiptNumber: string;
  voided: boolean;
  voidReason: string | null;
  saleDate: string; // YYYY-MM-DD
  dueDate: string | null;
  buyer: { name: string; phone: string | null; location: string | null };
  lines: ReceiptLine[];
  total: number;
  payments: ReceiptPayment[];
  totalPaid: number;
  balance: number;
  confirmation:
    | { kind: 'none' }
    | { kind: 'sms_code'; at: Date; phone: string }
    | { kind: 'manual'; at: Date; note: string | null };
  generatedAt: Date;
}

export interface ReceiptFonts {
  regular: string;
  bold: string;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const METHOD_LABEL: Record<string, string> = {
  cash: 'Cash',
  mpesa: 'M-Pesa',
  bank: 'Bank deposit',
  other: 'Other',
};

/** 2026-11-16 -> 16 Nov 2026 (pure string maths, no timezone surprises). */
export function fmtDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function fmtMoney(n: number): string {
  return `KES ${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtNairobi(d: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Nairobi',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
}

/** Last resort when no Unicode font is available: drop accents (names get altered). */
const fold = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function renderReceipt(
  data: ReceiptData,
  fonts: ReceiptFonts | null,
): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 48,
      info: { Title: `Sales receipt ${data.receiptNumber}`, Author: data.farmName },
    });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const t = (s: string): string => (fonts ? s : fold(s));
    const REG = fonts ? 'R' : 'Helvetica';
    const BOLD = fonts ? 'B' : 'Helvetica-Bold';
    if (fonts) {
      doc.registerFont('R', fonts.regular);
      doc.registerFont('B', fonts.bold);
    }

    const left = doc.page.margins.left;
    const right = doc.page.width - doc.page.margins.right;
    const width = right - left;
    const INK = '#1a1a1a';
    const MUTED = '#666666';
    const LINE = '#cccccc';

    const bottomLimit = () => doc.page.height - doc.page.margins.bottom - 40;
    const ensureSpace = (h: number) => {
      if (doc.y + h > bottomLimit()) doc.addPage();
    };
    const rule = () => {
      doc.moveTo(left, doc.y).lineTo(right, doc.y).strokeColor(LINE).lineWidth(0.5).stroke();
      doc.moveDown(0.5);
    };

    // ── Header ──────────────────────────────────────────────────────────────
    doc.fillColor(INK).font(BOLD).fontSize(18).text(t(data.farmName), left, 48, { width });
    doc.font(REG).fontSize(10).fillColor(MUTED).text('Sales receipt', left, doc.y + 2);
    const headTop = 48;
    doc.font(BOLD).fontSize(12).fillColor(INK).text(t(data.receiptNumber), left, headTop, { width, align: 'right' });
    doc.font(REG).fontSize(10).fillColor(MUTED).text(`Date: ${fmtDate(data.saleDate)}`, left, headTop + 18, { width, align: 'right' });
    doc.y = Math.max(doc.y, headTop + 40) + 10;
    rule();

    // ── Buyer ───────────────────────────────────────────────────────────────
    doc.font(BOLD).fontSize(9).fillColor(MUTED).text('SOLD TO', left, doc.y);
    doc.font(BOLD).fontSize(12).fillColor(INK).text(t(data.buyer.name), left, doc.y + 2, { width });
    const contact = [data.buyer.phone, data.buyer.location].filter(Boolean).join('  ·  ');
    if (contact) doc.font(REG).fontSize(10).fillColor(MUTED).text(t(contact), left, doc.y + 1, { width });
    doc.moveDown(0.8);

    // ── Item table ──────────────────────────────────────────────────────────
    const col = { desc: left, qty: left + width * 0.5, price: left + width * 0.68, amt: left + width * 0.84 };
    const colW = { desc: width * 0.48, qty: width * 0.16, price: width * 0.14, amt: width * 0.16 };
    const headY = doc.y;
    doc.font(BOLD).fontSize(9).fillColor(MUTED);
    doc.text('ITEM', col.desc, headY, { width: colW.desc });
    doc.text('QTY', col.qty, headY, { width: colW.qty, align: 'right' });
    doc.text('UNIT PRICE', col.price, headY, { width: colW.price, align: 'right' });
    doc.text('AMOUNT', col.amt, headY, { width: colW.amt, align: 'right' });
    doc.y = headY + 14;
    rule();

    for (const l of data.lines) {
      ensureSpace(30);
      const rowY = doc.y;
      const qtyText = `${l.quantity}${l.unit ? ' ' + l.unit : ''}`;
      doc.font(REG).fontSize(11).fillColor(INK);
      const descH = doc.heightOfString(t(l.description), { width: colW.desc });
      doc.text(t(l.description), col.desc, rowY, { width: colW.desc });
      doc.text(qtyText, col.qty, rowY, { width: colW.qty, align: 'right' });
      doc.text(fmtMoney(l.unitPrice), col.price, rowY, { width: colW.price, align: 'right' });
      doc.text(fmtMoney(l.total), col.amt, rowY, { width: colW.amt, align: 'right' });
      doc.y = rowY + Math.max(descH, 14) + 6;
    }
    doc.y += 2;
    rule();

    // ── Totals ──────────────────────────────────────────────────────────────
    const totalsX = left + width * 0.5;
    const totalsW = width * 0.5;
    const line = (label: string, value: string, bold = false) => {
      const y = doc.y;
      doc.font(bold ? BOLD : REG).fontSize(bold ? 12 : 11).fillColor(INK);
      doc.text(label, totalsX, y, { width: totalsW * 0.5 });
      doc.text(value, totalsX + totalsW * 0.5, y, { width: totalsW * 0.5, align: 'right' });
      doc.y = y + (bold ? 18 : 15);
    };
    line('Total', fmtMoney(data.total));
    line('Paid', fmtMoney(data.totalPaid));
    line('Balance due', fmtMoney(data.balance), true);
    if (data.balance > 0.001 && data.dueDate) {
      doc.font(REG).fontSize(10).fillColor(INK).text(`Payment due by ${fmtDate(data.dueDate)}`, totalsX, doc.y, {
        width: totalsW,
        align: 'right',
      });
      doc.moveDown(0.4);
    }
    doc.moveDown(0.8);

    // ── Payments ────────────────────────────────────────────────────────────
    ensureSpace(60);
    doc.font(BOLD).fontSize(9).fillColor(MUTED).text('PAYMENTS RECEIVED', left, doc.y);
    doc.moveDown(0.3);
    if (data.payments.length === 0) {
      doc.font(REG).fontSize(10).fillColor(MUTED).text('No payments recorded yet.', left, doc.y);
      doc.moveDown(0.6);
    } else {
      for (const p of data.payments) {
        ensureSpace(18);
        const y = doc.y;
        const how = [METHOD_LABEL[p.method] ?? p.method, p.reference].filter(Boolean).join('  ');
        doc.font(REG).fontSize(10).fillColor(INK);
        doc.text(fmtDate(p.paidDate), left, y, { width: width * 0.22 });
        doc.text(t(how), left + width * 0.22, y, { width: width * 0.5 });
        doc.text(fmtMoney(p.amount), left + width * 0.72, y, { width: width * 0.28, align: 'right' });
        doc.y = y + 15;
      }
      doc.moveDown(0.4);
    }
    rule();

    // ── Buyer confirmation ──────────────────────────────────────────────────
    ensureSpace(80);
    doc.font(BOLD).fontSize(9).fillColor(MUTED).text('BUYER CONFIRMATION', left, doc.y);
    doc.moveDown(0.3);
    const c = data.confirmation;
    let heading: string;
    let detail: string;
    if (c.kind === 'sms_code') {
      heading = 'Confirmed by the buyer';
      detail = `A code was sent to ${c.phone} and entered on ${fmtNairobi(c.at)} (East Africa Time), agreeing to the terms above.`;
    } else if (c.kind === 'manual') {
      heading = 'Recorded by the farm; not confirmed by a code';
      detail = `Recorded on ${fmtNairobi(c.at)} (East Africa Time).${c.note ? ' Note: ' + c.note : ''}`;
    } else {
      heading = 'Not confirmed by the buyer';
      detail = 'This is the farm’s own record of the sale. The buyer has not confirmed these terms.';
    }
    doc.font(BOLD).fontSize(11).fillColor(INK).text(t(heading), left, doc.y);
    doc.font(REG).fontSize(10).fillColor(INK).text(t(detail), left, doc.y + 2, { width });
    doc.moveDown(1);

    // ── Voided notice ───────────────────────────────────────────────────────
    if (data.voided) {
      ensureSpace(40);
      doc.font(BOLD).fontSize(12).fillColor('#b00020').text('THIS SALE HAS BEEN VOIDED', left, doc.y);
      if (data.voidReason) doc.font(REG).fontSize(10).text(t(`Reason: ${data.voidReason}`), left, doc.y + 2, { width });
      doc.moveDown(0.8);
    }

    // ── Footer ──────────────────────────────────────────────────────────────
    doc.font(REG).fontSize(8).fillColor(MUTED).text(
      `Generated ${fmtNairobi(data.generatedAt)} (East Africa Time) from the farm’s records. Payments and balance reflect the records at that moment.`,
      left,
      doc.page.height - doc.page.margins.bottom - 24,
      { width, align: 'center', lineBreak: true },
    );

    doc.end();
  });
}