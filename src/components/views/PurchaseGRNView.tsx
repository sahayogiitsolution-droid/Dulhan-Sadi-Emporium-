import React, { useState } from 'react';
import { Truck, Plus, CheckCircle2, FileText, ArrowRight } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { PurchaseGRN, PurchaseGRNItem } from '../../types/erp';
import { formatINR, todayYMD, uid } from '../../utils/format';

interface PurchaseGRNViewProps {
  onNavigate?: (tab: string) => void;
}

export const PurchaseGRNView: React.FC<PurchaseGRNViewProps> = () => {
  const { state, activeTenant, session, recordPurchaseGRN, recordSupplierPayment, notify } = useERP();

  const [selectedSupplierId, setSelectedSupplierId] = useState(state.suppliers[0]?.id || 'sup-1');
  const [supplierBillRef, setSupplierBillRef] = useState('INV-SUP-99');
  const [lotSummary, setLotSummary] = useState('Linen Casual Shirts (24 PCS)');
  const [amount, setAmount] = useState<number>(22080);
  const [barcodesCount, setBarcodesCount] = useState<number>(24);

  const handlePostGRN = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) {
      notify('Enter valid purchase amount', 'error');
      return;
    }

    const grnNo = `GRN-2026-0${80 + state.purchaseGRNs.length + 1}`;
    const sampleProduct = state.products[0];

    const grnItem: PurchaseGRNItem = {
      productId: sampleProduct?.id || 'prod-1',
      productName: lotSummary,
      category: 'readymade',
      variantOrRollLabel: 'Assorted Sizes & Colors',
      qtyOrMeters: barcodesCount,
      unitCost: Number((amount / Math.max(1, barcodesCount)).toFixed(2)),
      lineTotal: amount,
      generatedBarcode: `BC-${Math.floor(100000 + Math.random() * 900000)}`,
    };

    const newGRN: PurchaseGRN = {
      id: uid('grn'),
      grnNo,
      supplierId: selectedSupplierId,
      branchId: 'br-1',
      invoiceRef: supplierBillRef,
      date: todayYMD(),
      items: [grnItem],
      totalAmount: amount,
      generatedBarcodesCount: barcodesCount,
    };

    recordPurchaseGRN(newGRN, amount);
  };

  return (
    <div className="space-y-6">
      {/* Header matching reference screenshot */}
      <div className="glass-panel rounded-xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white dark:bg-slate-900">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Truck className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            <span>Purchase GRN</span>
          </h1>
          <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Staff: {session.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">GSTIN {activeTenant.gstin}</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Online</span>
          </div>
        </div>
      </div>

      {/* New Purchase Entry (GRN) Card */}
      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xs">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
          New Purchase Entry (GRN)
        </h2>
        <form onSubmit={handlePostGRN} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                SUPPLIER
              </label>
              <select
                aria-label="Select Supplier"
                value={selectedSupplierId}
                onChange={(e) => setSelectedSupplierId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-900 dark:text-white"
              >
                {state.suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.city})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                SUPPLIER BILL REF
              </label>
              <input
                type="text"
                value={supplierBillRef}
                onChange={(e) => setSupplierBillRef(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
                placeholder="INV-SUP-99"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              LOT / ROLL SUMMARY
            </label>
            <input
              type="text"
              value={lotSummary}
              onChange={(e) => setLotSummary(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white"
              placeholder="e.g. Linen Casual Shirts (24 PCS) or Raymond Suiting 50m Roll"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                AMOUNT (₹)
              </label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                BARCODES COUNT
              </label>
              <input
                type="number"
                value={barcodesCount}
                onChange={(e) => setBarcodesCount(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 text-xs font-medium text-white transition shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Post GRN &amp; Generate Barcodes</span>
            </button>
          </div>
        </form>
      </div>

      {/* Recent GRN Register Table */}
      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Purchase GRN Register</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-semibold">
                <th className="px-6 py-3">GRN #</th>
                <th className="px-6 py-3">SUPPLIER</th>
                <th className="px-6 py-3">DETAILS</th>
                <th className="px-6 py-3 text-right">AMOUNT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.purchaseGRNs.map((g) => {
                const sup = state.suppliers.find((s) => s.id === g.supplierId);
                return (
                  <tr key={g.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition">
                    <td className="px-6 py-3.5 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                      {g.grnNo}
                    </td>
                    <td className="px-6 py-3.5 font-medium text-slate-900 dark:text-white">
                      {sup?.name || 'Wholesale Supplier'}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600 dark:text-slate-300">
                      {g.items.map((i) => i.productName).join(' · ')} ({g.generatedBarcodesCount} Barcodes)
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono font-semibold text-slate-900 dark:text-white">
                      {formatINR(g.totalAmount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Supplier Ledger & Debit Notes Section */}
      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Supplier Ledger &amp; Debit Notes
          </h2>
          <span className="text-xs text-slate-500 font-mono">
            {state.suppliers.length} active wholesale partners
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {state.suppliers.map((sup) => (
            <div
              key={sup.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 p-4 space-y-3 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white">{sup.name}</h3>
                    <p className="text-[11px] text-slate-500 font-mono">{sup.gstin}</p>
                  </div>
                  <span className="rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                    Score: {sup.performanceScore}%
                  </span>
                </div>

                <div className="mt-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Due Balance</p>
                  <p className="font-mono text-base font-bold text-red-600 dark:text-red-400 tabular-nums">
                    {formatINR(sup.balanceDue)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => recordSupplierPayment(sup.id, 5000, false)}
                  className="flex-1 rounded-md bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-medium text-white transition text-center cursor-pointer"
                >
                  Pay ₹5k
                </button>
                <button
                  type="button"
                  onClick={() => recordSupplierPayment(sup.id, 2000, true)}
                  className="flex-1 rounded-md bg-amber-600 hover:bg-amber-500 px-3 py-1.5 text-xs font-medium text-white transition text-center cursor-pointer"
                >
                  Debit Note
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
