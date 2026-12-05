import React, { useState } from 'react';
import { Building2, Globe, Plus, RotateCcw, Settings, ShieldCheck } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { PrintFormat } from '../../types/erp';
import { formatINR, uid } from '../../utils/format';

export const SettingsSuperAdminView: React.FC = () => {
  const {
    state,
    activeTenant,
    session,
    switchTenant,
    updateTenantConfig,
    addTenant,
    updateTenantById,
    resetDemoData,
  } = useERP();

  const [tab, setTab] = useState<'shop' | 'gst' | 'superadmin'>(
    session.role === 'Super Admin' ? 'superadmin' : 'shop'
  );

  // Custom GST Slab Creator
  const [slabLabel, setSlabLabel] = useState('Luxury Embroidered Couture (> ₹5,000)');
  const [slabMin, setSlabMin] = useState(5000);
  const [slabMax, setSlabMax] = useState<string>('');
  const [slabRate, setSlabRate] = useState(18);

  // New Tenant SaaS Provisioning
  const [newShopName, setNewShopName] = useState('');
  const [newOwnerName, setNewOwnerName] = useState('');
  const [newGstin, setNewGstin] = useState('24AABCN9912K1Z1');
  const [newPlan, setNewPlan] = useState<
    'Starter Monthly' | 'Growth Monthly' | 'Enterprise Yearly'
  >('Growth Monthly');

  const totalMRR = state.tenants
    .filter((t) => t.status === 'active')
    .reduce((s, t) => s + t.monthlyPrice, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            White-Label Shop Settings, GST Slabs &amp; SaaS Super Admin
          </h1>
          <p className="text-xs text-slate-500">
            Configure shop identity, Thermal/A4 invoice templates, GST price thresholds &amp; multi-tenant subscriptions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setTab('shop')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'shop' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Shop &amp; Invoice Template</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('gst')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'gst' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>GST Slabs &amp; Cut-Piece Rules</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('superadmin')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'superadmin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Super Admin SaaS Control</span>
          </button>
        </div>
      </div>

      {/* 1. SHOP & INVOICE TEMPLATE */}
      {tab === 'shop' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-5 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900">
              White-Label Showroom Profile ({activeTenant.shopName})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-600 mb-1">Shop / Showroom Name</label>
                <input
                  type="text"
                  value={activeTenant.shopName}
                  onChange={(e) => updateTenantConfig({ shopName: e.target.value })}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">GSTIN</label>
                <input
                  type="text"
                  value={activeTenant.gstin}
                  onChange={(e) => updateTenantConfig({ gstin: e.target.value })}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={activeTenant.phone}
                  onChange={(e) => updateTenantConfig({ phone: e.target.value })}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Merchant UPI ID (Dynamic QR)</label>
                <input
                  type="text"
                  value={activeTenant.upiId}
                  onChange={(e) => updateTenantConfig({ upiId: e.target.value })}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Monogram / Logo Initials</label>
                <input
                  type="text"
                  maxLength={3}
                  value={activeTenant.logo}
                  onChange={(e) => updateTenantConfig({ logo: e.target.value.toUpperCase() })}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Default Invoice Print Format</label>
                <select
                  value={activeTenant.defaultPrintFormat}
                  onChange={(e) =>
                    updateTenantConfig({ defaultPrintFormat: e.target.value as PrintFormat })
                  }
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                >
                  <option value="thermal-80mm">Thermal 80mm Receipt</option>
                  <option value="thermal-58mm">Thermal 58mm Compact</option>
                  <option value="a4">A4 Full GST Tax Invoice</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-slate-600 mb-1">Showroom Address</label>
              <input
                type="text"
                value={activeTenant.address}
                onChange={(e) => updateTenantConfig({ address: e.target.value })}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>

            <div>
              <label className="block text-slate-600 mb-1">Invoice Header Title</label>
              <input
                type="text"
                value={activeTenant.invoiceHeader}
                onChange={(e) => updateTenantConfig({ invoiceHeader: e.target.value })}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>

            <div>
              <label className="block text-slate-600 mb-1">Invoice Terms &amp; Conditions</label>
              <textarea
                rows={2}
                value={activeTenant.invoiceTerms}
                onChange={(e) => updateTenantConfig({ invoiceTerms: e.target.value })}
                className="w-full rounded border border-slate-300 p-2"
              />
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3 text-xs">
              <h3 className="text-sm font-semibold text-slate-900">
                Primary Brand Color &amp; Multi-Tenant Switcher
              </h3>
              <div className="flex items-center gap-2">
                {['#0F172A', '#064E3B', '#1E3A5F', '#B45309', '#3B0764', '#7C2D12'].map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => updateTenantConfig({ primaryColor: hex })}
                    className={`h-8 w-8 rounded-md border-2 cursor-pointer ${
                      activeTenant.primaryColor === hex
                        ? 'border-slate-900 dark:border-white scale-105'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
              </div>

              <div className="pt-3 border-t border-slate-200">
                <p className="font-medium text-slate-700 mb-2">Switch Active Tenant Shop:</p>
                <div className="space-y-1.5">
                  {state.tenants.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => switchTenant(t.id)}
                      className={`w-full text-left rounded border px-3 py-2 flex items-center justify-between cursor-pointer ${
                        t.id === activeTenant.id
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span>
                        {t.shopName} ({t.defaultPrintFormat})
                      </span>
                      <span className="font-mono text-[11px] opacity-80">{t.plan}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-2 text-xs">
              <h3 className="text-sm font-semibold text-slate-900">Reset Offline Demo Store</h3>
              <p className="text-slate-500">
                Clear IndexedDB &amp; localStorage mutations and restore factory seed dataset.
              </p>
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1.5 rounded border border-red-300 bg-red-50 px-3 py-1.5 font-medium text-red-700 hover:bg-red-100 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Factory Seed Data</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. GST SLABS & CUT-PIECE RULES */}
      {tab === 'gst' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-5 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900">
              Configurable Indian Garment GST Price Slabs
            </h3>
            <p className="text-slate-500">
              Standard textile rules: Apparel ≤ ₹1,000 attracts 5% GST; Apparel &gt; ₹1,000 attracts 12% GST. Customize or add slabs below:
            </p>
            <div className="divide-y divide-slate-100">
              {activeTenant.gstSlabs.map((slab) => (
                <div key={slab.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">{slab.label}</p>
                    <p className="font-mono text-[11px] text-slate-500">
                      Applies to: {slab.appliesTo} · Range: {formatINR(slab.minPrice)} to{' '}
                      {slab.maxPrice ? formatINR(slab.maxPrice) : 'No limit'}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-slate-900">
                    {slab.ratePercent}% GST
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                type="text"
                value={slabLabel}
                onChange={(e) => setSlabLabel(e.target.value)}
                placeholder="Slab label"
                className="sm:col-span-2 rounded border border-slate-300 px-2.5 py-1.5"
              />
              <input
                type="number"
                value={slabMin}
                onChange={(e) => setSlabMin(Number(e.target.value) || 0)}
                placeholder="Min ₹"
                className="rounded border border-slate-300 px-2 py-1.5 font-mono"
              />
              <div className="flex gap-1">
                <input
                  type="number"
                  value={slabRate}
                  onChange={(e) => setSlabRate(Number(e.target.value) || 5)}
                  placeholder="GST %"
                  className="w-16 rounded border border-slate-300 px-2 py-1.5 font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    updateTenantConfig({
                      gstSlabs: [
                        ...activeTenant.gstSlabs,
                        {
                          id: uid('slab'),
                          label: slabLabel,
                          minPrice: slabMin,
                          maxPrice: slabMax ? Number(slabMax) : null,
                          ratePercent: slabRate,
                          appliesTo: 'all',
                        },
                      ],
                    });
                  }}
                  className="rounded bg-slate-900 px-2.5 text-white font-medium cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-5 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900">
              Fabric Roll Cut-Piece &amp; Loyalty Rules
            </h3>
            <div>
              <label className="block text-slate-600 mb-1">
                Auto-Flag Cut-Piece Threshold (Meters)
              </label>
              <input
                type="number"
                step="0.25"
                value={activeTenant.cutPieceThresholdMeters}
                onChange={(e) =>
                  updateTenantConfig({
                    cutPieceThresholdMeters: parseFloat(e.target.value) || 2.5,
                  })
                }
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">
                Automatic Cut-Piece Remnant Discount (%)
              </label>
              <input
                type="number"
                value={activeTenant.cutPieceDiscountPercent}
                onChange={(e) =>
                  updateTenantConfig({
                    cutPieceDiscountPercent: Number(e.target.value) || 15,
                  })
                }
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">
                Base Loyalty Points Earned per ₹100 Spend
              </label>
              <input
                type="number"
                step="0.5"
                value={activeTenant.loyaltyEarnRate}
                onChange={(e) =>
                  updateTenantConfig({ loyaltyEarnRate: parseFloat(e.target.value) || 1 })
                }
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
          </div>
        </div>
      )}

      {/* 3. SUPER ADMIN SAAS CONTROL PLANE */}
      {tab === 'superadmin' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Total Tenant Shops</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900">
                {state.tenants.length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Active Subscriptions</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">
                {state.tenants.filter((t) => t.status === 'active').length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Monthly Recurring Revenue (MRR)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900">
                {formatINR(totalMRR)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Annual Run Rate (ARR)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900">
                {formatINR(totalMRR * 12)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 rounded-lg border border-slate-200 bg-white p-4 space-y-3 text-xs">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-slate-700" />
                <span>Provision New Tenant Garment Shop</span>
              </h3>
              <div>
                <label className="block text-slate-600 mb-1">Shop Name</label>
                <input
                  type="text"
                  value={newShopName}
                  onChange={(e) => setNewShopName(e.target.value)}
                  placeholder="Navrang Ethnic & Silks"
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Owner Full Name</label>
                <input
                  type="text"
                  value={newOwnerName}
                  onChange={(e) => setNewOwnerName(e.target.value)}
                  placeholder="Kishore Bhai Zaveri"
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">GSTIN</label>
                <input
                  type="text"
                  value={newGstin}
                  onChange={(e) => setNewGstin(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Subscription Plan</label>
                <select
                  value={newPlan}
                  onChange={(e) =>
                    setNewPlan(
                      e.target.value as
                        | 'Starter Monthly'
                        | 'Growth Monthly'
                        | 'Enterprise Yearly'
                    )
                  }
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                >
                  <option value="Starter Monthly">Starter Monthly (₹999/mo)</option>
                  <option value="Growth Monthly">Growth Monthly (₹1,499/mo)</option>
                  <option value="Enterprise Yearly">Enterprise Yearly (₹2,499/mo)</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!newShopName.trim()) return;
                  const price =
                    newPlan === 'Enterprise Yearly'
                      ? 2499
                      : newPlan === 'Growth Monthly'
                      ? 1499
                      : 999;
                  addTenant({
                    ...activeTenant,
                    id: uid('tenant'),
                    shopName: newShopName.trim(),
                    ownerName: newOwnerName.trim() || 'Store Owner',
                    ownerEmail: 'owner@garmenterp.in',
                    gstin: newGstin,
                    logo: newShopName
                      .trim()
                      .split(' ')
                      .map((w) => w[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase(),
                    plan: newPlan,
                    billingCycle: newPlan.includes('Yearly') ? 'Yearly' : 'Monthly',
                    monthlyPrice: price,
                    status: 'active',
                    renewalDate: '2027-06-30',
                    activeBranchesCount: 1,
                  });
                  setNewShopName('');
                  setNewOwnerName('');
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-slate-900 py-2 font-medium text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Provision Tenant Shop</span>
              </button>
            </div>

            <div className="lg:col-span-8 rounded-lg border border-slate-200 bg-white overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <th className="py-2.5 px-4 font-medium">Tenant Shop / Owner</th>
                    <th className="py-2.5 px-4 font-medium">Plan &amp; Billing</th>
                    <th className="py-2.5 px-4 font-medium">Status</th>
                    <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.tenants.map((t) => (
                    <tr key={t.id}>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{t.shopName}</p>
                        <p className="text-[11px] text-slate-500 font-mono">
                          {t.ownerName} · GSTIN {t.gstin}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono">
                        <p className="font-semibold text-slate-900">
                          {t.plan} ({formatINR(t.monthlyPrice)}/mo)
                        </p>
                        <p className="text-[11px] text-slate-500">Renews {t.renewalDate}</p>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={t.status}
                          onChange={(e) =>
                            updateTenantById(t.id, {
                              status: e.target.value as 'active' | 'trial' | 'suspended',
                            })
                          }
                          className="rounded border border-slate-300 px-2 py-1 text-xs capitalize"
                        >
                          <option value="active">Active</option>
                          <option value="trial">Trial</option>
                          <option value="suspended">Suspended</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => switchTenant(t.id)}
                          className={`rounded px-2.5 py-1 font-medium cursor-pointer ${
                            t.id === activeTenant.id
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-900 text-white'
                          }`}
                        >
                          {t.id === activeTenant.id ? 'Current Workspace' : 'Open Shop'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
