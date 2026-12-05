import React, { useState } from 'react';
import { useERP } from '../../context/ERPContext';
import { daysSince, formatINR } from '../../utils/format';

export const ReportsAnalyticsView: React.FC = () => {
  const { state, hasPermission, applyQuickDiscount } = useERP();
  const canViewMargin = hasPermission('view_cost_margin');
  const [deadDaysFilter, setDeadDaysFilter] = useState<60 | 90 | 180>(60);

  const completedInvoices = state.invoices.filter((i) => i.status === 'completed');

  // GST Slab Summary
  const gst5Items = completedInvoices.flatMap((i) =>
    i.items.filter((li) => li.gstRate === 5)
  );
  const gst12Items = completedInvoices.flatMap((i) =>
    i.items.filter((li) => li.gstRate === 12)
  );
  const gst5Taxable = gst5Items.reduce(
    (s, li) => s + (li.unitPrice * li.qty - li.discountAmount),
    0
  );
  const gst5Tax = gst5Items.reduce((s, li) => s + li.gstAmount, 0);
  const gst12Taxable = gst12Items.reduce(
    (s, li) => s + (li.unitPrice * li.qty - li.discountAmount),
    0
  );
  const gst12Tax = gst12Items.reduce((s, li) => s + li.gstAmount, 0);

  // Dead Stock Products
  const deadStockProducts = state.products.filter(
    (p) => daysSince(p.lastSoldAt) >= deadDaysFilter
  );

  // Salesman Commission & Target Achievement
  const salesmen = state.employees.filter(
    (e) => e.role === 'Salesman' || e.role === 'Store Manager'
  );

  // Return Reason Breakdown
  const returnReasonCounts: Record<string, number> = {};
  state.creditNotes.forEach((cn) => {
    returnReasonCounts[cn.reason] = (returnReasonCounts[cn.reason] || 0) + 1;
  });

  // Size-Color Matrix Heatmap
  const sizes = ['S', 'M', 'L', 'XL', '32', '34'];
  const colors = ['Ivory', 'Sage Green', 'Sky Blue', 'Crisp White', 'Indigo Rinse', 'Emerald Gold'];

  // ABC Analysis by product revenue
  const productRevenue = state.products
    .map((p) => {
      const rev = completedInvoices
        .flatMap((i) => i.items)
        .filter((li) => li.productId === p.id)
        .reduce((s, li) => s + li.lineTotal, 0);
      return { product: p, revenue: rev };
    })
    .sort((a, b) => b.revenue - a.revenue);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold text-slate-900">
          Retail Analytics, GST Summary, Dead-Stock &amp; Heatmap Reports
        </h1>
        <p className="text-xs text-slate-500">
          Item &amp; Invoice P&amp;L · Slab-wise CGST/SGST · 60/90/180-Day Dead Stock Markdown · Salesman Target Achievement · Size-Color Heatmap · ABC &amp; CLV
        </p>
      </div>

      {/* Row 1: GST Slab Summary + Return Reason Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">
            GST Summary Report (Slab-Wise CGST + SGST)
          </h2>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2">GST Slab</th>
                <th className="py-2 text-right">Taxable Value</th>
                <th className="py-2 text-right">CGST</th>
                <th className="py-2 text-right">SGST</th>
                <th className="py-2 text-right">Total GST</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              <tr>
                <td className="py-2.5 font-sans font-medium text-slate-900">
                  5% Slab (Fabrics &amp; Apparel ≤ ₹1,000)
                </td>
                <td className="py-2.5 text-right">{formatINR(gst5Taxable)}</td>
                <td className="py-2.5 text-right">{formatINR(gst5Tax / 2)}</td>
                <td className="py-2.5 text-right">{formatINR(gst5Tax / 2)}</td>
                <td className="py-2.5 text-right font-bold">{formatINR(gst5Tax)}</td>
              </tr>
              <tr>
                <td className="py-2.5 font-sans font-medium text-slate-900">
                  12% Slab (Apparel &gt; ₹1,000)
                </td>
                <td className="py-2.5 text-right">{formatINR(gst12Taxable)}</td>
                <td className="py-2.5 text-right">{formatINR(gst12Tax / 2)}</td>
                <td className="py-2.5 text-right">{formatINR(gst12Tax / 2)}</td>
                <td className="py-2.5 text-right font-bold">{formatINR(gst12Tax)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Salesman Commission + Target vs Achievement */}
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">
            Salesman Commission &amp; Target vs Achievement
          </h2>
          <div className="space-y-3">
            {salesmen.map((s) => {
              const achieved = completedInvoices
                .filter((i) => i.salesmanId === s.id)
                .reduce((acc, i) => acc + i.grandTotal, 0);
              const comm = (achieved * s.commissionPercent) / 100;
              const pct =
                s.monthlyTarget > 0
                  ? Math.min(100, Math.round((achieved / s.monthlyTarget) * 100))
                  : 0;
              return (
                <div key={s.id} className="text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-900">
                      {s.name} ({s.commissionPercent}% comm.)
                    </span>
                    <span className="font-mono">
                      Sales: <strong>{formatINR(achieved)}</strong> / Target{' '}
                      {formatINR(s.monthlyTarget)} · Comm:{' '}
                      <strong className="text-emerald-700">{formatINR(comm)}</strong>
                    </span>
                  </div>
                  <div className="h-2 w-full rounded bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-slate-900"
                      style={{ width: `${Math.max(8, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 2: Dead Stock / Slow-Moving Report with Quick Discount Action + Profit & Loss */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Dead Stock &amp; Slow-Moving Inventory
            </h2>
            <div className="flex items-center gap-1 rounded bg-slate-100 p-0.5 text-xs">
              {([60, 90, 180] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDeadDaysFilter(d)}
                  className={`px-2 py-0.5 rounded font-mono cursor-pointer ${
                    deadDaysFilter === d ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  &gt;{d}d
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {deadStockProducts.length === 0 ? (
              <p className="py-4 text-slate-500">
                No articles unsold beyond {deadDaysFilter} days.
              </p>
            ) : (
              deadStockProducts.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">{p.name}</p>
                    <p className="text-slate-500 font-mono">
                      {p.sku} · Unsold for {daysSince(p.lastSoldAt)} days · Rate{' '}
                      {formatINR(p.sellingPrice)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => applyQuickDiscount(p.id, 20)}
                    className="rounded border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    Apply 20% Clearance Markdown
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Profit & Loss / Margin Report (Invoice level) */}
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">
            Invoice-Level Profit &amp; Margin Statement
          </h2>
          {!canViewMargin ? (
            <p className="text-xs text-slate-500">
              Cost &amp; Gross Margin report is restricted to Owner / Store Manager sessions.
            </p>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2">Invoice</th>
                  <th className="py-2 text-right">Net Revenue</th>
                  <th className="py-2 text-right">COGS Cost</th>
                  <th className="py-2 text-right">Gross Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {completedInvoices.map((inv) => {
                  const rev = inv.subtotal;
                  const cost = inv.items.reduce((s, li) => s + li.costPrice * li.qty, 0);
                  const profit = rev - cost;
                  return (
                    <tr key={inv.id}>
                      <td className="py-2 font-semibold text-slate-900">{inv.invoiceNo}</td>
                      <td className="py-2 text-right">{formatINR(rev)}</td>
                      <td className="py-2 text-right text-slate-600">{formatINR(cost)}</td>
                      <td className="py-2 text-right font-bold text-emerald-700">
                        +{formatINR(profit)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Row 3: Size-Color Matrix Heatmap + ABC & CLV + Return Reasons */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-lg border border-slate-200 bg-white p-4 overflow-x-auto">
          <h2 className="text-sm font-semibold text-slate-900 mb-2">
            Size-Color Matrix Stock &amp; Velocity Heatmap
          </h2>
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-1.5 text-left">Color \ Size</th>
                {sizes.map((sz) => (
                  <th key={sz} className="py-1.5 text-center font-mono">
                    {sz}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {colors.map((col) => (
                <tr key={col}>
                  <td className="py-2 font-medium text-slate-800">{col}</td>
                  {sizes.map((sz) => {
                    const matched = state.variants.find(
                      (v) => v.size === sz && v.color === col
                    );
                    const qty = matched?.stockQty ?? 0;
                    return (
                      <td key={sz} className="p-1 text-center font-mono">
                        <div
                          className={`rounded py-1 text-[11px] ${
                            qty >= 12
                              ? 'bg-emerald-100 text-emerald-900 font-bold'
                              : qty > 0
                              ? 'bg-amber-100 text-amber-900 font-semibold'
                              : 'bg-slate-50 text-slate-300'
                          }`}
                        >
                          {qty > 0 ? qty : '—'}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-semibold text-slate-900 mb-2">
              ABC Product Classification
            </h2>
            <div className="space-y-2 text-xs">
              {productRevenue.slice(0, 6).map((item, idx) => {
                const grade = idx < 2 ? 'Class A (High Value)' : idx < 4 ? 'Class B' : 'Class C';
                return (
                  <div key={item.product.id} className="flex justify-between items-center">
                    <div className="truncate pr-2">
                      <p className="font-medium text-slate-900 truncate">
                        {item.product.name}
                      </p>
                      <p className="text-[11px] text-slate-500">{grade}</p>
                    </div>
                    <span className="font-mono font-semibold">
                      {formatINR(item.revenue)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 mb-2">
                Customer Lifetime Value (CLV) Leaders
              </h2>
              <div className="space-y-1.5 text-xs">
                {[...state.customers]
                  .sort((a, b) => b.totalPurchaseValue - a.totalPurchaseValue)
                  .map((c) => (
                    <div key={c.id} className="flex justify-between">
                      <span className="text-slate-800">
                        {c.name} ({c.membershipTier})
                      </span>
                      <span className="font-mono font-semibold">
                        {formatINR(c.totalPurchaseValue)}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900 mb-1.5">
                Return Reason Analytics
              </h2>
              <div className="space-y-1 text-xs">
                {Object.entries(returnReasonCounts).map(([reason, count]) => (
                  <div key={reason} className="flex justify-between text-slate-700">
                    <span>{reason}</span>
                    <span className="font-mono font-semibold">{count} returns</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
