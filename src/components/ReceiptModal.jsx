import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X, Share2, FileText, Ban, AlertTriangle, Bluetooth } from 'lucide-react';
import { formatDateTime, formatRupiah } from '../utils/formatters';

function ReceiptContent({ transaction, branch, paperSize }) {
  const isPurchase = transaction.type === 'purchase';
  const isVoided = transaction.status === 'voided';
  const isSmallPaper = paperSize === '58mm' || paperSize === '80mm';

  const widthClass =
    paperSize === '58mm'
      ? 'w-[270px]'
      : paperSize === '80mm'
      ? 'w-[340px]'
      : 'w-full max-w-[640px]';

  return (
    <div
      className={`sm-receipt-paper bg-white text-black border border-gray-300 shadow-sm ${widthClass} ${
        isSmallPaper ? 'px-3.5 py-4 font-sans' : 'p-6 font-sans'
      }`}
      style={{ color: '#000000' }}
    >
      {/* Header Toko + Logo Resmi */}
      <div className="text-center border-b-2 border-black pb-3 mb-3">
        <img
          src="/images/logo-subur-makmur.png"
          alt="Logo Subur Makmur"
          className="w-20 h-20 mx-auto mb-1.5 rounded-xl object-contain"
        />
        <h2 className="font-black text-xl tracking-tight leading-tight text-black uppercase">
          SUBUR MAKMUR
        </h2>
        <p className="text-xs font-extrabold uppercase tracking-wider text-black">
          Agriculture &amp; Cattle
        </p>
        <p className="text-[13px] font-bold text-black mt-1">
          {branch?.name || transaction.branchName}
        </p>
        {branch?.address && (
          <p className="text-xs font-semibold text-black leading-snug">{branch.address}</p>
        )}
        {branch?.phone && (
          <p className="text-xs font-bold text-black mt-0.5">WA/Telp: {branch.phone}</p>
        )}
      </div>

      {/* Watermark VOID jika transaksi dibatalkan */}
      {isVoided && (
        <div className="mb-3 p-2 border-2 border-black bg-red-50 text-center">
          <p className="font-black text-base uppercase tracking-wider text-red-700">
            *** VOID / DIBATALKAN ***
          </p>
          <p className="text-[12px] font-bold text-black mt-0.5">
            Alasan: {transaction.voidReason || '-'}
          </p>
          <p className="text-[11px] font-semibold text-black">
            Oleh: {transaction.voidedBy} • {formatDateTime(transaction.voidedAt)}
          </p>
        </div>
      )}

      {/* Label Jenis Nota */}
      <div className="text-center mb-3">
        <div className="inline-block w-full py-1 px-2 border-2 border-black rounded font-black text-sm uppercase tracking-wide text-black">
          {isPurchase ? 'NOTA KULAAN (STOK MASUK)' : 'NOTA PEMBELIAN'}
          {isVoided ? ' [VOID]' : ''}
        </div>
      </div>

      {/* Info Nota — Tulisan Besar & Jelas */}
      <div className="space-y-1 text-[13px] font-semibold border-b-2 border-dashed border-black pb-2.5 mb-3 text-black">
        <div className="flex justify-between gap-2">
          <span>No. Nota</span>
          <span className="font-black text-right">{transaction.invoiceNumber}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Tanggal</span>
          <span className="font-bold text-right">{formatDateTime(transaction.createdAt)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Kasir</span>
          <span className="font-bold text-right">{transaction.cashierName}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>{isPurchase ? 'Supplier' : 'Pelanggan'}</span>
          <span className="font-bold text-right">{transaction.counterpartyName || 'Umum'}</span>
        </div>
      </div>

      {/* Daftar Item — Font Besar & Tebal untuk Kertas Kecil */}
      <div
        className={`space-y-2.5 border-b-2 border-dashed border-black pb-3 mb-3 text-black ${
          isVoided ? 'line-through opacity-75' : ''
        }`}
      >
        {transaction.items.map((item, idx) => (
          <div key={idx} className="leading-snug">
            <div className="text-[15px] font-extrabold text-black break-words">
              {item.name}
            </div>
            <div className="flex justify-between items-baseline text-[14px] font-bold text-black mt-0.5">
              <span>
                {item.qty} x {formatRupiah(item.unitPrice)}
                {item.tier === 'wholesale' ? ' (Grosir)' : ''}
              </span>
              <span className="font-black text-[15px]">{formatRupiah(item.subtotal)}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Ringkasan Total — Ukuran Besar */}
      <div className={`space-y-1.5 text-[14px] font-bold text-black ${isVoided ? 'line-through opacity-75' : ''}`}>
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatRupiah(transaction.subtotal)}</span>
        </div>
        {transaction.discount > 0 && (
          <div className="flex justify-between">
            <span>Diskon</span>
            <span>-{formatRupiah(transaction.discount)}</span>
          </div>
        )}

        <div className="flex justify-between items-center font-black text-xl py-2 my-1 border-y-2 border-black text-black">
          <span>TOTAL</span>
          <span>{formatRupiah(transaction.total)}</span>
        </div>

        <div className="flex justify-between text-[14px] font-bold">
          <span>Bayar ({transaction.paymentMethod})</span>
          <span>{formatRupiah(transaction.paidAmount)}</span>
        </div>
        <div className="flex justify-between text-[15px] font-black">
          <span>Kembali</span>
          <span>{formatRupiah(transaction.changeAmount)}</span>
        </div>
      </div>

      {transaction.notes && (
        <div className="mt-3 pt-2 border-t border-dashed border-black text-[13px] font-bold text-black">
          Catatan: {transaction.notes}
        </div>
      )}

      <div className="text-center mt-4 pt-3 border-t-2 border-dashed border-black text-xs font-bold text-black space-y-0.5">
        <p>Terima kasih atas kepercayaan Anda.</p>
        <p>Barang yang sudah dibeli tidak dapat ditukar.</p>
      </div>
    </div>
  );
}

const VOID_PRESETS = [
  'Pembeli membatalkan pesanan',
  'Salah input barang / jumlah',
  'Salah pilih harga (Eceran/Tengkulak)',
];

export default function ReceiptModal({ transaction, branch, onClose, onVoidTransaction }) {
  const [paperSize, setPaperSize] = useState('58mm'); // '58mm' | '80mm' | 'a4'
  const [voidFormOpen, setVoidFormOpen] = useState(false);
  const [voidReason, setVoidReason] = useState('');

  useEffect(() => {
    setVoidFormOpen(false);
    setVoidReason('');
  }, [transaction?.id]);

  // Inject aturan ukuran kertas cetak dinamis agar hanya tercetak 1 lembar pas sesuai ukuran kertas
  useEffect(() => {
    if (!transaction) return;
    const styleId = 'sm-dynamic-print-page';
    let styleEl = document.getElementById(styleId);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }

    if (paperSize === '58mm') {
      styleEl.textContent = `
        @media print {
          @page { size: 58mm auto; margin: 1.5mm; }
          #sm-print-portal .sm-receipt-paper {
            width: 55mm !important;
            max-width: 55mm !important;
            margin: 0 !important;
            padding: 2mm !important;
            border: none !important;
            box-shadow: none !important;
          }
        }
      `;
    } else if (paperSize === '80mm') {
      styleEl.textContent = `
        @media print {
          @page { size: 80mm auto; margin: 2mm; }
          #sm-print-portal .sm-receipt-paper {
            width: 74mm !important;
            max-width: 74mm !important;
            margin: 0 !important;
            padding: 3mm !important;
            border: none !important;
            box-shadow: none !important;
          }
        }
      `;
    } else {
      styleEl.textContent = `
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
          #sm-print-portal .sm-receipt-paper {
            width: 100% !important;
            max-width: 185mm !important;
            margin: 0 auto !important;
            padding: 6mm !important;
            border: 1.5px solid #000 !important;
            box-shadow: none !important;
          }
        }
      `;
    }

    return () => {
      if (styleEl && styleEl.parentNode) {
        styleEl.parentNode.removeChild(styleEl);
      }
    };
  }, [transaction, paperSize]);

  if (!transaction) return null;

  const isPurchase = transaction.type === 'purchase';
  const isVoided = transaction.status === 'voided';
  const portalTarget =
    typeof document !== 'undefined' ? document.getElementById('sm-print-portal') : null;

  const escapeHtml = (str) =>
    String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const buildAndroidPrintHtml = () => {
    const pageCss =
      paperSize === '58mm'
        ? '@page { size: 58mm auto; margin: 1.5mm; } body { width: 55mm; font-size: 13px; }'
        : paperSize === '80mm'
        ? '@page { size: 80mm auto; margin: 2mm; } body { width: 74mm; font-size: 14px; }'
        : '@page { size: A4 portrait; margin: 10mm; } body { width: 100%; max-width: 185mm; font-size: 14px; }';

    const itemsHtml = (transaction.items || [])
      .map(
        (i) => `
        <div style="margin-bottom:8px;">
          <div style="font-weight:800;font-size:15px;">${escapeHtml(i.name)}</div>
          <div style="display:flex;justify-content:space-between;font-weight:700;font-size:14px;">
            <span>${i.qty} x ${escapeHtml(formatRupiah(i.unitPrice))}${i.tier === 'wholesale' ? ' (Grosir)' : ''}</span>
            <span style="font-weight:900;">${escapeHtml(formatRupiah(i.subtotal))}</span>
          </div>
        </div>`
      )
      .join('');

    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; font-family: sans-serif; color: #000; }
  ${pageCss}
  body { margin: 0 auto; padding: 6px; background: #fff; }
  .row { display: flex; justify-content: space-between; gap: 8px; margin: 3px 0; }
  .dash { border-top: 2px dashed #000; margin: 8px 0; padding-top: 8px; }
</style>
</head>
<body>
  <div style="text-align:center;border-bottom:2px solid #000;padding-bottom:8px;margin-bottom:8px;">
    <img src="images/logo-subur-makmur.png" style="width:70px;height:70px;object-fit:contain;margin-bottom:4px;" />
    <div style="font-size:20px;font-weight:900;">SUBUR MAKMUR</div>
    <div style="font-size:11px;font-weight:800;letter-spacing:1px;">AGRICULTURE &amp; CATTLE</div>
    <div style="font-size:13px;font-weight:700;margin-top:3px;">${escapeHtml(branch?.name || transaction.branchName)}</div>
    ${branch?.address ? `<div style="font-size:11px;font-weight:600;">${escapeHtml(branch.address)}</div>` : ''}
    ${branch?.phone ? `<div style="font-size:11px;font-weight:700;">WA/Telp: ${escapeHtml(branch.phone)}</div>` : ''}
  </div>
  ${
    isVoided
      ? `<div style="border:2px solid #000;padding:6px;text-align:center;margin-bottom:8px;">
           <div style="font-weight:900;font-size:15px;">*** VOID / DIBATALKAN ***</div>
           <div style="font-size:12px;font-weight:700;">Alasan: ${escapeHtml(transaction.voidReason || '-')}</div>
         </div>`
      : ''
  }
  <div style="text-align:center;border:2px solid #000;padding:4px;font-weight:900;font-size:13px;margin-bottom:8px;">
    ${isPurchase ? 'NOTA KULAAN (STOK MASUK)' : 'NOTA PEMBELIAN'}${isVoided ? ' [VOID]' : ''}
  </div>
  <div style="font-size:13px;font-weight:600;">
    <div class="row"><span>No. Nota</span><b>${escapeHtml(transaction.invoiceNumber)}</b></div>
    <div class="row"><span>Tanggal</span><b>${escapeHtml(formatDateTime(transaction.createdAt))}</b></div>
    <div class="row"><span>Kasir</span><b>${escapeHtml(transaction.cashierName)}</b></div>
    <div class="row"><span>${isPurchase ? 'Supplier' : 'Pelanggan'}</span><b>${escapeHtml(transaction.counterpartyName || 'Umum')}</b></div>
  </div>
  <div class="dash" style="${isVoided ? 'text-decoration:line-through;' : ''}">
    ${itemsHtml}
  </div>
  <div class="dash" style="font-size:14px;font-weight:700;${isVoided ? 'text-decoration:line-through;' : ''}">
    <div class="row"><span>Subtotal</span><span>${escapeHtml(formatRupiah(transaction.subtotal))}</span></div>
    ${transaction.discount > 0 ? `<div class="row"><span>Diskon</span><span>-${escapeHtml(formatRupiah(transaction.discount))}</span></div>` : ''}
    <div class="row" style="font-size:20px;font-weight:900;border-top:2px solid #000;border-bottom:2px solid #000;padding:6px 0;margin:6px 0;">
      <span>TOTAL</span><span>${escapeHtml(formatRupiah(transaction.total))}</span>
    </div>
    <div class="row"><span>Bayar (${escapeHtml(transaction.paymentMethod)})</span><span>${escapeHtml(formatRupiah(transaction.paidAmount))}</span></div>
    <div class="row" style="font-weight:900;font-size:15px;"><span>Kembali</span><span>${escapeHtml(formatRupiah(transaction.changeAmount))}</span></div>
  </div>
  ${transaction.notes ? `<div class="dash" style="font-size:12px;font-weight:700;">Catatan: ${escapeHtml(transaction.notes)}</div>` : ''}
  <div class="dash" style="text-align:center;font-size:12px;font-weight:700;">
    <div>Terima kasih atas kepercayaan Anda.</div>
    <div>Barang yang sudah dibeli tidak dapat ditukar.</div>
  </div>
</body>
</html>`;
  };

  const buildThermalTextReceipt = () => {
    const line = '--------------------------------';
    const rows = [
      '         SUBUR MAKMUR',
      '     Agriculture & Cattle',
      `  ${branch?.name || transaction.branchName}`,
      ...(branch?.phone ? [`  WA: ${branch.phone}`] : []),
      line,
      isPurchase ? '  NOTA KULAAN (STOK MASUK)' : '      NOTA PEMBELIAN',
      ...(isVoided ? ['  *** VOID / DIBATALKAN ***', `Alasan: ${transaction.voidReason || '-'}`] : []),
      line,
      `No   : ${transaction.invoiceNumber}`,
      `Tgl  : ${formatDateTime(transaction.createdAt)}`,
      `Kasir: ${transaction.cashierName}`,
      `${isPurchase ? 'Supp ' : 'Plg  '}: ${transaction.counterpartyName || 'Umum'}`,
      line,
      ...(transaction.items || []).map(
        (i) => `${i.name}\n  ${i.qty} x ${formatRupiah(i.unitPrice)} = ${formatRupiah(i.subtotal)}`
      ),
      line,
      `TOTAL   : ${formatRupiah(transaction.total)}`,
      `Bayar   : ${formatRupiah(transaction.paidAmount)} (${transaction.paymentMethod})`,
      `Kembali : ${formatRupiah(transaction.changeAmount)}`,
      line,
      'Terima kasih atas kepercayaan Anda!',
      '\n\n',
    ];
    return rows.join('\n');
  };

  const handlePrint = () => {
    if (window.AndroidNative?.printReceipt) {
      window.AndroidNative.printReceipt(buildAndroidPrintHtml(), transaction.invoiceNumber);
      return;
    }
    window.print();
  };

  const handleThermalPrint = async () => {
    const text = buildThermalTextReceipt();
    if (window.AndroidNative?.printViaRawBt) {
      const ok = window.AndroidNative.printViaRawBt(text);
      if (!ok) {
        try {
          await navigator.clipboard?.writeText(text);
          alert(
            'Aplikasi printer thermal RawBT belum terpasang di HP ini. Teks struk sudah disalin — pasang RawBT dari Play Store untuk cetak langsung ke printer Bluetooth 58mm.'
          );
        } catch {
          alert('Pasang aplikasi RawBT di Play Store untuk cetak langsung ke printer Bluetooth 58mm.');
        }
      }
      return;
    }
    window.location.href = `rawbt:${encodeURIComponent(text)}`;
  };

  const handleShareWhatsApp = () => {
    const title = isPurchase ? '*NOTA KULAAN (RESTOCK)*' : '*NOTA PEMBELIAN*';
    const lines = [
      `*SUBUR MAKMUR - Agriculture & Cattle*`,
      `${branch?.name || transaction.branchName}`,
      ...(isVoided
        ? [`*STATUS: VOID / DIBATALKAN*`, `Alasan: ${transaction.voidReason || '-'}`]
        : []),
      `--------------------------------`,
      `${title}`,
      `No: ${transaction.invoiceNumber}`,
      `Tgl: ${formatDateTime(transaction.createdAt)}`,
      `${isPurchase ? 'Supplier' : 'Pelanggan'}: ${transaction.counterpartyName || '-'}`,
      `--------------------------------`,
      ...transaction.items.map(
        (i) => `${i.name}\n  ${i.qty} x ${formatRupiah(i.unitPrice)} = ${formatRupiah(i.subtotal)}`
      ),
      `--------------------------------`,
      `*TOTAL: ${formatRupiah(transaction.total)}*`,
      `Bayar (${transaction.paymentMethod}): ${formatRupiah(transaction.paidAmount)}`,
      `Kembali: ${formatRupiah(transaction.changeAmount)}`,
      `Terima kasih telah berbelanja di Subur Makmur!`,
    ];
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`, '_blank');
  };

  const handleConfirmVoid = (e) => {
    e.preventDefault();
    const cleanReason = voidReason.trim();
    if (!cleanReason) return;
    onVoidTransaction?.(transaction.id, cleanReason);
    setVoidFormOpen(false);
    setVoidReason('');
  };

  return (
    <>
      <div className="no-print fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
        <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden max-h-[92vh] flex flex-col">
          {/* Header Modal */}
          <div
            className={`text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0 ${
              isVoided ? 'bg-red-800' : 'bg-agri-900'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm truncate">
              <FileText className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="truncate">
                Nota {isPurchase ? 'Kulaan' : 'Pembelian'} {isVoided ? '(VOID)' : ''}
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-white/10 rounded-xl transition"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Pilihan Ukuran Kertas */}
          <div className="px-4 py-2.5 bg-agri-50 border-b border-agri-100 flex items-center justify-between gap-2 flex-wrap shrink-0">
            <span className="text-xs font-bold text-agri-900">Ukuran Kertas Cetak:</span>
            <div className="inline-flex bg-white p-1 rounded-xl border border-agri-200 gap-1">
              {[
                { id: '58mm', label: '58mm (Kecil)' },
                { id: '80mm', label: '80mm (Struk)' },
                { id: 'a4', label: 'Nota A4' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setPaperSize(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                    paperSize === opt.id
                      ? 'bg-agri-700 text-white shadow-sm'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Form Konfirmasi VOID jika dibuka */}
          {voidFormOpen && !isVoided && (
            <form
              onSubmit={handleConfirmVoid}
              className="p-4 bg-red-50 border-b border-red-200 space-y-2.5 shrink-0"
            >
              <div className="flex items-start gap-2 text-red-800 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold">Batalkan Nota (VOID) — Tercatat di Audit Log</p>
                  <p className="text-[11px] text-red-700 mt-0.5">
                    Nota tidak dihapus demi transparansi. Stok akan otomatis dikembalikan dan
                    transaksi ini dicatat ke Log Pembatalan.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {VOID_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setVoidReason(preset)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                      voidReason === preset
                        ? 'bg-red-700 text-white border-red-700'
                        : 'bg-white text-red-800 border-red-200 hover:bg-red-100'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <input
                type="text"
                required
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="Wajib isi alasan pembatalan nota..."
                className="w-full px-3 py-2 bg-white border border-red-300 rounded-xl text-xs font-semibold outline-none focus:ring-2 focus:ring-red-500"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setVoidFormOpen(false)}
                  className="px-3 py-1.5 bg-white border border-gray-300 text-gray-700 rounded-xl text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow"
                >
                  <Ban className="w-3.5 h-3.5" />
                  Konfirmasi VOID Nota
                </button>
              </div>
            </form>
          )}

          {/* Area Preview Nota */}
          <div className="p-4 sm:p-5 bg-gray-100 flex justify-center overflow-y-auto flex-1 custom-scrollbar">
            <ReceiptContent transaction={transaction} branch={branch} paperSize={paperSize} />
          </div>

          {/* Tombol Aksi Bawah */}
          <div className="p-3.5 sm:p-4 bg-white border-t border-gray-200 flex flex-wrap gap-2 shrink-0">
            {!isVoided && onVoidTransaction && (
              <button
                onClick={() => setVoidFormOpen((v) => !v)}
                className="py-3 px-3.5 bg-red-50 hover:bg-red-100 active:scale-[0.99] text-red-700 font-extrabold rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 transition border border-red-200"
              >
                <Ban className="w-4 h-4" />
                Void
              </button>
            )}
            <button
              onClick={handleShareWhatsApp}
              className="flex-1 py-3 px-3 bg-emerald-50 hover:bg-emerald-100 active:scale-[0.99] text-emerald-800 font-extrabold rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 transition"
            >
              <Share2 className="w-4 h-4" />
              WA
            </button>
            <button
              onClick={handleThermalPrint}
              title="Cetak langsung ke printer Bluetooth 58mm via RawBT"
              className="py-3 px-3 bg-amber-50 hover:bg-amber-100 active:scale-[0.99] text-amber-900 font-extrabold rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 border border-amber-200 transition"
            >
              <Bluetooth className="w-4 h-4" />
              Thermal BT
            </button>
            <button
              onClick={handlePrint}
              className="flex-1 py-3 px-3 bg-agri-700 hover:bg-agri-800 active:scale-[0.99] text-white font-extrabold rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md transition"
            >
              <Printer className="w-4 h-4" />
              Print Nota
            </button>
          </div>
        </div>
      </div>

      {/* Portal khusus untuk printer: hanya 1 lembar nota, tidak ikut mencetak latar belakang halaman */}
      {portalTarget &&
        createPortal(
          <ReceiptContent transaction={transaction} branch={branch} paperSize={paperSize} />,
          portalTarget
        )}
    </>
  );
}
