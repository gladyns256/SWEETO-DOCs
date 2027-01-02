import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Eye,
  FilePenLine,
  ImagePlus,
  Loader2,
  MessageCircle,
  PenTool,
  Plus,
  Printer,
  Receipt,
  Stamp,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { ProfileDefaults, UILocale } from '../types/cv';
import { triggerBlobDownload } from '../utils/documentConverter';
import { shareRealFile } from '../utils/shareDocument';

type InvoiceDocKind = 'invoice' | 'quote' | 'receipt';
type CurrencyCode = 'XOF' | 'EUR' | 'USD' | 'GHS' | 'NGN';

interface LineItem {
  id: string;
  description: string;
  qty: number;
  unitPrice: number;
}

const CURRENCIES: Record<CurrencyCode, { symbol: string; label: string; suffix: boolean }> = {
  XOF: { symbol: 'FCFA', label: 'FCFA (XOF)', suffix: true },
  EUR: { symbol: '€', label: 'EUR (€)', suffix: true },
  USD: { symbol: '$', label: 'USD ($)', suffix: false },
  GHS: { symbol: 'GHS', label: 'GHS (₵)', suffix: false },
  NGN: { symbol: 'NGN', label: 'NGN (₦)', suffix: false },
};

const ACCENTS = [
  { hex: '#1D4ED8', bg: 'bg-blue-700', name: 'Royal Blue' },
  { hex: '#0F244D', bg: 'bg-[#0F244D]', name: 'Deep Navy' },
  { hex: '#047857', bg: 'bg-emerald-700', name: 'Emerald' },
  { hex: '#1E293B', bg: 'bg-slate-800', name: 'Charcoal' },
  { hex: '#9F1239', bg: 'bg-rose-800', name: 'Burgundy' },
];

function formatMoney(amount: number, currency: CurrencyCode, isFr: boolean): string {
  const meta = CURRENCIES[currency];
  const rounded = currency === 'XOF' ? Math.round(amount) : Number(amount.toFixed(2));
  const formatted = rounded.toLocaleString(isFr ? 'fr-FR' : 'en-US', {
    minimumFractionDigits: currency === 'XOF' ? 0 : 2,
    maximumFractionDigits: currency === 'XOF' ? 0 : 2,
  });
  return meta.suffix ? `${formatted} ${meta.symbol}` : `${meta.symbol} ${formatted}`;
}

