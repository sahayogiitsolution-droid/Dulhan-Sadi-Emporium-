import React, { useState } from 'react';
import { MessageCircle, Printer, X } from 'lucide-react';
import { Invoice, PrintFormat } from '../../types/erp';
import { useERP } from '../../context/ERPContext';
import { buildWhatsAppLink, formatDateTime, formatINR } from '../../utils/format';
import { BarcodeSVG, UpiQrSvg } from './BarcodeSVG';

interface InvoicePrintModalProps {
  invoice: Invoice | null;
  onClose: () => void;
}

export const InvoicePrintModal: React.FC<InvoicePrintModalProps> = ({ invoice, onClose }) => {
  const { activeTenant, state } = useERP();
  const [format, setFormat] = useState<PrintFormat>(activeTenant.defaultPrintFormat);
  const customer = state.customers.find((c) => c.id === invoice?.customerId);
  const [whatsappPhone, setWhatsappPhone] = useState(customer?.phone || activeTenant.phone || '9825012345');

  if (!invoice) return null;

  const salesman = state.employees.find((e) => e.id === invoice.salesmanId);
  const upiUri = `upi://pay?pa=${encodeURIComponent(activeTenant.upiId)}&pn=${encodeURIComponent(
    activeTenant.shopName
  )}&am=${invoice.grandTotal.toFixed(2)}&cu=INR&tn=${encodeURIComponent(invoice.invoiceNo)}`;

  const whatsappMessage = [
    `Namaste ${invoice.customerName},`,
    `Thank you for shopping at *${activeTenant.shopName}*!`,
    `Invoice: *${invoice.invoiceNo}*`,
    `Date: ${formatDateTime(invoice.date)}`,
    `Items:`,
    ...invoice.items.map(
      (i) =>
        `• ${i.name} (${i.sizeOrRollLabel}) x ${i.unitType === 'MTR' ? i.qty.toFixed(2) + 'm' : i.qty + ' pcs'} = ${formatINR(i.lineTotal)}`
    ),
    `GST Included: ${formatINR(invoice.gstTotal)}`,
    `*Net Total: ${formatINR(invoice.grandTotal)}*`,
    activeTenant.invoiceFooter,
  ].join('\n');

  const isThermal = format === 'thermal-80mm' || format === 'thermal-58mm';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-lg border border-slate-200 bg-white shadow-xl flex flex-col max-h-[92vh]">
        {/* Toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 bg-slate-50">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-semibold text-slate-900">Invoice Preview · {invoice.invoiceNo}</h3>
            <div className="flex items-center gap-1 rounded-md bg-slate-200/70 p-0.5">
              {(['thermal-80mm', 'thermal-58mm', 'a4'] as PrintFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormat(fmt)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    format === fmt ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {fmt === 'thermal-80mm' ? 'Thermal 80mm' : fmt === 'thermal-58mm' ? 'Thermal 58mm' : 'A4 GST'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-white border border-slate-300 rounded-md px-2 py-1">
              <span className="text-[10px] text-slate-500 font-mono">WhatsApp +91:</span>
              <input
                type="text"
                value={whatsappPhone}
                onChange={(e) => setWhatsappPhone(e.target.value)}
                className="w-28 text-xs font-mono border-0 focus:outline-hidden p-0 text-slate-800"
                placeholder="Mobile..."
              />
            </div>
            <a
              href={buildWhatsAppLink(whatsappPhone, whatsappMessage)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-emerald-600 bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 whitespace-nowrap shadow-xs"
              title="Send bill summary as text on WhatsApp"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Send WhatsApp Text</span>
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap cursor-pointer shadow-xs"
              title="Save as PDF or Print"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const printArea = document.getElementById('print-area');
                if (!printArea) return;
                const htmlContent = `<!DOCTYPE html><html><head><title>Invoice ${invoice.invoiceNo}</title><style>body{font-family:sans-serif;padding:20px;color:#111;}table{width:100%;border-collapse:collapse;}th,td{border:1px solid #ddd;padding:8px;text-align:left;}th{background:#f4f4f4;}</style></head><body>${printArea.innerHTML}</body></html>`;
                const blob = new Blob([htmlContent], { type: 'text/html' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${invoice.invoiceNo}.html`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 hover:bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white whitespace-nowrap cursor-pointer shadow-xs"
              title="Download invoice file instantly"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Download File</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Informative Banner regarding WhatsApp PDF vs Text */}
        <div className="no-print bg-amber-50 border-b border-amber-200 px-5 py-2 text-[11px] text-amber-900 flex items-center justify-between">
          <span>
            <strong>WhatsApp Sharing Note:</strong> WhatsApp web links only support sending text messages directly. To send the actual bill as a PDF file, click <strong>"Download Bill as PDF"</strong> to save it to your device, then attach the PDF file in your WhatsApp chat!
          </span>
        </div>

        {/* Printable Document */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-100 flex justify-center">
          <div
            id="print-area"
            className={`bg-white text-slate-900 border border-slate-200 ${
              format === 'thermal-58mm'
                ? 'w-[240px] p-3 text-[11px]'
                : format === 'thermal-80mm'
                ? 'w-[320px] p-4 text-xs'
                : 'w-full max-w-[760px] p-8 text-sm'
            }`}
          >
            {/* Header */}
            <div className={isThermal ? 'text-center border-b border-dashed border-slate-300 pb-3' : 'flex justify-between items-start border-b border-slate-300 pb-5'}>
              <div>
                <p className="text-[10px] tracking-wider text-slate-500">{activeTenant.invoiceHeader}</p>
                <h2 className={`${isThermal ? 'text-base' : 'text-2xl'} font-bold text-slate-900 mt-0.5`}>
                  {activeTenant.shopName}
                </h2>
                <p className="text-slate-600 mt-0.5">{activeTenant.address}</p>
                <p className="text-slate-600 font-mono">
                  GSTIN: {activeTenant.gstin} · Ph: {activeTenant.phone}
                </p>
              </div>

              {!isThermal && (
                <div className="text-right font-mono text-xs space-y-1">
                  <p className="text-sm font-bold text-slate-900">{invoice.invoiceNo}</p>
                  <p className="text-slate-600">{formatDateTime(invoice.date)}</p>
                  <p className="text-slate-600">Salesperson: {salesman?.name || 'Counter'}</p>
                </div>
              )}
            </div>

            {/* Meta Info */}
            <div className={`py-2.5 border-b ${isThermal ? 'border-dashed' : ''} border-slate-200 flex flex-wrap justify-between gap-2 text-xs`}>
              <div>
                <p className="text-slate-500">Billed To</p>
                <p className="font-semibold text-slate-900">{invoice.customerName}</p>
                {customer && <p className="font-mono text-slate-600">{customer.phone}</p>}
              </div>
              {isThermal && (
                <div className="text-right font-mono">
                  <p className="font-semibold">{invoice.invoiceNo}</p>
                  <p className="text-slate-500">{formatDateTime(invoice.date)}</p>
                  <p className="text-slate-500">Staff: {salesman?.name?.split(' ')[0] || 'Counter'}</p>
                </div>
              )}
            </div>

            {/* Line Items */}
            <table className="w-full mt-3 border-collapse">
              <thead>
                <tr className="border-b border-slate-300 text-left text-[11px] text-slate-500">
                  <th className="py-1.5 font-medium">Item / Details</th>
                  {!isThermal && <th className="py-1.5 font-medium">HSN</th>}
                  <th className="py-1.5 font-medium text-right">Qty</th>
                  <th className="py-1.5 font-medium text-right">Rate</th>
                  {!isThermal && <th className="py-1.5 font-medium text-right">GST</th>}
                  <th className="py-1.5 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoice.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2 pr-2">
                      <p className="font-medium text-slate-900 leading-tight">{item.name}</p>
                      <p className="text-[10px] text-slate-500">
                        {item.sizeOrRollLabel} · GST {item.gstRate}%
                        {item.isCutPiece ? ' · Cut-Piece' : ''}
                      </p>
                    </td>
                    {!isThermal && <td className="py-2 font-mono text-xs text-slate-600">{item.hsnCode}</td>}
                    <td className="py-2 text-right font-mono whitespace-nowrap">
                      {item.unitType === 'MTR' ? `${item.qty.toFixed(2)}m` : `${item.qty}pc`}
                    </td>
                    <td className="py-2 text-right font-mono whitespace-nowrap">
                      {item.unitPrice.toFixed(2)}
                    </td>
                    {!isThermal && (
                      <td className="py-2 text-right font-mono text-xs text-slate-600 whitespace-nowrap">
                        {item.gstRate}% ({item.gstAmount.toFixed(2)})
                      </td>
                    )}
                    <td className="py-2 text-right font-mono font-medium whitespace-nowrap">
                      {item.lineTotal.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div className={`mt-3 pt-3 border-t ${isThermal ? 'border-dashed' : ''} border-slate-300 space-y-1 text-xs`}>
              <div className="flex justify-between">
                <span className="text-slate-600">Taxable Subtotal</span>
                <span className="font-mono">{formatINR(invoice.subtotal)}</span>
              </div>
              {invoice.discountTotal > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="font-mono">-{formatINR(invoice.discountTotal)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600">CGST ({(invoice.gstTotal / 2).toFixed(2)}) + SGST ({(invoice.gstTotal / 2).toFixed(2)})</span>
                <span className="font-mono">{formatINR(invoice.gstTotal)}</span>
              </div>
              {invoice.loyaltyRedeemed > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Loyalty Redeemed</span>
                  <span className="font-mono">-{formatINR(invoice.loyaltyRedeemed)}</span>
                </div>
              )}
              {invoice.creditNoteRedeemed > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Credit Note ({invoice.creditNoteCode})</span>
                  <span className="font-mono">-{formatINR(invoice.creditNoteRedeemed)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-300 text-sm font-bold">
                <span>Grand Total</span>
                <span className="font-mono">{formatINR(invoice.grandTotal)}</span>
              </div>
            </div>

            {/* Payments */}
            <div className="mt-3 pt-2 border-t border-slate-200 text-xs">
              <p className="text-slate-500 font-medium mb-1">Payments</p>
              {invoice.payments.map((p, idx) => (
                <div key={idx} className="flex justify-between font-mono text-slate-700">
                  <span>
                    {p.mode}
                    {p.reference ? ` (${p.reference})` : ''}
                  </span>
                  <span>{formatINR(p.amount)}</span>
                </div>
              ))}
            </div>

            {/* Barcode & UPI QR */}
            <div className={`mt-4 pt-3 border-t ${isThermal ? 'border-dashed flex flex-col items-center gap-3' : 'flex items-center justify-between gap-4'} border-slate-200`}>
              <div className="flex flex-col items-center">
                <BarcodeSVG value={invoice.invoiceNo} height={32} width={1.2} fontSize={10} />
              </div>
              <div className="flex items-center gap-3">
                <UpiQrSvg upiUri={upiUri} size={isThermal ? 86 : 96} />
                <div className="text-[10px] text-slate-600">
                  <p className="font-semibold text-slate-800">Scan to Pay UPI</p>
                  <p className="font-mono">{activeTenant.upiId}</p>
                </div>
              </div>
            </div>

            {/* Terms & Footer */}
            <div className="mt-4 pt-3 border-t border-slate-200 text-[10px] text-slate-500 space-y-1">
              <p className="font-medium text-slate-700">{activeTenant.invoiceFooter}</p>
              <p>{activeTenant.invoiceTerms}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
