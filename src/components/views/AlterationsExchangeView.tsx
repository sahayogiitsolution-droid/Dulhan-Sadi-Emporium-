import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  MessageCircle,
  Plus,
  Printer,
  RotateCcw,
  Scissors,
  X,
} from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { AlterationOrder } from '../../types/erp';
import {
  buildWhatsAppLink,
  formatDateShort,
  formatINR,
  generateOTP,
  todayYMD,
  uid,
} from '../../utils/format';
import { BarcodeSVG } from '../shared/BarcodeSVG';

export const AlterationsExchangeView: React.FC = () => {
  const {
    state,
    activeTenant,
    addAlteration,
    updateAlteration,
    processReturnAndCreditNote,
    notify,
  } = useERP();

  const [tab, setTab] = useState<'alterations' | 'exchanges'>('alterations');

  // New Alteration Form
  const [invoiceId, setInvoiceId] = useState(state.invoices[0]?.id || 'inv-1');
  const [tailorId, setTailorId] = useState(
    state.employees.find((e) => e.role === 'Tailor / Master')?.id || 'emp-6'
  );
  const [notes, setNotes] = useState('Sleeve length 24.5", waist taper 1", keep original cuff');
  const [dueDate, setDueDate] = useState(todayYMD());
  const [otpInputMap, setOtpInputMap] = useState<Record<string, string>>({});
  const [printingSlip, setPrintingSlip] = useState<AlterationOrder | null>(null);

  // Exchange & Credit Note Form
  const [returnInvoiceId, setReturnInvoiceId] = useState(state.invoices[0]?.id || 'inv-1');
  const [selectedLineIds, setSelectedLineIds] = useState<string[]>([]);
  const [restockItems, setRestockItems] = useState(true);
  const [returnReason, setReturnReason] = useState('Size Fit Mismatch');

  const tailors = state.employees.filter((e) => e.active && e.role === 'Tailor / Master');
  const selectedReturnInvoice = state.invoices.find((i) => i.id === returnInvoiceId);

  const handlePhotoUpload = (alt: AlterationOrder, file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      updateAlteration(alt.id, { photos: [...alt.photos, dataUrl] });
      notify('Finished garment photo attached to alteration slip');
    };
    reader.readAsDataURL(file);
  };

  const handleDeliverWithOTP = (alt: AlterationOrder) => {
    const typed = (otpInputMap[alt.id] || '').trim();
    if (typed !== alt.deliveryOTP) {
      notify(`OTP mismatch! Expected customer delivery OTP: ${alt.deliveryOTP}`, 'error');
      return;
    }
    updateAlteration(alt.id, { status: 'delivered' });
    notify(`Alteration ${alt.slipNo} verified & delivered`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Tailor Alteration Slips, Exchanges &amp; Credit Notes
          </h1>
          <p className="text-xs text-slate-500">
            Track Pending → In-Progress → Ready → OTP Delivered alterations &amp; issue barcoded Credit Notes
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setTab('alterations')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'alterations' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>Tailor Alterations ({state.alterations.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('exchanges')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'exchanges' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Exchange &amp; Credit Notes ({state.creditNotes.length})</span>
          </button>
        </div>
      </div>

      {tab === 'alterations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* New Alteration Slip Creator */}
          <div className="lg:col-span-4 rounded-lg border border-slate-200 bg-white p-4 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900">Create Alteration (Tailor) Slip</h3>
            <div>
              <label className="block text-slate-600 mb-1">Link to Bill / Invoice</label>
              <select
                value={invoiceId}
                onChange={(e) => setInvoiceId(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              >
                {state.invoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNo} · {inv.customerName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Assign Tailor / Master</label>
              <select
                value={tailorId}
                onChange={(e) => setTailorId(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              >
                {tailors.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Measurements &amp; Fitting Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded border border-slate-300 p-2"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Promised Delivery Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const inv = state.invoices.find((i) => i.id === invoiceId);
                const tailor = state.employees.find((e) => e.id === tailorId);
                if (!inv) return;
                const cust = state.customers.find((c) => c.id === inv.customerId);
                addAlteration({
                  id: uid('alt'),
                  slipNo: `ALT-2026-${405 + state.alterations.length}`,
                  invoiceId: inv.id,
                  invoiceNo: inv.invoiceNo,
                  itemName: inv.items.map((i) => `${i.name} (${i.sizeOrRollLabel})`).join(', '),
                  customerName: inv.customerName,
                  customerPhone: cust?.phone || activeTenant.phone,
                  tailorId,
                  tailorName: tailor?.name || 'Master Salim Ansari',
                  measurementsOrNotes: notes,
                  photos: [],
                  dueDate,
                  status: 'pending',
                  deliveryOTP: generateOTP(),
                  createdAt: new Date().toISOString(),
                });
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-slate-900 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Generate Alteration Slip &amp; OTP</span>
            </button>
          </div>

          {/* Alteration Board */}
          <div className="lg:col-span-8 space-y-3">
            {state.alterations.map((alt) => {
              const waReadyMsg = `Namaste ${alt.customerName}, your garment (${alt.itemName}) under Alteration Slip *${alt.slipNo}* is READY for delivery at *${activeTenant.shopName}*. Your Delivery OTP is *${alt.deliveryOTP}*${
                alt.photos.length > 0 ? ' (Finished fitting photo attached on counter)' : ''
              }.`;
              return (
                <div
                  key={alt.id}
                  className="rounded-lg border border-slate-200 bg-white p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-slate-500">
                      <span className="font-mono font-bold text-slate-900">{alt.slipNo}</span>
                      <span>·</span>
                      <span className="font-mono">Bill {alt.invoiceNo}</span>
                      <span>·</span>
                      <span>Tailor: {alt.tailorName}</span>
                      <span>·</span>
                      <span>Due: {formatDateShort(alt.dueDate)}</span>
                      <span>·</span>
                      <span className="font-mono text-slate-900">OTP: {alt.deliveryOTP}</span>
                    </div>
                    <p className="font-semibold text-slate-900 text-sm">{alt.itemName}</p>
                    <p className="text-slate-600">
                      Customer: <strong>{alt.customerName}</strong> ({alt.customerPhone}) — {alt.measurementsOrNotes}
                    </p>

                    {alt.photos.length > 0 && (
                      <div className="flex items-center gap-2 pt-1">
                        {alt.photos.map((src, i) => (
                          <img
                            key={i}
                            src={src}
                            alt="Finished garment"
                            referrerPolicy="no-referrer"
                            className="h-10 w-10 rounded object-cover border border-slate-200"
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    {/* Status Pipeline */}
                    <div className="inline-flex rounded bg-slate-100 p-0.5 gap-0.5">
                      {(['pending', 'in-progress', 'ready'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateAlteration(alt.id, { status: st })}
                          className={`px-2 py-1 rounded text-[11px] font-medium capitalize cursor-pointer ${
                            alt.status === st
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                      {alt.status === 'delivered' && (
                        <span className="px-2 py-1 rounded bg-emerald-700 text-white text-[11px] font-medium">
                          Delivered
                        </span>
                      )}
                    </div>

                    {/* OTP Verification for Delivery */}
                    {alt.status !== 'delivered' && (
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          maxLength={4}
                          placeholder={`OTP (${alt.deliveryOTP})`}
                          value={otpInputMap[alt.id] || ''}
                          onChange={(e) =>
                            setOtpInputMap((prev) => ({ ...prev, [alt.id]: e.target.value }))
                          }
                          className="w-24 rounded border border-slate-300 px-2 py-1 font-mono text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleDeliverWithOTP(alt)}
                          className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-white font-medium hover:bg-emerald-800 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Verify &amp; Deliver</span>
                        </button>
                      </div>
                    )}

                    {/* Photo upload, Print Slip & WhatsApp Alert */}
                    <div className="flex items-center gap-1.5">
                      <label className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-50 cursor-pointer">
                        <Camera className="w-3 h-3" />
                        <span>Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handlePhotoUpload(alt, e.target.files?.[0] || null)}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setPrintingSlip(alt)}
                        className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Printer className="w-3 h-3" />
                        <span>Print Slip</span>
                      </button>
                      <a
                        href={buildWhatsAppLink(alt.customerPhone, waReadyMsg)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>Ready Alert</span>
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'exchanges' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Return & Credit Note Issuer */}
          <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-4 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900">
              Process Exchange &amp; Issue Credit Note
            </h3>
            <div>
              <label className="block text-slate-600 mb-1">Select Source Invoice</label>
              <select
                value={returnInvoiceId}
                onChange={(e) => {
                  setReturnInvoiceId(e.target.value);
                  setSelectedLineIds([]);
                }}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              >
                {state.invoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNo} · {inv.customerName} ({formatINR(inv.grandTotal)})
                  </option>
                ))}
              </select>
            </div>

            {selectedReturnInvoice && (
              <div className="space-y-1.5">
                <p className="font-medium text-slate-700">Select Returned Items:</p>
                {selectedReturnInvoice.items.map((li) => {
                  const checked = selectedLineIds.includes(li.id);
                  return (
                    <label
                      key={li.id}
                      className={`flex items-center justify-between rounded border p-2 cursor-pointer ${
                        checked ? 'border-slate-900 bg-slate-50' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedLineIds((prev) =>
                              checked ? prev.filter((x) => x !== li.id) : [...prev, li.id]
                            )
                          }
                        />
                        <span>
                          {li.name} ({li.sizeOrRollLabel}) x {li.qty} {li.unitType}
                        </span>
                      </div>
                      <span className="font-mono font-semibold">{formatINR(li.lineTotal)}</span>
                    </label>
                  );
                })}
              </div>
            )}

            <div>
              <label className="block text-slate-600 mb-1">Return Reason (Captured for Analytics)</label>
              <select
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              >
                <option value="Size Fit Mismatch">Size Fit Mismatch</option>
                <option value="Color Preference Exchange">Color Preference Exchange</option>
                <option value="Weave / Stitching Defect">Weave / Stitching Defect</option>
                <option value="Gift Exchange">Gift Exchange</option>
              </select>
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={restockItems}
                onChange={(e) => setRestockItems(e.target.checked)}
              />
              <span>Restock returned quantity back to inventory (uncheck if damaged)</span>
            </label>

            <button
              type="button"
              onClick={() => {
                if (selectedLineIds.length === 0) {
                  notify('Select at least one line item from the invoice to return', 'error');
                  return;
                }
                processReturnAndCreditNote({
                  invoiceId: returnInvoiceId,
                  returnedLineIds: selectedLineIds,
                  restock: restockItems,
                  reason: returnReason,
                });
                setSelectedLineIds([]);
              }}
              className="w-full rounded-md bg-slate-900 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
            >
              Issue Credit Note
            </button>
          </div>

          {/* Active Credit Notes Register */}
          <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Credit Notes Register (Redeemable at POS Counter)
            </h3>
            <div className="divide-y divide-slate-100">
              {state.creditNotes.map((cn) => (
                <div key={cn.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-mono font-bold text-slate-900">
                      {cn.code} · Source: {cn.sourceInvoiceNo}
                    </p>
                    <p className="text-slate-500">
                      {cn.customerName} · Reason: {cn.reason} · {formatDateShort(cn.createdAt)}
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="font-bold text-emerald-700">
                      Bal: {formatINR(cn.remainingAmount)}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Issued: {formatINR(cn.amount)} ({cn.status})
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Printable Alteration Slip Modal */}
      {printingSlip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white shadow-xl overflow-hidden">
            <div className="no-print flex items-center justify-between border-b border-slate-200 px-4 py-3 bg-slate-50">
              <h3 className="text-xs font-semibold text-slate-900">
                Print Tailor Alteration Slip · {printingSlip.slipNo}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 rounded bg-slate-900 px-3 py-1 text-xs font-medium text-white cursor-pointer"
                >
                  <Printer className="w-3 h-3" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintingSlip(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div id="print-area" className="p-5 text-xs space-y-3">
              <div className="text-center border-b border-dashed border-slate-300 pb-3">
                <h2 className="text-base font-bold text-slate-900">{activeTenant.shopName}</h2>
                <p className="text-[11px] text-slate-500">TAILOR ALTERATION &amp; FITTING SLIP</p>
              </div>
              <div className="space-y-1 font-mono">
                <p>
                  Slip No: <strong>{printingSlip.slipNo}</strong> · Bill: {printingSlip.invoiceNo}
                </p>
                <p className="font-sans">
                  Customer: <strong>{printingSlip.customerName}</strong> ({printingSlip.customerPhone})
                </p>
                <p className="font-sans">
                  Assigned Master: <strong>{printingSlip.tailorName}</strong>
                </p>
                <p>Promised Delivery: {formatDateShort(printingSlip.dueDate)}</p>
                <p>
                  Customer Delivery OTP: <strong>{printingSlip.deliveryOTP}</strong>
                </p>
              </div>
              <div className="rounded border border-slate-200 p-2.5 bg-slate-50">
                <p className="font-semibold text-slate-900">{printingSlip.itemName}</p>
                <p className="mt-1 text-slate-700">{printingSlip.measurementsOrNotes}</p>
              </div>
              <div className="flex justify-center pt-2">
                <BarcodeSVG value={printingSlip.slipNo} height={30} width={1.2} fontSize={10} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