function toWinAnsiSafe(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2013|\u2014/g, '-')
    .replace(/\u202F|\u00A0/g, ' ')
    .replace(/\u0153/g, 'oe')
    .replace(/\u0152/g, 'OE')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, ' ');
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [0.11, 0.3, 0.85];
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function normalizeImageToPngDataUrl(file: File, removeWhite = false): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 480;
        const scale = Math.min(1, maxW / img.width);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        if (removeWhite) {
          const data = ctx.getImageData(0, 0, w, h);
          const d = data.data;
          for (let i = 0; i < d.length; i += 4) {
            const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            const diff = Math.max(Math.abs(d[i] - d[i + 1]), Math.abs(d[i + 1] - d[i + 2]));
            if (lum > 228 && diff < 25) d[i + 3] = 0;
          }
          ctx.putImageData(data, 0, 0);
        }
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('Invalid image'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

export interface InvoiceStudioModalProps {
  locale: UILocale;
  profileDefaults?: ProfileDefaults;
  onRequestPaidExport?: (
    docId: string,
    title: string,
    actionLabel: string,
    isPrint: boolean,
    execute: () => void | Promise<void>
  ) => void;
  onClose: () => void;
  onNotify?: (message: string, tone?: 'neutral' | 'error') => void;
}

export const InvoiceStudioModal: React.FC<InvoiceStudioModalProps> = ({
  locale,
  profileDefaults,
  onRequestPaidExport,
  onClose,
  onNotify,
}) => {
  const isFr = locale === 'fr';
  const [docKind, setDocKind] = useState<InvoiceDocKind>('invoice');
  const [currency, setCurrency] = useState<CurrencyCode>('XOF');
  const [accentHex, setAccentHex] = useState('#1D4ED8');
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');

  // Business / From
  const [logoDataUrl, setLogoDataUrl] = useState('');
  const [businessName, setBusinessName] = useState(() =>
    [profileDefaults?.firstName, profileDefaults?.lastName].filter(Boolean).join(' ') || ''
  );
  const [businessPhone, setBusinessPhone] = useState(() => profileDefaults?.phone || '');
  const [businessEmail, setBusinessEmail] = useState(() => profileDefaults?.email || '');
  const [businessAddress, setBusinessAddress] = useState(() =>
    [profileDefaults?.address, profileDefaults?.city].filter(Boolean).join(', ')
  );

  // Client / To
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientAddress, setClientAddress] = useState('');

  // Metadata
  const todayIso = new Date().toISOString().slice(0, 10);
  const [docNumber, setDocNumber] = useState(() => `FAC-${new Date().getFullYear()}-001`);
  const [issueDate, setIssueDate] = useState(todayIso);
  const [dueDate, setDueDate] = useState('');

  // Line items
  const [items, setItems] = useState<LineItem[]>([
    {
      id: 'item_1',
      description: isFr ? 'Prestation de service / Produit' : 'Service or Product Description',
      qty: 1,
      unitPrice: 25000,
    },
  ]);

  // Tax, Discount, Payment, Stamp & Signature
  const [taxEnabled, setTaxEnabled] = useState(false);
  const [taxRate, setTaxRate] = useState(18);
  const [discountEnabled, setDiscountEnabled] = useState(false);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [paymentNote, setPaymentNote] = useState(
    isFr
      ? 'Paiement accepté : Wave, Orange Money, MTN MoMo, Moov Money ou Espèces.'
      : 'Payment methods: Wave, Orange Money, MTN MoMo, Moov Money, or Cash.'
  );
  const [paidStamp, setPaidStamp] = useState(false);
  const [signatureDataUrl, setSignatureDataUrl] = useState('');
  const [sigModalOpen, setSigModalOpen] = useState(false);
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sigDrawingRef = useRef(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !sigModalOpen) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, sigModalOpen]);

  const switchDocKind = (next: InvoiceDocKind) => {
    setDocKind(next);
    const yr = new Date().getFullYear();
    const prefix = next === 'invoice' ? 'FAC' : next === 'quote' ? 'DEV' : 'REC';
    setDocNumber((prev) => prev.replace(/^(FAC|DEV|REC|INV|QUO)/i, prefix) || `${prefix}-${yr}-001`);
    if (next === 'receipt') setPaidStamp(true);
  };

  const docTitleLabel =
    docKind === 'invoice'
      ? isFr
        ? 'FACTURE'
        : 'INVOICE'
      : docKind === 'quote'
      ? isFr
        ? 'DEVIS'
        : 'QUOTE'
      : isFr
      ? 'REÇU'
      : 'RECEIPT';

  const totals = useMemo(() => {
    const subtotal = items.reduce(
      (sum, it) => sum + Math.max(0, Number(it.qty) || 0) * Math.max(0, Number(it.unitPrice) || 0),
      0
    );
    const discount = discountEnabled ? Math.max(0, Math.min(subtotal, Number(discountAmount) || 0)) : 0;
    const taxable = Math.max(0, subtotal - discount);
    const tax = taxEnabled ? taxable * (Math.max(0, Number(taxRate) || 0) / 100) : 0;
    const total = taxable + tax;
    return { subtotal, discount, tax, total };
  }, [items, taxEnabled, taxRate, discountEnabled, discountAmount]);

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { id: `item_${Date.now().toString(36)}`, description: '', qty: 1, unitPrice: 0 },
    ]);
  };

  const updateItem = (id: string, patch: Partial<LineItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeItem = (id: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));
  };

  // Signature pad
  const getSigPt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = sigCanvasRef.current;
    if (!c) return { x: 0, y: 0 };
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };

  const buildPdfBlob = async (): Promise<{ blob: Blob; fileName: string }> => {
    const pdfDoc = await PDFDocument.create();
      const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const pageW = 595.28;
      const pageH = 841.89;
      const marginX = 48;
      const [ar, ag, ab] = hexToRgbTuple(accentHex);
      const accentColor = rgb(ar, ag, ab);
      const navy = rgb(0.06, 0.14, 0.3);
      const bodyInk = rgb(0.12, 0.16, 0.23);
      const muted = rgb(0.42, 0.48, 0.56);

      const page = pdfDoc.addPage([pageW, pageH]);
      page.drawRectangle({ x: 0, y: pageH - 10, width: pageW, height: 10, color: accentColor });

      let headerY = pageH - 52;
      if (logoDataUrl) {
        try {
          const logoImg = await pdfDoc.embedPng(dataUrlToUint8Array(logoDataUrl));
          const dims = logoImg.scale(0.35);
          const drawH = Math.min(48, dims.height);
          const drawW = Math.min(130, (dims.width / Math.max(1, dims.height)) * drawH);
          page.drawImage(logoImg, { x: marginX, y: headerY - drawH + 14, width: drawW, height: drawH });
          headerY -= drawH + 8;
        } catch {
          // Ignore invalid logo
        }
      }

      // Business Info left
      const bizLines = [businessName || 'SWEETO DOCs', businessAddress, businessPhone, businessEmail].filter(Boolean);
      let leftY = headerY;
      bizLines.forEach((line, i) => {
        page.drawText(toWinAnsiSafe(line).slice(0, 56), {
          x: marginX,
          y: leftY,
          size: i === 0 ? 14 : 9.5,
          font: i === 0 ? bold : regular,
          color: i === 0 ? navy : muted,
        });
        leftY -= i === 0 ? 18 : 13;
      });

      // Document Title + Number right
      const titleText = toWinAnsiSafe(docTitleLabel);
      const titleW = bold.widthOfTextAtSize(titleText, 22);
      page.drawText(titleText, {
        x: pageW - marginX - titleW,
        y: pageH - 54,
        size: 22,
        font: bold,
        color: accentColor,
      });

      const rightMeta = [
        `N° ${docNumber}`,
        `${isFr ? 'Date' : 'Date'}: ${issueDate}`,
        dueDate ? `${isFr ? 'Échéance' : 'Due'}: ${dueDate}` : '',
      ].filter(Boolean);
      let rightY = pageH - 76;
      rightMeta.forEach((line) => {
        const safe = toWinAnsiSafe(line);
        const w = regular.widthOfTextAtSize(safe, 9.5);
        page.drawText(safe, { x: pageW - marginX - w, y: rightY, size: 9.5, font: regular, color: muted });
        rightY -= 14;
      });

      // Client Box
      let y = Math.min(leftY, rightY) - 18;
      page.drawRectangle({
        x: marginX,
        y: y - 54,
        width: pageW - marginX * 2,
        height: 62,
        color: rgb(0.96, 0.975, 1),
        borderColor: rgb(0.86, 0.9, 0.97),
        borderWidth: 0.8,
      });
      page.drawText(toWinAnsiSafe(isFr ? 'FACTURÉ À / CLIENT' : 'BILL TO / CLIENT'), {
        x: marginX + 12,
        y: y - 8,
        size: 8.5,
        font: bold,
        color: accentColor,
      });
      page.drawText(toWinAnsiSafe(clientName || (isFr ? 'Client' : 'Client Name')).slice(0, 64), {
        x: marginX + 12,
        y: y - 24,
        size: 11.5,
        font: bold,
        color: navy,
      });
      const clientSub = [clientPhone, clientAddress].filter(Boolean).join(' · ');
      if (clientSub) {
        page.drawText(toWinAnsiSafe(clientSub).slice(0, 82), {
          x: marginX + 12,
          y: y - 40,
          size: 9.5,
          font: regular,
          color: muted,
        });
      }

      // Items Table Header
      y -= 82;
      const tableW = pageW - marginX * 2;
      page.drawRectangle({ x: marginX, y: y - 6, width: tableW, height: 24, color: navy });
      const colDesc = marginX + 10;
      const colQty = marginX + tableW * 0.56;
      const colUnit = marginX + tableW * 0.69;
      const colTotal = marginX + tableW * 0.85;

      page.drawText(toWinAnsiSafe(isFr ? 'DESCRIPTION' : 'DESCRIPTION'), {
        x: colDesc,
        y: y + 2,
        size: 8.5,
        font: bold,
        color: rgb(1, 1, 1),
      });
      page.drawText(toWinAnsiSafe(isFr ? 'QTÉ' : 'QTY'), {
        x: colQty,
        y: y + 2,
        size: 8.5,
        font: bold,
        color: rgb(1, 1, 1),
      });
      page.drawText(toWinAnsiSafe(isFr ? 'P.U.' : 'PRICE'), {
        x: colUnit,
        y: y + 2,
        size: 8.5,
        font: bold,
        color: rgb(1, 1, 1),
      });
      page.drawText('TOTAL', {
        x: colTotal,
        y: y + 2,
        size: 8.5,
        font: bold,
        color: rgb(1, 1, 1),
      });

      y -= 26;
      items.forEach((it, idx) => {
        if (y < 180) return;
        const rowTotal = (Number(it.qty) || 0) * (Number(it.unitPrice) || 0);
        if (idx % 2 === 1) {
          page.drawRectangle({ x: marginX, y: y - 6, width: tableW, height: 22, color: rgb(0.98, 0.99, 1) });
        }
        page.drawText(toWinAnsiSafe(it.description || '-').slice(0, 48), {
          x: colDesc,
          y,
          size: 9.5,
          font: regular,
          color: bodyInk,
        });
        page.drawText(String(it.qty || 0), { x: colQty, y, size: 9.5, font: regular, color: bodyInk });
        page.drawText(toWinAnsiSafe(formatMoney(it.unitPrice || 0, currency, isFr)), {
          x: colUnit,
          y,
          size: 9,
          font: regular,
          color: bodyInk,
        });
        page.drawText(toWinAnsiSafe(formatMoney(rowTotal, currency, isFr)), {
          x: colTotal,
          y,
          size: 9.5,
          font: bold,
          color: navy,
        });
        page.drawLine({
          start: { x: marginX, y: y - 7 },
          end: { x: pageW - marginX, y: y - 7 },
          thickness: 0.4,
          color: rgb(0.88, 0.91, 0.96),
        });
        y -= 24;
      });

      // Totals Box (bottom right)
      y -= 14;
      const sumX = pageW - marginX - 220;
      const drawTotalRow = (label: string, val: string, highlight = false) => {
        if (highlight) {
          page.drawRectangle({ x: sumX - 8, y: y - 6, width: 228, height: 24, color: accentColor });
        }
        page.drawText(toWinAnsiSafe(label), {
          x: sumX,
          y: y + 1,
          size: highlight ? 10.5 : 9.5,
          font: highlight ? bold : regular,
          color: highlight ? rgb(1, 1, 1) : muted,
        });
        const vSafe = toWinAnsiSafe(val);
        const vw = (highlight ? bold : regular).widthOfTextAtSize(vSafe, highlight ? 11 : 9.5);
        page.drawText(vSafe, {
          x: pageW - marginX - vw - 4,
          y: y + 1,
          size: highlight ? 11 : 9.5,
          font: highlight ? bold : bold,
          color: highlight ? rgb(1, 1, 1) : navy,
        });
        y -= highlight ? 28 : 18;
      };

      drawTotalRow(isFr ? 'Sous-total' : 'Subtotal', formatMoney(totals.subtotal, currency, isFr));
      if (discountEnabled && totals.discount > 0) {
        drawTotalRow(isFr ? 'Remise' : 'Discount', `- ${formatMoney(totals.discount, currency, isFr)}`);
      }
      if (taxEnabled) {
        drawTotalRow(`TVA (${taxRate}%)`, formatMoney(totals.tax, currency, isFr));
      }
      drawTotalRow(isFr ? 'TOTAL À PAYER' : 'TOTAL DUE', formatMoney(totals.total, currency, isFr), true);

      // Paid Stamp
      if (paidStamp) {
        const stampText = isFr ? 'PAYÉ' : 'PAID';
        page.drawRectangle({
          x: marginX + 24,
          y: Math.max(120, y + 10),
          width: 118,
          height: 44,
          borderColor: rgb(0.05, 0.58, 0.36),
          borderWidth: 2.5,
          rotate: degrees(-12),
        });
        page.drawText(stampText, {
          x: marginX + 52,
          y: Math.max(134, y + 24),
          size: 20,
          font: bold,
          color: rgb(0.05, 0.58, 0.36),
          rotate: degrees(-12),
        });
      }

      // Payment Note & Signature
      const footerY = Math.max(84, y - 16);
      if (paymentNote.trim()) {
        page.drawText(toWinAnsiSafe(isFr ? 'MODALITÉS DE PAIEMENT' : 'PAYMENT INSTRUCTIONS'), {
          x: marginX,
          y: footerY + 14,
          size: 8.5,
          font: bold,
          color: accentColor,
        });
        page.drawText(toWinAnsiSafe(paymentNote.trim()).slice(0, 92), {
          x: marginX,
          y: footerY,
          size: 9,
          font: regular,
          color: muted,
        });
      }

      if (signatureDataUrl) {
        try {
          const sigImg = await pdfDoc.embedPng(dataUrlToUint8Array(signatureDataUrl));
          const dims = sigImg.scale(0.3);
          const w = Math.min(130, dims.width);
          const h = Math.min(46, (dims.height / Math.max(1, dims.width)) * w);
          page.drawImage(sigImg, { x: pageW - marginX - w, y: footerY - 12, width: w, height: h });
        } catch {
          // Skip
        }
      }

      const bytes = await pdfDoc.save();
      const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
      const fileName = `sweeto-${docNumber.replace(/[^a-zA-Z0-9_-]/g, '') || 'facture'}.pdf`;
      return { blob, fileName };
  };

  const buildAndDownloadPdf = async () => {
    setExporting(true);
    try {
      const { blob, fileName } = await buildPdfBlob();
      triggerBlobDownload(blob, fileName);
      onNotify?.(isFr ? `${docTitleLabel} PDF téléchargé` : `${docTitleLabel} PDF downloaded`);
    } finally {
      setExporting(false);
    }
  };

  const shareViaWhatsApp = async () => {
    setExporting(true);
    try {
      const { blob, fileName } = await buildPdfBlob();
      const res = await shareRealFile(blob, fileName, {
        title: `${docTitleLabel} ${docNumber}`,
        text: `${docTitleLabel} ${docNumber}${businessName ? ` — ${businessName}` : ''}`,
        locale,
      });
      if (res.message) onNotify?.(res.message);
    } finally {
      setExporting(false);
    }
  };

  const printInvoice = () => {
    void buildAndDownloadPdf();
    onNotify?.(
      isFr
        ? 'PDF généré — ouvrez le fichier téléchargé pour imprimer en qualité parfaite.'
        : 'PDF generated — open the downloaded file for crisp printing.'
    );
  };

  const triggerExport = (action: 'pdf' | 'print' | 'whatsapp') => {
    const title = `${docTitleLabel} ${docNumber}`;
    const docId = `invoice_${docKind}_${docNumber}`;
    const label =
      action === 'pdf'
        ? 'PDF'
        : action === 'whatsapp'
        ? 'WhatsApp'
        : isFr
        ? 'Impression'
        : 'Print';
    const exec = () => {
      if (action === 'pdf') return buildAndDownloadPdf();
      if (action === 'whatsapp') return shareViaWhatsApp();
      return printInvoice();
    };
    if (onRequestPaidExport) {
      onRequestPaidExport(docId, title, label, action === 'print', exec);
    } else {
      void exec();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFr ? 'Studio Facture, Devis & Reçu' : 'Invoice, Quote & Receipt Maker'}
      className="fixed inset-0 z-50 bg-[#F4F7FC] text-[#0F244D] [color-scheme:light] flex flex-col overflow-hidden"
    >
      {/* Top Header */}
      <header className="shrink-0 h-14 sm:h-16 px-2.5 sm:px-6 bg-white border-b border-slate-200/85 flex items-center justify-between gap-1.5 sm:gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? 'Retour' : 'Back'}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#071738] shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">{isFr ? 'Retour' : 'Back'}</span>
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Receipt className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </span>
            <div className="hidden md:block min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-[#071738] truncate">
                {isFr ? 'Studio 04 · Facture, Devis & Reçu' : 'Studio 04 · Invoice, Quote & Receipt'}
              </h1>
            </div>
          </div>
        </div>

        {/* Document Type Switch */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="flex rounded-xl bg-slate-100 p-0.5 text-[11px] sm:text-xs font-bold">
            {(
              [
                ['invoice', isFr ? 'Facture' : 'Invoice'],
                ['quote', isFr ? 'Devis' : 'Quote'],
                ['receipt', isFr ? 'Reçu' : 'Receipt'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => switchDocKind(k)}
                className={`px-2 sm:px-3.5 py-1.5 rounded-lg transition-all ${
                  docKind === k ? 'bg-[#071738] text-white shadow-xs' : 'text-slate-600 hover:text-[#071738]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex lg:hidden rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setMobileTab('edit')}
              className={`px-2 py-1.5 rounded-lg text-xs font-bold ${
                mobileTab === 'edit' ? 'bg-blue-600 text-white' : 'text-slate-600'
              }`}
            >
              <FilePenLine className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('preview')}
              className={`px-2 py-1.5 rounded-lg text-xs font-bold ${
                mobileTab === 'preview' ? 'bg-blue-600 text-white' : 'text-slate-600'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Editor */}
        <div
          className={`${
            mobileTab === 'edit' ? 'flex' : 'hidden'
          } lg:flex flex-col w-full lg:w-[48%] xl:w-[46%] border-r border-slate-200/80 bg-white overflow-y-auto`}
        >
          <div className="p-4 sm:p-5 space-y-5 pb-28">
            {/* Branding & Currency */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 p-3.5 bg-slate-50/60">
              <div className="flex items-center gap-2.5">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-blue-200 bg-white hover:bg-blue-50 text-xs font-bold text-blue-700 cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{logoDataUrl ? (isFr ? 'Changer logo' : 'Change Logo') : 'Logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await normalizeImageToPngDataUrl(f, false);
                      setLogoDataUrl(url);
                    }}
                  />
                </label>
                {logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setLogoDataUrl('')}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <div className="flex items-center gap-1.5 pl-1">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.hex}
                      type="button"
                      onClick={() => setAccentHex(a.hex)}
                      className={`w-5 h-5 rounded-full ${a.bg} ${
                        accentHex === a.hex ? 'ring-2 ring-offset-2 ring-blue-600' : ''
                      }`}
                    />
                  ))}
                </div>
              </div>

              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#071738]"
              >
                {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                  <option key={code} value={code}>
                    {CURRENCIES[code].label}
                  </option>
                ))}
              </select>
            </div>

            {/* Business + Client */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-2 rounded-2xl border border-slate-200/80 p-3.5">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  {isFr ? 'Votre entreprise' : 'Your Business'}
                </div>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder={isFr ? 'Nom de l’entreprise ou prestataire' : 'Business or your name'}
                  className="w-full rounded-lg border border-slate-200 bg-white text-[#0F244D] placeholder:text-slate-400 px-2.5 py-2 text-xs"
                />
                <input
                  type="text"
                  value={businessPhone}
                  onChange={(e) => setBusinessPhone(e.target.value)}
                  placeholder={isFr ? 'Téléphone / WhatsApp' : 'Phone / WhatsApp'}
                  className="w-full rounded-lg border border-slate-200 bg-white text-[#0F244D] placeholder:text-slate-400 px-2.5 py-2 text-xs"
                />
                <input
                  type="email"
                  value={businessEmail}
                  onChange={(e) => setBusinessEmail(e.target.value)}
                  placeholder="Email"
                  className="w-full rounded-lg border border-slate-200 bg-white text-[#0F244D] placeholder:text-slate-400 px-2.5 py-2 text-xs"
                />
                <input
                  type="text"
                  value={businessAddress}
                  onChange={(e) => setBusinessAddress(e.target.value)}
                  placeholder={isFr ? 'Adresse / Ville' : 'Address / City'}
                  className="w-full rounded-lg border border-slate-200 bg-white text-[#0F244D] placeholder:text-slate-400 px-2.5 py-2 text-xs"
                />
              </div>

              <div className="space-y-2 rounded-2xl border border-slate-200/80 p-3.5">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  {isFr ? 'Client & Référence' : 'Client & Number'}
                </div>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder={isFr ? 'Nom du client' : 'Client name'}
                  className="w-full rounded-lg border border-slate-200 bg-white text-[#0F244D] placeholder:text-slate-400 px-2.5 py-2 text-xs"
                />
                <input
                  type="text"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder={isFr ? 'Tél. / Email client' : 'Client phone / email'}
                  className="w-full rounded-lg border border-slate-200 bg-white text-[#0F244D] placeholder:text-slate-400 px-2.5 py-2 text-xs"
                />
                <input
                  type="text"
                  value={clientAddress}
                  onChange={(e) => setClientAddress(e.target.value)}
                  placeholder={isFr ? 'Adresse client' : 'Client address'}
                  className="w-full rounded-lg border border-slate-200 bg-white text-[#0F244D] placeholder:text-slate-400 px-2.5 py-2 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={docNumber}
                    onChange={(e) => setDocNumber(e.target.value)}
                    placeholder="FAC-2026-001"
                    className="w-full rounded-lg border border-slate-200 bg-white text-[#0F244D] placeholder:text-slate-400 px-2.5 py-2 text-xs font-mono font-bold"
                  />
                  <input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white text-[#0F244D] px-2 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#071738]">
                  {isFr ? 'Articles & Prestations' : 'Line Items'}
                </span>
                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Ajouter une ligne' : 'Add Item'}</span>
                </button>
              </div>

              <div className="space-y-2">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-12 gap-2 items-center rounded-xl border border-slate-200/90 p-2.5 bg-slate-50/40"
                  >
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                      placeholder={isFr ? 'Description' : 'Item description'}
                      className="col-span-12 sm:col-span-6 rounded-lg border border-slate-200 bg-white text-[#0F244D] placeholder:text-slate-400 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      value={item.qty}
                      onChange={(e) => updateItem(item.id, { qty: Number(e.target.value) })}
                      placeholder={isFr ? 'Qté' : 'Qty'}
                      className="col-span-4 sm:col-span-2 rounded-lg border border-slate-200 bg-white text-[#0F244D] px-2 py-1.5 text-xs text-center font-mono"
                    />
                    <input
                      type="number"
                      min={0}
                      value={item.unitPrice}
                      onChange={(e) => updateItem(item.id, { unitPrice: Number(e.target.value) })}
                      placeholder={isFr ? 'Prix unit.' : 'Unit price'}
                      className="col-span-6 sm:col-span-3 rounded-lg border border-slate-200 bg-white text-[#0F244D] px-2 py-1.5 text-xs text-right font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      disabled={items.length <= 1}
                      className="col-span-2 sm:col-span-1 flex items-center justify-center p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Optional Toggles: TVA, Discount, Paid Stamp, Signature, Payment Note */}
            <div className="rounded-2xl border border-slate-200/80 p-3.5 space-y-3 bg-slate-50/50">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={taxEnabled}
                    onChange={(e) => setTaxEnabled(e.target.checked)}
                    className="rounded border-slate-300 bg-white accent-blue-600 text-blue-600"
                  />
                  <span>TVA (%)</span>
                </label>
                {taxEnabled && (
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={taxRate}
                    onChange={(e) => setTaxRate(Number(e.target.value))}
                    className="w-16 rounded-lg border border-slate-200 bg-white text-[#0F244D] px-2 py-1 text-xs font-mono"
                  />
                )}

                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={discountEnabled}
                    onChange={(e) => setDiscountEnabled(e.target.checked)}
                    className="rounded border-slate-300 bg-white accent-blue-600 text-blue-600"
                  />
                  <span>{isFr ? 'Remise' : 'Discount'}</span>
                </label>
                {discountEnabled && (
                  <input
                    type="number"
                    min={0}
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(Number(e.target.value))}
                    className="w-24 rounded-lg border border-slate-200 bg-white text-[#0F244D] px-2 py-1 text-xs font-mono"
                  />
                )}

                <button
                  type="button"
                  onClick={() => setPaidStamp((p) => !p)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-extrabold transition-colors ${
                    paidStamp
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Stamp className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Tampon PAYÉ' : 'PAID Stamp'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSigModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-blue-200 bg-white hover:bg-blue-50 text-xs font-bold text-blue-700"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Signature' : 'Signature'}</span>
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  {isFr ? 'Instructions de paiement (Wave / MoMo / Cash)' : 'Payment Instructions (Wave / MoMo / Cash)'}
                </label>
                <input
                  type="text"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
                />
              </div>

              <div className="flex items-center gap-2">
                <label className="text-[11px] font-bold text-slate-500">
                  {isFr ? 'Date d’échéance (optionnel) :' : 'Due date (optional):'}
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Live A4 Preview */}
        <div
          className={`${
            mobileTab === 'preview' ? 'flex' : 'hidden'
          } lg:flex flex-1 min-w-0 bg-[#E9EFF8] overflow-y-auto p-4 sm:p-8 justify-center items-start pb-28`}
        >
          <div className="relative w-full max-w-[740px] bg-white rounded-xl shadow-[0_24px_60px_-24px_rgba(7,23,56,0.28)] ring-1 ring-slate-900/10 overflow-hidden">
            <div style={{ backgroundColor: accentHex }} className="h-2.5 w-full" />

            <div className="p-6 sm:p-10 space-y-6">
              {/* Top Header */}
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  {logoDataUrl && (
                    <img src={logoDataUrl} alt="Logo" className="h-12 max-w-[140px] object-contain mb-2" />
                  )}
                  <div className="text-lg font-extrabold text-[#071738]">
                    {businessName || (isFr ? 'Votre Entreprise' : 'Your Business')}
                  </div>
                  <div className="text-xs text-slate-500 space-y-0.5">
                    {businessAddress && <div>{businessAddress}</div>}
                    {businessPhone && <div>{businessPhone}</div>}
                    {businessEmail && <div>{businessEmail}</div>}
                  </div>
                </div>

                <div className="text-right">
                  <div style={{ color: accentHex }} className="text-2xl sm:text-3xl font-black tracking-tight">
                    {docTitleLabel}
                  </div>
                  <div className="mt-1 text-xs font-mono font-bold text-slate-700">N° {docNumber}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {isFr ? 'Date :' : 'Date:'} {issueDate}
                  </div>
                  {dueDate && (
                    <div className="text-xs text-slate-500">
                      {isFr ? 'Échéance :' : 'Due:'} {dueDate}
                    </div>
                  )}
                </div>
              </div>

              {/* Client Box */}
              <div className="rounded-xl bg-[#F6F9FF] border border-blue-100 p-4">
                <div style={{ color: accentHex }} className="text-[10.5px] font-extrabold uppercase tracking-wider">
                  {isFr ? 'Facturé à / Client' : 'Bill To / Client'}
                </div>
                <div className="text-sm font-extrabold text-[#071738] mt-0.5">
                  {clientName || (isFr ? 'Nom du client' : 'Client Name')}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {[clientPhone, clientAddress].filter(Boolean).join(' · ')}
                </div>
              </div>

              {/* Items Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#071738] text-white text-[11px] uppercase tracking-wider">
                      <th className="py-2.5 px-3 rounded-l-lg">{isFr ? 'Description' : 'Description'}</th>
                      <th className="py-2.5 px-3 text-center">{isFr ? 'Qté' : 'Qty'}</th>
                      <th className="py-2.5 px-3 text-right">{isFr ? 'Prix unit.' : 'Unit Price'}</th>
                      <th className="py-2.5 px-3 text-right rounded-r-lg">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {items.map((it) => (
                      <tr key={it.id} className="even:bg-slate-50/60">
                        <td className="py-2.5 px-3 font-medium text-slate-800">{it.description || '—'}</td>
                        <td className="py-2.5 px-3 text-center font-mono text-slate-600">{it.qty}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                          {formatMoney(it.unitPrice || 0, currency, isFr)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-[#071738]">
                          {formatMoney((Number(it.qty) || 0) * (Number(it.unitPrice) || 0), currency, isFr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals & Stamp */}
              <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6 pt-2">
                <div className="space-y-3">
                  {paidStamp && (
                    <div className="inline-block border-[3px] border-emerald-600 text-emerald-600 font-black text-xl tracking-widest px-4 py-1.5 rounded-lg -rotate-12 select-none">
                      {isFr ? 'PAYÉ' : 'PAID'}
                    </div>
                  )}
                  {paymentNote && (
                    <div className="max-w-xs">
                      <div style={{ color: accentHex }} className="text-[10.5px] font-extrabold uppercase">
                        {isFr ? 'Modalités de paiement' : 'Payment Instructions'}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{paymentNote}</p>
                    </div>
                  )}
                </div>

                <div className="w-full sm:w-64 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-500">
                    <span>{isFr ? 'Sous-total' : 'Subtotal'}</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {formatMoney(totals.subtotal, currency, isFr)}
                    </span>
                  </div>
                  {discountEnabled && totals.discount > 0 && (
                    <div className="flex justify-between text-rose-600">
                      <span>{isFr ? 'Remise' : 'Discount'}</span>
                      <span className="font-mono font-semibold">
                        - {formatMoney(totals.discount, currency, isFr)}
                      </span>
                    </div>
                  )}
                  {taxEnabled && (
                    <div className="flex justify-between text-slate-500">
                      <span>TVA ({taxRate}%)</span>
                      <span className="font-mono font-semibold text-slate-800">
                        {formatMoney(totals.tax, currency, isFr)}
                      </span>
                    </div>
                  )}
                  <div
                    style={{ backgroundColor: accentHex }}
                    className="flex justify-between items-center rounded-xl px-3.5 py-2.5 text-white font-extrabold text-sm"
                  >
                    <span>TOTAL</span>
                    <span className="font-mono">{formatMoney(totals.total, currency, isFr)}</span>
                  </div>
                  {signatureDataUrl && (
                    <div className="pt-3 flex justify-end">
                      <img src={signatureDataUrl} alt="Signature" className="h-12 max-w-[160px] object-contain" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Step 3: Sticky Bottom Action Bar */}
      <footer className="shrink-0 px-3 sm:px-6 py-3 bg-white border-t border-slate-200/90 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-extrabold text-[#071738]">
          {isFr ? 'Total :' : 'Total:'}{' '}
          <span className="font-mono text-blue-700">{formatMoney(totals.total, currency, isFr)}</span>
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            disabled={exporting}
            onClick={() => triggerExport('whatsapp')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-extrabold text-emerald-800"
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => triggerExport('print')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#071738]"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">{isFr ? 'Imprimer' : 'Print'}</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => triggerExport('pdf')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>{isFr ? 'Télécharger PDF' : 'Download PDF'}</span>
          </button>
        </div>
      </footer>

      {/* Signature Modal */}
      {sigModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#071738]/55 flex items-center justify-center p-4"
          onClick={() => setSigModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#071738]">
                {isFr ? 'Signature / Cachet' : 'Signature / Stamp'}
              </h3>
              <button
                type="button"
                onClick={() => setSigModalOpen(false)}
                aria-label={isFr ? 'Fermer' : 'Close'}
                className="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-600 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <canvas
              ref={sigCanvasRef}
              width={460}
              height={150}
              onPointerDown={(e) => {
                const c = sigCanvasRef.current;
                const ctx = c?.getContext('2d');
                if (!c || !ctx) return;
                c.setPointerCapture(e.pointerId);
                sigDrawingRef.current = true;
                const pt = getSigPt(e);
                ctx.strokeStyle = '#0F244D';
                ctx.lineWidth = 3;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(pt.x, pt.y);
              }}
              onPointerMove={(e) => {
                if (!sigDrawingRef.current) return;
                const ctx = sigCanvasRef.current?.getContext('2d');
                if (!ctx) return;
                const pt = getSigPt(e);
                ctx.lineTo(pt.x, pt.y);
                ctx.stroke();
              }}
              onPointerUp={() => {
                sigDrawingRef.current = false;
              }}
              className="w-full h-36 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 touch-none cursor-crosshair"
            />
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer hover:bg-slate-50">
                <Upload className="w-3.5 h-3.5" />
                <span>{isFr ? 'Importer image' : 'Upload image'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const cleaned = await normalizeImageToPngDataUrl(f, true);
                    setSignatureDataUrl(cleaned);
                    setSigModalOpen(false);
                  }}
                />
              </label>
              <div className="flex items-center gap-2">
                {signatureDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setSignatureDataUrl('');
                      setSigModalOpen(false);
                    }}
                    className="px-3 py-1.5 rounded-xl border border-rose-200 text-xs font-bold text-rose-600"
                  >
                    {isFr ? 'Effacer' : 'Remove'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const c = sigCanvasRef.current;
                    if (c) setSignatureDataUrl(c.toDataURL('image/png'));
                    setSigModalOpen(false);
                  }}
                  className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Valider' : 'Apply'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
