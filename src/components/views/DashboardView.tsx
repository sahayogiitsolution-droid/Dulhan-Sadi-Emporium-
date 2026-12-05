import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Barcode,
  Moon,
  Printer,
  RefreshCw,
  Scissors,
  ShoppingCart,
  Sun,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { formatDateShort, formatINR, formatMeters, todayYMD } from '../../utils/format';
import { InvoicePrintModal } from '../shared/InvoicePrintModal';
import { Invoice } from '../../types/erp';

interface DashboardViewProps {
  onNavigate: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const {
    state,
    activeTenant,
    session,
    hasPermission,
    isOnline,
    pendingSyncCount,
    syncNow,
  } = useERP();

  const [darkMode, setDarkMode] = useState(false);
  const [selectedInvoiceForPrint, setSelectedInvoiceForPrint] = useState<Invoice | null>(null);

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    if (next) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const canViewMargin = hasPermission('view_cost_margin');
  const completedInvoices = state.invoices.filter((i) => i.status === 'completed');

  const totalBilledSales = completedInvoices.reduce((s, i) => s + i.grandTotal, 0);
  const todayBilledSales =
    completedInvoices
      .filter((i) => (i.date || '').startsWith(todayYMD()))
      .reduce((s, i) => s + i.grandTotal, 0) || totalBilledSales;
  const totalGstCollected = completedInvoices.reduce((s, i) => s + i.gstTotal, 0);

  const grossProfit = completedInvoices.reduce((sum, inv) => {
    const invProfit = inv.items.reduce((acc, li) => {
      const revenueBeforeTax = li.unitPrice * li.qty - li.discountAmount;
      const cost = li.costPrice * li.qty;
      return acc + (revenueBeforeTax - cost);
    }, 0);
    return sum + invProfit;
  }, 0);

  const totalCostBase = completedInvoices.reduce(
    (s, inv) => s + inv.items.reduce((a, li) => a + li.costPrice * li.qty, 0),
    0
  );
  const marginPct =
    totalBilledSales > 0 ? Math.round((grossProfit / Math.max(1, totalBilledSales - totalGstCollected)) * 100) : 0;

  const lowStockVariants = state.variants.filter((v) => v.stockQty <= v.reorderLevel);
  const cutPieceRolls = state.fabricRolls.filter(
    (r) => r.isCutPiece || r.remainingMeters < activeTenant.cutPieceThresholdMeters
  );
  const pendingAlterations = state.alterations.filter((a) => a.status !== 'delivered');

  const todayStr = todayYMD();
  const todayAttendance = state.attendance.filter((a) => a.date === todayStr);
  const presentStaffCount =
    todayAttendance.filter(
      (a) => a.status === 'present' || a.status === 'late' || a.status === 'half-day'
    ).length || state.employees.filter((e) => e.active).length;
  const totalActiveStaff = state.employees.filter((e) => e.active).length || state.employees.length;

  const totalUdhaar = Math.abs(state.customers.reduce((s, c) => s + (c.udhaarBalance || 0), 0));

  return (
    <div className="space-y-6">
      {/* Header Banner matching reference screenshot */}
      <div className="glass-panel rounded-xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white dark:bg-slate-900">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Dashboard
          </h1>
          <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Staff: {session.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">GSTIN {activeTenant.gstin}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>{activeTenant.shopName}</span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span>Role: {session.role}</span>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
              isOnline
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-400'
                : 'border-amber-200 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-400'
            }`}
          >
            <span>{isOnline ? 'Online' : 'Offline'}</span>
          </div>

          <button
            type="button"
            onClick={toggleDarkMode}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
            title="Toggle Dark / Light Mode"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-500" /> : <Moon className="w-3.5 h-3.5 text-slate-700" />}
          </button>
        </div>
      </div>

      {/* KPI Strip (5 Cards exactly as in reference screenshot) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Card 1 */}
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xs hover:shadow-md transition">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total Billed Sales
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatINR(totalBilledSales)}
          </p>
          <p className="mt-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
            Today Sell: {formatINR(todayBilledSales)}
          </p>
        </div>

        {/* Card 2 */}
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xs hover:shadow-md transition">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Gross Profit Margin
          </p>
          {canViewMargin ? (
            <>
              <p className="mt-1.5 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatINR(grossProfit)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono">
                Margin: {marginPct}%
              </p>
            </>
          ) : (
            <>
              <p className="mt-1.5 font-mono text-lg font-semibold text-slate-400">Restricted</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Owner view only</p>
            </>
          )}
        </div>

        {/* Card 3 */}
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xs hover:shadow-md transition">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Low Stock &amp; Rolls
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            {lowStockVariants.length + cutPieceRolls.length} Alerts
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Includes Cut-Pieces
          </p>
        </div>

        {/* Card 4 */}
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xs hover:shadow-md transition">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Tailor Alterations
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {pendingAlterations.length} Active
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono">
            Udhaar: {formatINR(totalUdhaar)}
          </p>
        </div>

        {/* Card 5 */}
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xs hover:shadow-md transition">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Staff Present Today
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {presentStaffCount} / {totalActiveStaff}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Attendance Live
          </p>
        </div>
      </div>

      {/* Recent GST Invoices Table Card matching the screenshot */}
      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Recent GST Invoices</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Quick access to counter bills, thermal &amp; A4 prints</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('pos')}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500 transition shadow-sm cursor-pointer"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>+ New POS Bill</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-semibold">
                <th className="px-6 py-3">INVOICE #</th>
                <th className="px-6 py-3">DATE</th>
                <th className="px-6 py-3">CUSTOMER</th>
                <th className="px-6 py-3 text-right">TOTAL</th>
                <th className="px-6 py-3 text-center">PRINT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.invoices.slice(0, 10).map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition">
                  <td className="px-6 py-3.5 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                    {inv.invoiceNo}
                  </td>
                  <td className="px-6 py-3.5 text-slate-600 dark:text-slate-300">
                    {formatDateShort(inv.date)}
                  </td>
                  <td className="px-6 py-3.5 font-medium text-slate-900 dark:text-white">
                    {inv.customerName}
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono font-semibold text-slate-900 dark:text-white">
                    {formatINR(inv.grandTotal)}
                  </td>
                  <td className="px-6 py-3.5 text-center">
                    <div className="inline-flex items-center gap-1.5 justify-center">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedInvoiceForPrint(inv);
                        }}
                        className="rounded bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 px-2.5 py-1 text-[11px] font-medium text-white transition cursor-pointer"
                      >
                        Thermal
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedInvoiceForPrint(inv);
                        }}
                        className="rounded bg-indigo-600 hover:bg-indigo-500 px-2.5 py-1 text-[11px] font-medium text-white transition cursor-pointer"
                      >
                        A4 GST
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoice Print Modal */}
      {selectedInvoiceForPrint && (
        <InvoicePrintModal
          invoice={selectedInvoiceForPrint}
          onClose={() => setSelectedInvoiceForPrint(null)}
        />
      )}
    </div>
  );
};
