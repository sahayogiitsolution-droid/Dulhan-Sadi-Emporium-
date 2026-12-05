import React, { useState } from 'react';
import {
  Activity,
  Bell,
  Building2,
  CheckCircle2,
  Copy,
  Download,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Link2,
  Lock,
  PauseCircle,
  Plus,
  Power,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sliders,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { ERPModuleKey, PrintFormat } from '../../types/erp';
import { formatINR, uid } from '../../utils/format';

const ERP_MODULE_CATALOG: Array<{
  key: ERPModuleKey;
  title: string;
  subtitle: string;
  badge: string;
}> = [
  {
    key: 'storefront',
    title: 'Online Customer Storefront & Catalog',
    subtitle: 'Public e-commerce showroom, WhatsApp order checkout, Bag & search',
    badge: 'Core Storefront',
  },
  {
    key: 'dashboard',
    title: 'Executive Command Dashboard',
    subtitle: 'Real-time sales KPIs, category split, low stock & pending alterations',
    badge: 'Analytics',
  },
  {
    key: 'pos',
    title: 'POS & Barcode Billing Counter',
    subtitle: 'Thermal 80mm/58mm & A4 GST invoices, split payments, credit notes & hold bill',
    badge: 'Billing Counter',
  },
  {
    key: 'inventory',
    title: 'Dual Inventory (Readymade + Fabric Rolls)',
    subtitle: 'Size/color matrix, meter-wise than/roll tracking, cut-piece alerts & barcode tags',
    badge: 'Inventory',
  },
  {
    key: 'purchase-grn',
    title: 'Purchase GRN, Stock Transfer & Audit',
    subtitle: 'Supplier inward entry, auto-barcode generation, godown transfer & reconciliation',
    badge: 'Supply Chain',
  },
  {
    key: 'alterations',
    title: 'Tailor Alteration Slips & Returns/Exchange',
    subtitle: 'Tailor assignment, fitting measurements, delivery OTP & Credit Note issuance',
    badge: 'Tailoring & CN',
  },
  {
    key: 'customers',
    title: 'Customer Khata 360° & Supplier Ledger',
    subtitle: 'Udhaar credit limit, loyalty tiers (Silver/Gold/Platinum) & supplier payables',
    badge: 'CRM & Khata',
  },
  {
    key: 'hr',
    title: 'HR, Staff Attendance, Commissions & Payroll',
    subtitle: 'Daily attendance, sales commission calculation, salary advances & payslips',
    badge: 'HR & Payroll',
  },
  {
    key: 'reports',
    title: 'Financial P&L, GSTR-1/3B & Dead-Stock Reports',
    subtitle: 'HSN-wise GST summary, margin analysis, dead-stock clearance & CA export',
    badge: 'GST & Reports',
  },
  {
    key: 'collections',
    title: 'Seasonal Collections, Size Charts & Karigar Job-Work',
    subtitle: 'Bridal/festive lookbooks, embroidery/dyeing karigar dispatch & festival coupons',
    badge: 'Karigar Studio',
  },
];

export const SettingsSuperAdminView: React.FC = () => {
  const {
    state,
    activeTenant,
    session,
    switchTenant,
    updateTenantConfig,
    addTenant,
    updateTenantById,
    deleteTenantById,
    toggleTenantModule,
    setAllTenantModules,
    updateEmployee,
    resetOwnerPinByTenant,
    updateSuperAdminPin,
    resetDemoData,
    notify,
  } = useERP();

  const isSuperAdmin = session.role === 'Super Admin';
  const [tab, setTab] = useState<'shop' | 'gst' | 'modules' | 'superadmin'>(
    isSuperAdmin ? 'superadmin' : 'shop'
  );

  // Selected tenant inside Super Admin Feature Modules tab
  const [selectedModuleTenantId, setSelectedModuleTenantId] = useState<string>(activeTenant.id);
  const moduleTargetTenant =
    state.tenants.find((t) => t.id === selectedModuleTenantId) || activeTenant;

  // Custom GST Slab Creator
  const [slabLabel, setSlabLabel] = useState('Luxury Embroidered Couture (> ₹5,000)');
  const [slabMin, setSlabMin] = useState(5000);
  const [slabMax, setSlabMax] = useState<string>('');
  const [slabRate, setSlabRate] = useState(18);

  // New Tenant SaaS Provisioning (with Custom Pricing & Cycle)
  const [newShopName, setNewShopName] = useState('');
  const [newOwnerName, setNewOwnerName] = useState('');
  const [newOwnerPin, setNewOwnerPin] = useState('111111');
  const [newBannerUrl, setNewBannerUrl] = useState(
    'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1600&q=85'
  );
  const [newGstin, setNewGstin] = useState('24AABCN9912K1Z1');
  const [newPlanName, setNewPlanName] = useState('Custom Bridal Enterprise');
  const [newBillingCycle, setNewBillingCycle] = useState<'Monthly' | 'Yearly' | 'One-Time'>('Monthly');
  const [newCustomPrice, setNewCustomPrice] = useState<number>(1499);
  const [newRenewalDate, setNewRenewalDate] = useState('2027-12-31');

  // PIN Reset States
  const [staffPinDrafts, setStaffPinDrafts] = useState<Record<string, string>>({});
  const [ownerPinDraft, setOwnerPinDraft] = useState(activeTenant.ownerPin || '111111');
  const [tenantOwnerPinDrafts, setTenantOwnerPinDrafts] = useState<Record<string, string>>({});
  const [superAdminPinDraft, setSuperAdminPinDraft] = useState(state.superAdminPin || '999999');

  // Inline Tenant Pricing, Cycle, Notice & Status Reason Drafts
  const [priceDrafts, setPriceDrafts] = useState<Record<string, number>>({});
  const [planNameDrafts, setPlanNameDrafts] = useState<Record<string, string>>({});
  const [noticeDrafts, setNoticeDrafts] = useState<Record<string, string>>({});
  const [reasonDrafts, setReasonDrafts] = useState<Record<string, string>>({});

  // Calculate Platform Revenue Metrics
  const activeTenants = state.tenants.filter((t) => t.status === 'active');
  const totalMRR = activeTenants.reduce((sum, t) => {
    const price = t.customPlanPrice ?? t.monthlyPrice;
    if (t.billingCycle === 'Monthly') return sum + price;
    if (t.billingCycle === 'Yearly') return sum + Math.round(price / 12);
    return sum;
  }, 0);

  const totalOneTimeRevenue = state.tenants
    .filter((t) => t.billingCycle === 'One-Time')
    .reduce((sum, t) => sum + (t.customPlanPrice ?? t.monthlyPrice), 0);

  const handleBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (dataUrl) {
        updateTenantConfig({
          storefrontConfig: {
            ...(activeTenant.storefrontConfig || {
              heroTitle: `${activeTenant.shopName} · Official Showroom`,
              heroSubtitle: 'Direct showroom pricing · 100% pure silk & zari mark certified',
              accentTheme: 'rose',
              bannerAnnouncement: 'SHUBH VIVAH FESTIVE SALE · FREE DELIVERY ABOVE ₹2,999',
              perProductOffers: {},
            }),
            bannerImageUrl: dataUrl,
          },
        });
        notify('Showroom board banner updated', 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExportFullBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vastraloom-saas-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Full SaaS JSON backup downloaded', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {isSuperAdmin
              ? 'SaaS Super Admin Master Command Center & Feature Control'
              : 'Showroom Profile, Banner Board, PIN Security & GST Slabs'}
          </h1>
          <p className="text-xs text-slate-500">
            {isSuperAdmin
              ? 'Control client status (Active / Hold / Suspend), toggle ERP modules ON/OFF per shop, customize Monthly/Yearly/One-Time pricing & reset PINs'
              : 'Configure shop identity, showroom banner board, Staff 4-digit & Owner 6-digit PINs, and GST price thresholds'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          {isSuperAdmin && (
            <>
              <button
                type="button"
                onClick={() => setTab('superadmin')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  tab === 'superadmin' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-700'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Clients, Pricing &amp; Hold/Suspend</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('modules')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  tab === 'modules' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-700'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Feature Modules (ON / OFF)</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setTab('shop')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'shop' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Shop, Banner &amp; Staff PINs</span>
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
        </div>
      </div>

      {/* =====================================================================
          TAB: FEATURE MODULES ON / OFF CONTROLLER (SUPER ADMIN ONLY)
         ===================================================================== */}
      {tab === 'modules' && isSuperAdmin && (
        <div className="space-y-5">
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-700" />
                <h2 className="text-sm font-bold text-slate-900">
                  Per-Client Feature Module Switchboard (ON / OFF Control)
                </h2>
              </div>
              <p className="text-xs text-slate-600">
                Turn any ERP module ON or OFF for the selected client shop. Disabled modules immediately disappear from the Shop Owner and Staff navigation menus.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={moduleTargetTenant.id}
                onChange={(e) => {
                  setSelectedModuleTenantId(e.target.value);
                  switchTenant(e.target.value);
                }}
                className="rounded-lg border border-indigo-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                {state.tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.shopName} ({t.status.toUpperCase()})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setAllTenantModules(moduleTargetTenant.id, true)}
                className="rounded-lg bg-emerald-700 hover:bg-emerald-600 px-3 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Enable All Modules
              </button>
              <button
                type="button"
                onClick={() => {
                  setAllTenantModules(moduleTargetTenant.id, false);
                  // Keep storefront enabled so public link works
                  toggleTenantModule(moduleTargetTenant.id, 'storefront');
                }}
                className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Storefront Only (Lite Mode)
              </button>
            </div>
          </div>

          {/* Grid of 10 Toggleable Modules */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ERP_MODULE_CATALOG.map((mod) => {
              const enabled =
                moduleTargetTenant.enabledModules?.[mod.key] !== undefined
                  ? moduleTargetTenant.enabledModules[mod.key]
                  : true;
              return (
                <div
                  key={mod.key}
                  className={`rounded-xl border p-4 transition flex items-start justify-between gap-4 ${
                    enabled
                      ? 'border-emerald-200 bg-white shadow-2xs'
                      : 'border-slate-200 bg-slate-100/80 opacity-75'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-block w-2 h-2 rounded-full ${
                          enabled ? 'bg-emerald-500' : 'bg-slate-400'
                        }`}
                      />
                      <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                        {mod.badge}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{mod.title}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">{mod.subtitle}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleTenantModule(moduleTargetTenant.id, mod.key)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                      enabled
                        ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                        : 'bg-slate-300 text-slate-700 hover:bg-slate-400'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{enabled ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB: SUPER ADMIN SAAS CONTROL PLANE (CLIENTS, PRICING, HOLD/SUSPEND)
         ===================================================================== */}
      {tab === 'superadmin' && isSuperAdmin && (
        <div className="space-y-6">
          {/* Top SaaS Executive KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Total Client Shops</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900">
                {state.tenants.length}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {state.tenants.filter((t) => t.status === 'active').length} Active ·{' '}
                {state.tenants.filter((t) => t.status === 'hold').length} Hold ·{' '}
                {state.tenants.filter((t) => t.status === 'suspended').length} Suspended
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Recurring Revenue (MRR)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">
                {formatINR(totalMRR)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                ARR: {formatINR(totalMRR * 12)}/yr
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">One-Time License Revenue</p>
              <p className="mt-1 font-mono text-2xl font-bold text-indigo-700">
                {formatINR(totalOneTimeRevenue)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Lifetime / One-Time Deals
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Super Admin 6-Digit PIN</p>
              <div className="mt-1.5 flex items-center gap-1.5">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={superAdminPinDraft}
                  onChange={(e) =>
                    setSuperAdminPinDraft(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  className="w-24 rounded border border-slate-300 px-2 py-1 font-mono text-xs font-bold"
                />
                <button
                  type="button"
                  onClick={() => updateSuperAdminPin(superAdminPinDraft)}
                  className="rounded bg-slate-900 px-2.5 py-1 text-xs font-medium text-white cursor-pointer"
                >
                  Save
                </button>
              </div>
              <p className="text-[10px] text-slate-400 mt-1">Master SaaS Override PIN</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between">
              <div>
                <p className="text-xs text-slate-500">Platform Data Snapshot</p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Export full multi-tenant JSON backup
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportFullBackup}
                className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Backup</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Provision New Client with Custom Pricing */}
            <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                <span>Onboard New Client Garment Shop</span>
              </h3>
              <div>
                <label className="block text-slate-600 mb-1">Client Showroom Name</label>
                <input
                  type="text"
                  value={newShopName}
                  onChange={(e) => setNewShopName(e.target.value)}
                  placeholder="e.g. Kundan Bridal & Sarees"
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 mb-1">Owner Name</label>
                  <input
                    type="text"
                    value={newOwnerName}
                    onChange={(e) => setNewOwnerName(e.target.value)}
                    placeholder="Kishore Bhai"
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Owner 6-Digit PIN</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={newOwnerPin}
                    onChange={(e) => setNewOwnerPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="111111"
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 mb-1">Billing Mode</label>
                  <select
                    value={newBillingCycle}
                    onChange={(e) =>
                      setNewBillingCycle(e.target.value as 'Monthly' | 'Yearly' | 'One-Time')
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1.5 font-medium"
                  >
                    <option value="Monthly">Monthly Subscription</option>
                    <option value="Yearly">Yearly Subscription</option>
                    <option value="One-Time">One-Time Lifetime Deal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">
                    Custom Price (₹ / {newBillingCycle})
                  </label>
                  <input
                    type="number"
                    value={newCustomPrice}
                    onChange={(e) => setNewCustomPrice(Number(e.target.value) || 0)}
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 mb-1">Custom Plan Label</label>
                  <input
                    type="text"
                    value={newPlanName}
                    onChange={(e) => setNewPlanName(e.target.value)}
                    placeholder="Enterprise Custom"
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Valid Until / Renewal</label>
                  <input
                    type="date"
                    value={newRenewalDate}
                    onChange={(e) => setNewRenewalDate(e.target.value)}
                    className="w-full rounded border border-slate-300 px-2 py-1.5 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 mb-1">Showroom Board Banner Image URL</label>
                <input
                  type="text"
                  value={newBannerUrl}
                  onChange={(e) => setNewBannerUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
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

              <button
                type="button"
                onClick={() => {
                  if (!newShopName.trim()) {
                    notify('Enter client shop name', 'error');
                    return;
                  }
                  const cleanPin = /^\d{6}$/.test(newOwnerPin) ? newOwnerPin : '111111';
                  addTenant({
                    ...activeTenant,
                    id: uid('tenant'),
                    shopName: newShopName.trim(),
                    ownerName: newOwnerName.trim() || 'Shop Owner',
                    ownerEmail: 'owner@garmenterp.in',
                    ownerPin: cleanPin,
                    gstin: newGstin,
                    logo: newShopName
                      .trim()
                      .split(' ')
                      .map((w) => w[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase(),
                    plan: newPlanName.trim() || `${newBillingCycle} Plan`,
                    billingCycle: newBillingCycle,
                    monthlyPrice: newCustomPrice,
                    customPlanPrice: newCustomPrice,
                    status: 'active',
                    renewalDate: newRenewalDate,
                    activeBranchesCount: 1,
                    storefrontConfig: {
                      heroTitle: `${newShopName.trim()} · Official Online Showroom`,
                      heroSubtitle:
                        '100% Pure Silk Mark Certified · Direct Showroom Pricing & Alteration Support',
                      accentTheme: 'rose',
                      bannerAnnouncement:
                        'FESTIVE & BRIDAL COLLECTION LIVE · FREE SHIPPING ABOVE ₹2,999',
                      bannerImageUrl:
                        newBannerUrl.trim() ||
                        'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1600&q=85',
                      perProductOffers: {},
                    },
                  });
                  setNewShopName('');
                  setNewOwnerName('');
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 py-2.5 font-semibold text-white cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create Client Shop &amp; Assign Pricing</span>
              </button>
            </div>

            {/* Right Column: Client Management Cards (Active/Hold/Suspend, Custom Pricing, PIN Reset, Broadcast) */}
            <div className="lg:col-span-8 space-y-4">
              {state.tenants.map((t) => {
                const pinDraft =
                  tenantOwnerPinDrafts[t.id] !== undefined
                    ? tenantOwnerPinDrafts[t.id]
                    : t.ownerPin || '111111';
                const currentPrice =
                  priceDrafts[t.id] !== undefined
                    ? priceDrafts[t.id]
                    : t.customPlanPrice ?? t.monthlyPrice;
                const currentPlanLabel =
                  planNameDrafts[t.id] !== undefined ? planNameDrafts[t.id] : t.plan;
                const currentNotice =
                  noticeDrafts[t.id] !== undefined
                    ? noticeDrafts[t.id]
                    : t.superAdminNotice || '';
                const currentReason =
                  reasonDrafts[t.id] !== undefined
                    ? reasonDrafts[t.id]
                    : t.statusReason || '';

                const enabledCount = t.enabledModules
                  ? Object.values(t.enabledModules).filter(Boolean).length
                  : ERP_MODULE_CATALOG.length;

                return (
                  <div
                    key={t.id}
                    className={`rounded-xl border p-4 space-y-4 transition ${
                      t.status === 'active'
                        ? 'border-slate-200 bg-white'
                        : t.status === 'hold'
                        ? 'border-amber-300 bg-amber-50/40'
                        : t.status === 'suspended'
                        ? 'border-red-300 bg-red-50/40'
                        : 'border-indigo-200 bg-white'
                    }`}
                  >
                    {/* Row 1: Client Identity, Status Badge & Quick Action Buttons */}
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="h-10 w-10 rounded-lg flex items-center justify-center font-bold text-white text-sm shrink-0"
                          style={{ backgroundColor: t.primaryColor }}
                        >
                          {t.logo}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="text-sm font-bold text-slate-900">{t.shopName}</h4>
                            <span
                              className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded-full ${
                                t.status === 'active'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : t.status === 'hold'
                                  ? 'bg-amber-200 text-amber-950'
                                  : t.status === 'suspended'
                                  ? 'bg-red-200 text-red-900'
                                  : 'bg-indigo-100 text-indigo-800'
                              }`}
                            >
                              {t.status.toUpperCase()}
                            </span>
                            <span className="text-[11px] font-mono text-slate-500">
                              {enabledCount}/{ERP_MODULE_CATALOG.length} Modules ON
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 font-mono">
                            Owner: {t.ownerName} · GSTIN: {t.gstin} · Renews: {t.renewalDate}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const origin = window.location.origin;
                            const clientUrl = `${origin}/?shop=${t.id}`;
                            navigator.clipboard?.writeText(clientUrl);
                            notify(`Copied isolated link for ${t.shopName}: ${clientUrl}`, 'success');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 cursor-pointer"
                          title="Copy isolated Storefront + ERP link for this Client Shop"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Shop Link</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedModuleTenantId(t.id);
                            switchTenant(t.id);
                            setTab('modules');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 cursor-pointer"
                        >
                          <Sliders className="w-3.5 h-3.5" />
                          <span>Modules ({enabledCount})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => switchTenant(t.id)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                            t.id === activeTenant.id
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                          {t.id === activeTenant.id ? 'Active Workspace' : 'Open Shop'}
                        </button>
                        {state.tenants.length > 1 && (
                          <button
                            type="button"
                            onClick={() => deleteTenantById(t.id)}
                            className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Remove Client Tenant"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Dedicated Client URL Strip */}
                    <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/40 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Link2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span className="font-semibold text-emerald-950 shrink-0">
                          Dedicated Client &amp; Customer Link:
                        </span>
                        <code className="font-mono text-[11px] text-emerald-800 truncate">
                          {`${window.location.origin}/?shop=${t.id}`}
                        </code>
                      </div>
                      <span className="text-[11px] text-emerald-700">
                        100% Isolated Stock, Bills &amp; PINs in Same D1 Database
                      </span>
                    </div>

                    {/* Row 2: Client Account Status Control (ACTIVE / HOLD / SUSPEND / TRIAL) */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center bg-slate-50 rounded-lg p-3 text-xs">
                      <div className="md:col-span-7 space-y-1.5">
                        <span className="font-semibold text-slate-700 block">
                          Client Account Status (Active / Hold / Suspend):
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateTenantById(t.id, { status: 'active', statusReason: '' })
                            }
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                              t.status === 'active'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white border border-slate-300 text-slate-700 hover:bg-emerald-50'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Active</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              updateTenantById(t.id, {
                                status: 'hold',
                                statusReason:
                                  currentReason || 'Subscription payment pending — Account on temporary hold',
                              })
                            }
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                              t.status === 'hold'
                                ? 'bg-amber-600 text-white'
                                : 'bg-white border border-slate-300 text-slate-700 hover:bg-amber-50'
                            }`}
                          >
                            <PauseCircle className="w-3.5 h-3.5" />
                            <span>Put On Hold</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              updateTenantById(t.id, {
                                status: 'suspended',
                                statusReason:
                                  currentReason || 'Account suspended by Super Admin',
                              })
                            }
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                              t.status === 'suspended'
                                ? 'bg-red-600 text-white'
                                : 'bg-white border border-slate-300 text-slate-700 hover:bg-red-50'
                            }`}
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Suspend</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => updateTenantById(t.id, { status: 'trial' })}
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                              t.status === 'trial'
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white border border-slate-300 text-slate-700'
                            }`}
                          >
                            <Activity className="w-3.5 h-3.5" />
                            <span>Trial</span>
                          </button>
                        </div>
                      </div>

                      <div className="md:col-span-5">
                        <label className="block text-[11px] text-slate-500 mb-1">
                          Hold / Suspension Reason (Shown on Owner Login Lock):
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={currentReason}
                            onChange={(e) =>
                              setReasonDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                            }
                            placeholder="e.g. Renewal due ₹1,499"
                            className="flex-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateTenantById(t.id, { statusReason: currentReason })
                            }
                            className="rounded bg-slate-800 px-2.5 py-1 text-white font-medium cursor-pointer"
                          >
                            Set
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Row 3: Custom Shop Pricing (Monthly / Yearly / One-Time) & Owner 6-Digit PIN Reset */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
                      <div className="md:col-span-8 rounded-lg border border-slate-200 p-3 space-y-2">
                        <p className="font-semibold text-slate-800">
                          Custom Billing Mode &amp; Shop Price (Monthly / Yearly / One-Time):
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                          <input
                            type="text"
                            value={currentPlanLabel}
                            onChange={(e) =>
                              setPlanNameDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                            }
                            placeholder="Plan Name"
                            className="rounded border border-slate-300 px-2 py-1"
                          />
                          <select
                            value={t.billingCycle}
                            onChange={(e) =>
                              updateTenantById(t.id, {
                                billingCycle: e.target.value as 'Monthly' | 'Yearly' | 'One-Time',
                              })
                            }
                            className="rounded border border-slate-300 px-2 py-1 font-medium"
                          >
                            <option value="Monthly">Monthly</option>
                            <option value="Yearly">Yearly</option>
                            <option value="One-Time">One-Time</option>
                          </select>
                          <div className="flex items-center">
                            <span className="px-2 py-1 bg-slate-100 border border-r-0 border-slate-300 rounded-l font-mono">
                              ₹
                            </span>
                            <input
                              type="number"
                              value={currentPrice}
                              onChange={(e) =>
                                setPriceDrafts((prev) => ({
                                  ...prev,
                                  [t.id]: Number(e.target.value) || 0,
                                }))
                              }
                              className="w-full rounded-r border border-slate-300 px-2 py-1 font-mono font-bold"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              updateTenantById(t.id, {
                                plan: currentPlanLabel,
                                monthlyPrice: currentPrice,
                                customPlanPrice: currentPrice,
                              })
                            }
                            className="rounded bg-indigo-600 hover:bg-indigo-500 px-3 py-1 text-white font-semibold cursor-pointer"
                          >
                            Save Price
                          </button>
                        </div>
                      </div>

                      <div className="md:col-span-4 rounded-lg border border-amber-200 bg-amber-50/50 p-3 space-y-2">
                        <p className="font-semibold text-amber-950">
                          Owner 6-Digit PIN Reset:
                        </p>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={pinDraft}
                            onChange={(e) =>
                              setTenantOwnerPinDrafts((prev) => ({
                                ...prev,
                                [t.id]: e.target.value.replace(/\D/g, '').slice(0, 6),
                              }))
                            }
                            className="w-full rounded border border-amber-300 bg-white px-2 py-1 font-mono text-xs font-bold text-center"
                          />
                          <button
                            type="button"
                            onClick={() => resetOwnerPinByTenant(t.id, pinDraft)}
                            className="shrink-0 rounded bg-amber-700 hover:bg-amber-600 px-2.5 py-1 text-white font-semibold cursor-pointer"
                          >
                            Reset PIN
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Row 4: Super Admin Live Broadcast Banner to Client ERP */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-600 shrink-0">
                        <Bell className="w-3.5 h-3.5 text-indigo-600" />
                        <span className="font-medium">Broadcast Alert to Shop ERP:</span>
                      </div>
                      <input
                        type="text"
                        value={currentNotice}
                        onChange={(e) =>
                          setNoticeDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        placeholder="e.g. Your subscription renews on 30th June · Contact support for annual discount"
                        className="flex-1 rounded border border-slate-300 px-2.5 py-1"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateTenantById(t.id, { superAdminNotice: currentNotice.trim() })
                        }
                        className="rounded bg-slate-900 hover:bg-slate-800 px-3 py-1 text-white font-medium cursor-pointer"
                      >
                        Publish Notice
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Super Admin Override for Active Tenant Staff 4-Digit PINs */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-slate-700" />
                    <span>
                      Super Admin Override: All Staff 4-Digit &amp; Owner 6-Digit PINs ({activeTenant.shopName})
                    </span>
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {state.employees.map((emp) => {
                    const isOwnerRole = emp.role === 'Owner';
                    const expectedLen = isOwnerRole ? 6 : 4;
                    const draftVal =
                      staffPinDrafts[emp.id] !== undefined ? staffPinDrafts[emp.id] : emp.pin;
                    return (
                      <div
                        key={emp.id}
                        className="rounded border border-slate-200 p-2.5 flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">{emp.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {emp.role} ({expectedLen}-digit PIN)
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={expectedLen}
                            value={draftVal}
                            onChange={(e) =>
                              setStaffPinDrafts((prev) => ({
                                ...prev,
                                [emp.id]: e.target.value
                                  .replace(/\D/g, '')
                                  .slice(0, expectedLen),
                              }))
                            }
                            className="w-20 rounded border border-slate-300 px-2 py-1 font-mono text-center font-bold"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const clean = (
                                staffPinDrafts[emp.id] !== undefined
                                  ? staffPinDrafts[emp.id]
                                  : emp.pin
                              ).trim();
                              if (clean.length !== expectedLen) {
                                notify(`PIN must be ${expectedLen} digits`, 'error');
                                return;
                              }
                              if (isOwnerRole) {
                                resetOwnerPinByTenant(activeTenant.id, clean);
                              } else {
                                updateEmployee(emp.id, { pin: clean });
                                notify(`Reset PIN for ${emp.name}`, 'success');
                              }
                            }}
                            className="rounded bg-slate-900 px-2.5 py-1 text-white font-medium cursor-pointer"
                          >
                            Reset
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 1: SHOP, BANNER & STAFF PIN MANAGEMENT (OWNER & SUPER ADMIN)
         ===================================================================== */}
      {tab === 'shop' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3 text-xs">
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

            {/* SHOWROOM HERO BOARD / SHOP BANNER CUSTOMIZATION */}
            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-amber-600" />
                  <span>Online Storefront Showroom Banner / Shop Board Image</span>
                </h3>
                <label className="inline-flex items-center gap-1.5 rounded bg-slate-900 px-3 py-1.5 text-white font-medium cursor-pointer hover:bg-slate-800">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Board Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleBannerUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <p className="text-slate-500">
                Customize the top Hero Showroom Banner displayed to customers on your Online Storefront.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-slate-600 mb-1">Showroom Board / Banner Image URL</label>
                  <input
                    type="text"
                    value={activeTenant.storefrontConfig?.bannerImageUrl || ''}
                    onChange={(e) =>
                      updateTenantConfig({
                        storefrontConfig: {
                          ...(activeTenant.storefrontConfig || {
                            heroTitle: `${activeTenant.shopName} · दुल्हन साड़ी इम्पोरियम`,
                            heroSubtitle: 'Banarasi Silk, Bridal Lehengas & Sarees',
                            accentTheme: 'rose',
                            bannerAnnouncement: 'SHUBH VIVAH COLLECTION',
                            perProductOffers: {},
                          }),
                          bannerImageUrl: e.target.value,
                        },
                      })
                    }
                    placeholder="https://images.unsplash.com/..."
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Showroom Board Title (Hindi / English)</label>
                  <input
                    type="text"
                    value={activeTenant.storefrontConfig?.heroTitle || ''}
                    onChange={(e) =>
                      updateTenantConfig({
                        storefrontConfig: {
                          ...(activeTenant.storefrontConfig!),
                          heroTitle: e.target.value,
                        },
                      })
                    }
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Top Festive Ribbon Strip Text</label>
                  <input
                    type="text"
                    value={activeTenant.storefrontConfig?.bannerAnnouncement || ''}
                    onChange={(e) =>
                      updateTenantConfig({
                        storefrontConfig: {
                          ...(activeTenant.storefrontConfig!),
                          bannerAnnouncement: e.target.value,
                        },
                      })
                    }
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            {/* OWNER PANEL: STAFF 4-DIGIT PIN RESET & OWNER 6-DIGIT PIN */}
            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-amber-600" />
                    <span>Owner Security Panel: PIN Reset</span>
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    4-Digit PIN for Staff · 6-Digit PIN for Shop Owner
                  </p>
                </div>
              </div>

              {/* Owner 6-Digit PIN Change */}
              <div className="rounded-md bg-amber-50/70 border border-amber-200 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-amber-950">
                    Shop Owner 6-Digit Master PIN
                  </span>
                  <span className="font-mono text-[11px] bg-amber-100 text-amber-900 px-2 py-0.5 rounded font-bold">
                    Current: {activeTenant.ownerPin || '111111'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={ownerPinDraft}
                    onChange={(e) => setOwnerPinDraft(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="6-digit Owner PIN"
                    className="flex-1 rounded border border-amber-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (ownerPinDraft.length !== 6) {
                        notify('Owner PIN must be exact 6 digits', 'error');
                        return;
                      }
                      resetOwnerPinByTenant(activeTenant.id, ownerPinDraft);
                    }}
                    className="rounded bg-amber-700 hover:bg-amber-600 px-3 py-1.5 text-white font-semibold cursor-pointer"
                  >
                    Update 6-Digit PIN
                  </button>
                </div>
              </div>

              {/* Staff 4-Digit PIN List */}
              <div className="space-y-2">
                <p className="font-semibold text-slate-800">
                  Reset Staff 4-Digit Login PINs:
                </p>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                  {state.employees
                    .filter((emp) => emp.role !== 'Owner')
                    .map((emp) => {
                      const draftVal =
                        staffPinDrafts[emp.id] !== undefined ? staffPinDrafts[emp.id] : emp.pin;
                      return (
                        <div
                          key={emp.id}
                          className="p-2.5 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div>
                            <p className="font-semibold text-slate-900">{emp.name}</p>
                            <p className="text-[11px] text-slate-500">
                              {emp.role} · Current PIN:{' '}
                              <span className="font-mono font-bold text-slate-800">{emp.pin}</span>
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={4}
                              value={draftVal}
                              onChange={(e) =>
                                setStaffPinDrafts((prev) => ({
                                  ...prev,
                                  [emp.id]: e.target.value.replace(/\D/g, '').slice(0, 4),
                                }))
                              }
                              placeholder="4 digits"
                              className="w-20 rounded border border-slate-300 px-2 py-1 font-mono text-center"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const targetPin = (
                                  staffPinDrafts[emp.id] !== undefined
                                    ? staffPinDrafts[emp.id]
                                    : emp.pin
                                ).trim();
                                if (!/^\d{4}$/.test(targetPin)) {
                                  notify('Staff PIN must be 4 digits', 'error');
                                  return;
                                }
                                updateEmployee(emp.id, { pin: targetPin });
                                notify(`Reset 4-digit PIN for ${emp.name}`, 'success');
                              }}
                              className="rounded bg-slate-900 hover:bg-slate-800 px-2.5 py-1 text-white font-medium cursor-pointer"
                            >
                              Reset PIN
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3 text-xs">
              <h3 className="text-sm font-semibold text-slate-900">
                Primary Brand Color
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

      {/* =====================================================================
          TAB 2: GST SLABS & CUT-PIECE RULES
         ===================================================================== */}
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
    </div>
  );
};
