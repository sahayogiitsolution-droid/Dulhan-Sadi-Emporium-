import React, { useState } from 'react';
import { Award, MessageCircle, Plus, Truck, Users } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { buildWhatsAppLink, formatDateShort, formatINR, uid } from '../../utils/format';

export const CustomersSuppliersView: React.FC = () => {
  const {
    state,
    activeTenant,
    recordCustomerUdhaarPayment,
    addSupplier,
    recordSupplierPayment,
  } = useERP();

  const [tab, setTab] = useState<'customers' | 'suppliers'>('customers');
  const [selectedCustomerId, setSelectedCustomerId] = useState(
    state.customers[0]?.id || 'cust-1'
  );
  const [khataPayAmount, setKhataPayAmount] = useState<number>(1000);

  // New Supplier form
  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supGstin, setSupGstin] = useState('24AABCS1429B1Z1');
  const [supCity, setSupCity] = useState('Surat');
  const [supPayMap, setSupPayMap] = useState<Record<string, number>>({});

  const selectedCustomer =
    state.customers.find((c) => c.id === selectedCustomerId) || state.customers[0];

  const customerInvoices = state.invoices.filter(
    (i) => i.customerId === selectedCustomer?.id
  );
  const customerAlterations = state.alterations.filter(
    (a) => a.customerName.toLowerCase() === selectedCustomer?.name.toLowerCase()
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Customer 360° Khata, Loyalty Tiers &amp; Supplier Ledger
          </h1>
          <p className="text-xs text-slate-500">
            Udhaar balance reminders · Silver / Gold / Platinum multipliers · Mill supplier payables &amp; debit notes
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setTab('customers')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'customers' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Customer 360° &amp; Khata ({state.customers.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('suppliers')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'suppliers' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Supplier Ledger &amp; Debit Notes ({state.suppliers.length})</span>
          </button>
        </div>
      </div>

      {tab === 'customers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Customer Directory List */}
          <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
            <div className="px-4 py-3 bg-slate-50 flex items-center justify-between text-xs font-semibold text-slate-900">
              <span>Patrons &amp; Udhaar Ledger</span>
              <span className="font-mono text-amber-700">
                Total Due:{' '}
                {formatINR(state.customers.reduce((s, c) => s + c.udhaarBalance, 0))}
              </span>
            </div>
            {state.customers.map((c) => {
              const isSelected = c.id === selectedCustomer?.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCustomerId(c.id)}
                  className={`w-full text-left px-4 py-3 flex items-center justify-between text-xs transition-colors cursor-pointer ${
                    isSelected ? 'bg-slate-900 text-white' : 'hover:bg-slate-50 text-slate-900'
                  }`}
                >
                  <div>
                    <p className="font-semibold">
                      {c.name} · {c.membershipTier}
                    </p>
                    <p
                      className={`text-[11px] font-mono ${
                        isSelected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {c.phone} · {c.loyaltyPoints} pts · Spend {formatINR(c.totalPurchaseValue)}
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <p
                      className={`font-bold ${
                        c.udhaarBalance > 0
                          ? isSelected
                            ? 'text-amber-300'
                            : 'text-amber-700'
                          : isSelected
                          ? 'text-slate-300'
                          : 'text-emerald-700'
                      }`}
                    >
                      {c.udhaarBalance > 0
                        ? `Due ${formatINR(c.udhaarBalance)}`
                        : 'Settled'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Customer 360° Detail Profile */}
          {selectedCustomer && (
            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <div className="flex items-center gap-2 text-slate-500">
                      <Award className="w-4 h-4 text-slate-700" />
                      <span>{selectedCustomer.membershipTier} Tier Patron</span>
                      <span>·</span>
                      <span>DOB: {formatDateShort(selectedCustomer.dateOfBirth)}</span>
                      {selectedCustomer.referralCode && (
                        <>
                          <span>·</span>
                          <span className="font-mono">
                            Referral: {selectedCustomer.referralCode}
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-1 text-lg font-bold text-slate-900">
                      {selectedCustomer.name}
                    </h2>
                    <p className="text-slate-500 font-mono">
                      {selectedCustomer.phone} · {selectedCustomer.email || 'No email on file'}
                    </p>
                  </div>

                  {selectedCustomer.udhaarBalance > 0 && (
                    <a
                      href={buildWhatsAppLink(
                        selectedCustomer.phone,
                        `Namaste ${selectedCustomer.name}, gentle reminder from *${activeTenant.shopName}* regarding your Khata balance of *${formatINR(
                          selectedCustomer.udhaarBalance
                        )}*. You can pay via UPI to *${activeTenant.upiId}*. Thank you!`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp Khata Reminder</span>
                    </a>
                  )}
                </div>

                {/* 4 Metric Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded border border-slate-200 p-3">
                    <p className="text-slate-500">Lifetime Spend</p>
                    <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                      {formatINR(selectedCustomer.totalPurchaseValue)}
                    </p>
                  </div>
                  <div className="rounded border border-slate-200 p-3">
                    <p className="text-slate-500">Pending Udhaar</p>
                    <p className="mt-1 font-mono text-sm font-bold text-amber-700">
                      {formatINR(selectedCustomer.udhaarBalance)}
                    </p>
                    <p className="text-[10px] text-slate-400 font-mono">
                      Limit {formatINR(selectedCustomer.creditLimit)}
                    </p>
                  </div>
                  <div className="rounded border border-slate-200 p-3">
                    <p className="text-slate-500">Loyalty Points</p>
                    <p className="mt-1 font-mono text-sm font-bold text-emerald-700">
                      {selectedCustomer.loyaltyPoints} pts
                    </p>
                  </div>
                  <div className="rounded border border-slate-200 p-3">
                    <p className="text-slate-500">Preferred Fit &amp; Palette</p>
                    <p className="mt-1 font-medium text-slate-900">
                      Sizes: {selectedCustomer.preferredSizes.join(', ')}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {selectedCustomer.preferredColors.join(', ')}
                    </p>
                  </div>
                </div>

                {/* Settle Khata Balance */}
                {selectedCustomer.udhaarBalance > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-amber-200 bg-amber-50/60 p-3">
                    <span className="font-medium text-amber-900">
                      Receive Udhaar Khata Settlement:
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={khataPayAmount}
                        max={selectedCustomer.udhaarBalance}
                        onChange={(e) => setKhataPayAmount(Number(e.target.value) || 0)}
                        className="w-28 rounded border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          recordCustomerUdhaarPayment(selectedCustomer.id, khataPayAmount)
                        }
                        className="rounded bg-slate-900 px-3 py-1 text-white font-medium cursor-pointer"
                      >
                        Record Payment
                      </button>
                    </div>
                  </div>
                )}

                {/* Purchase & Alteration History */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div>
                    <h4 className="font-semibold text-slate-900 mb-2">
                      Invoice History ({customerInvoices.length})
                    </h4>
                    <div className="space-y-1.5">
                      {customerInvoices.map((inv) => (
                        <div
                          key={inv.id}
                          className="rounded border border-slate-200 p-2 flex justify-between"
                        >
                          <div>
                            <p className="font-mono font-semibold">{inv.invoiceNo}</p>
                            <p className="text-[11px] text-slate-500">
                              {formatDateShort(inv.date)} · {inv.items.length} items
                            </p>
                          </div>
                          <span className="font-mono font-bold">
                            {formatINR(inv.grandTotal)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold text-slate-900 mb-2">
                      Alteration History ({customerAlterations.length})
                    </h4>
                    <div className="space-y-1.5">
                      {customerAlterations.map((alt) => (
                        <div
                          key={alt.id}
                          className="rounded border border-slate-200 p-2 flex justify-between"
                        >
                          <div>
                            <p className="font-mono font-semibold">{alt.slipNo}</p>
                            <p className="text-[11px] text-slate-500 truncate max-w-[180px]">
                              {alt.itemName}
                            </p>
                          </div>
                          <span className="capitalize font-medium text-slate-700">
                            {alt.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'suppliers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 rounded-lg border border-slate-200 bg-white p-4 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900">Add Mill / Wholesale Supplier</h3>
            <div>
              <label className="block text-slate-600 mb-1">Supplier / Mill Name</label>
              <input
                type="text"
                value={supName}
                onChange={(e) => setSupName(e.target.value)}
                placeholder="Vardhman Textiles Ltd"
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">Phone</label>
                <input
                  type="text"
                  value={supPhone}
                  onChange={(e) => setSupPhone(e.target.value)}
                  placeholder="9825099881"
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">City</label>
                <input
                  type="text"
                  value={supCity}
                  onChange={(e) => setSupCity(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                />
              </div>
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Supplier GSTIN</label>
              <input
                type="text"
                value={supGstin}
                onChange={(e) => setSupGstin(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!supName.trim()) return;
                addSupplier({
                  id: uid('sup'),
                  name: supName.trim(),
                  phone: supPhone.trim() || '9825000000',
                  gstin: supGstin.trim(),
                  balanceDue: 0,
                  performanceScore: 92,
                  city: supCity.trim() || 'Surat',
                  debitNoteTotal: 0,
                });
                setSupName('');
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-slate-900 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Supplier</span>
            </button>
          </div>

          <div className="lg:col-span-8 rounded-lg border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <th className="py-2.5 px-4 font-medium">Supplier / GSTIN</th>
                  <th className="py-2.5 px-4 font-medium text-right">Reliability Score</th>
                  <th className="py-2.5 px-4 font-medium text-right">Debit Notes</th>
                  <th className="py-2.5 px-4 font-medium text-right">Payable Due</th>
                  <th className="py-2.5 px-4 font-medium text-right">Settle / Debit Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.suppliers.map((sup) => {
                  const amt = supPayMap[sup.id] ?? 5000;
                  return (
                    <tr key={sup.id}>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">
                          {sup.name} ({sup.city})
                        </p>
                        <p className="font-mono text-[11px] text-slate-500">
                          GSTIN: {sup.gstin} · {sup.phone}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700">
                        {sup.performanceScore}/100
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-600">
                        {formatINR(sup.debitNoteTotal)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                        {formatINR(sup.balanceDue)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            value={amt}
                            onChange={(e) =>
                              setSupPayMap((prev) => ({
                                ...prev,
                                [sup.id]: Number(e.target.value) || 0,
                              }))
                            }
                            className="w-20 rounded border border-slate-300 px-1.5 py-1 text-right font-mono text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => recordSupplierPayment(sup.id, amt, false)}
                            className="rounded bg-slate-900 px-2 py-1 text-white font-medium cursor-pointer"
                          >
                            Pay
                          </button>
                          <button
                            type="button"
                            onClick={() => recordSupplierPayment(sup.id, amt, true)}
                            className="rounded border border-slate-300 px-2 py-1 text-slate-700 hover:bg-slate-50 cursor-pointer"
                            title="Issue Purchase Return Debit Note"
                          >
                            Debit Note
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
