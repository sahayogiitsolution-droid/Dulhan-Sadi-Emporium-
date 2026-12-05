/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  BarChart3,
  BookUser,
  KeyRound,
  Layers,
  LayoutDashboard,
  Package,
  Scissors,
  Settings,
  ShoppingCart,
  Users,
  Wifi,
  WifiOff,
  Sun,
  Moon,
  Menu,
  X,
  Barcode,
  RefreshCw,
  Truck,
  Store,
  ShieldCheck,
  Globe,
} from 'lucide-react';
import { ERPProvider, useERP } from './context/ERPContext';
import { DashboardView } from './components/views/DashboardView';
import { POSBillingView } from './components/views/POSBillingView';
import { DualInventoryView } from './components/views/DualInventoryView';
import { PurchaseGRNView } from './components/views/PurchaseGRNView';
import { CustomerStorefrontView } from './components/views/CustomerStorefrontView';
import { HRPayrollView } from './components/views/HRPayrollView';
import { AlterationsExchangeView } from './components/views/AlterationsExchangeView';
import { CustomersSuppliersView } from './components/views/CustomersSuppliersView';
import { ReportsAnalyticsView } from './components/views/ReportsAnalyticsView';
import { CollectionsStudioView } from './components/views/CollectionsStudioView';
import { SettingsSuperAdminView } from './components/views/SettingsSuperAdminView';
import { StaffPinModal } from './components/shared/StaffPinModal';
import { PWAInstallButton } from './components/shared/PWAInstallButton';

type NavTab =
  | 'dashboard'
  | 'pos'
  | 'storefront'
  | 'inventory'
  | 'purchase-grn'
  | 'alterations'
  | 'customers'
  | 'hr'
  | 'reports'
  | 'collections'
  | 'settings';

const ERPShell: React.FC = () => {
  const {
    activeTenant,
    session,
    storageEngine,
    isOnline,
    manualOffline,
    setManualOffline,
    pendingSyncCount,
    toast,
    isAuthenticated,
    logoutERP,
    isModuleEnabled,
    syncNow,
  } = useERP();

  const [activeTab, setActiveTab] = useState<NavTab>('storefront');
  const [pinModalOpen, setPinModalOpen] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('portal') === 'erp' || params.get('staff') === 'login' || params.get('admin') === 'true';
  });
  const [darkMode, setDarkMode] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    if (next) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const allDrawerNavItems: { label: string; tab: NavTab; icon: React.ElementType }[] = [
    { label: 'Online Storefront', tab: 'storefront', icon: Globe },
    { label: 'POS Billing', tab: 'pos', icon: ShoppingCart },
    { label: 'Dashboard', tab: 'dashboard', icon: LayoutDashboard },
    { label: 'Inventory & Rolls', tab: 'inventory', icon: Package },
    { label: 'Barcode Tags', tab: 'inventory', icon: Barcode },
    { label: 'Returns & CN', tab: 'alterations', icon: RefreshCw },
    { label: 'Tailor Slips', tab: 'alterations', icon: Scissors },
    { label: 'Purchase GRN', tab: 'purchase-grn', icon: Truck },
    { label: 'Customer 360°', tab: 'customers', icon: BookUser },
    { label: 'Employees & HR', tab: 'hr', icon: Users },
    { label: 'Collections & Fit', tab: 'collections', icon: Layers },
    { label: 'Analytics & P&L', tab: 'reports', icon: BarChart3 },
    { label: 'Shop & GST Slabs', tab: 'settings', icon: Store },
    ...(session.role === 'Super Admin'
      ? [{ label: 'SaaS Super Admin', tab: 'settings' as NavTab, icon: ShieldCheck }]
      : []),
  ];

  const drawerNavItems = allDrawerNavItems.filter(
    (item) => item.tab === 'settings' || isModuleEnabled(item.tab)
  );

  const allNavItems: { id: NavTab; label: string; shortLabel: string; icon: React.ElementType }[] = [
    { id: 'dashboard', label: 'Executive Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
    { id: 'storefront', label: 'Online Storefront', shortLabel: 'Online', icon: Globe },
    { id: 'pos', label: 'POS & Barcode Billing', shortLabel: 'POS Bill', icon: ShoppingCart },
    { id: 'inventory', label: 'Dual Inventory & Rolls', shortLabel: 'Stock', icon: Package },
    { id: 'purchase-grn', label: 'Purchase GRN & Suppliers', shortLabel: 'GRN', icon: Truck },
    { id: 'alterations', label: 'Alterations & Exchange', shortLabel: 'Tailor', icon: Scissors },
    { id: 'customers', label: 'Khata 360° & Suppliers', shortLabel: 'Khata', icon: BookUser },
    { id: 'hr', label: 'HR, Attendance & Payroll', shortLabel: 'Staff HR', icon: Users },
    { id: 'reports', label: 'Analytics & GST Reports', shortLabel: 'Reports', icon: BarChart3 },
    { id: 'collections', label: 'Collections & Job Work', shortLabel: 'Studio', icon: Layers },
    {
      id: 'settings',
      label: session.role === 'Super Admin' ? 'Settings & Super Admin' : 'Shop Settings & PINs',
      shortLabel: 'Settings',
      icon: Settings,
    },
  ];

  const navItems = allNavItems.filter(
    (item) => item.id === 'settings' || isModuleEnabled(item.id)
  );

  const isTenantBlockedForStaff =
    (activeTenant.status === 'hold' || activeTenant.status === 'suspended') &&
    session.role !== 'Super Admin';

  const rawTab: NavTab = isAuthenticated ? activeTab : 'storefront';
  const effectiveTab: NavTab =
    rawTab !== 'settings' && !isModuleEnabled(rawTab)
      ? navItems[0]?.id || 'settings'
      : rawTab;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Desktop Left Sidebar — ONLY rendered when authenticated into ERP */}
      {isAuthenticated && (
        <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {/* Brand Identity */}
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div
                className="h-8 w-8 rounded-md flex items-center justify-center font-display text-xs font-bold text-white shrink-0"
                style={{ backgroundColor: activeTenant.primaryColor }}
              >
                {activeTenant.logo}
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                  {activeTenant.shopName}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  VastraLoom ERP · {storageEngine}
                </p>
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = effectiveTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Staff PIN Footer */}
          <div className="p-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 dark:text-white truncate">{session.name}</p>
                <p className="text-[11px] text-slate-500">{session.role}</p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPinModalOpen(true)}
                  className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                  title="Switch Staff / Owner PIN"
                >
                  <KeyRound className="w-3 h-3" />
                  <span>Switch</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    logoutERP();
                    setActiveTab('storefront');
                  }}
                  className="rounded bg-red-600 hover:bg-red-500 px-2 py-1 text-xs font-medium text-white cursor-pointer shrink-0"
                  title="Lock ERP & return to Customer Storefront"
                >
                  Lock
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Slide-out Mobile/Tablet Navigation Drawer — ONLY when authenticated */}
      {isAuthenticated && mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-2xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          <div className="relative w-72 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <span className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                {activeTenant.shopName}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
              {drawerNavItems.map((item, idx) => {
                const Icon = item.icon;
                const active = effectiveTab === item.tab;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.tab);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400 truncate">
                  {session.name} ({session.role})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPinModalOpen(true);
                      setMobileMenuOpen(false);
                    }}
                    className="rounded bg-slate-900 dark:bg-emerald-600 px-2.5 py-1 text-white font-medium cursor-pointer"
                  >
                    Switch
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      logoutERP();
                      setActiveTab('storefront');
                      setMobileMenuOpen(false);
                    }}
                    className="rounded bg-red-600 px-2.5 py-1 text-white font-medium cursor-pointer"
                  >
                    Lock ERP
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-h-screen w-full overflow-x-hidden box-border ${
          isAuthenticated ? 'lg:pl-64 pb-16 lg:pb-0' : ''
        }`}
      >
        {/* Top Header Bar */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-4 sm:px-6 py-3">
          {/* Zone 1: Hamburger Menu Trigger (ONLY if authenticated) & Brand Logo */}
          <div className="flex items-center gap-3 min-w-0">
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                aria-label="Open navigation menu"
              >
                <Menu className="w-4 h-4" />
              </button>
            )}
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="h-7 w-7 rounded-md flex items-center justify-center font-bold text-white text-xs shrink-0 shadow-sm"
                style={{ backgroundColor: activeTenant.primaryColor }}
              >
                {activeTenant.logo}
              </div>
              <div className="min-w-0">
                <p className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                  {activeTenant.shopName}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate font-mono">
                  {isAuthenticated
                    ? `${session.role} · GSTIN ${activeTenant.gstin.slice(0, 7)}...`
                    : 'Official Online Showroom & Bridal Catalog'}
                </p>
              </div>
            </div>
          </div>

          {/* Zone 2: Quick Navigation Pills (ONLY when authenticated into ERP) */}
          {isAuthenticated && (
            <div className="hidden md:flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('storefront')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  effectiveTab === 'storefront'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Storefront Preview</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  effectiveTab !== 'storefront'
                    ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                <span>ERP Dashboard</span>
              </button>
            </div>
          )}

          {/* Zone 3: Theme Toggle, ERP Lock/Login & PWA Install */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleDarkMode}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              title="Toggle Dark / Light Mode"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-500" /> : <Moon className="w-3.5 h-3.5 text-slate-700" />}
              <span className="hidden sm:inline">{darkMode ? 'Light' : 'Dark'}</span>
            </button>

            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={() => syncNow()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:border-indigo-800 dark:text-indigo-300 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer"
                  title="Force instant multi-device Cloudflare sync"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sync</span>
                </button>

                <button
                  type="button"
                  onClick={() => setManualOffline(!manualOffline)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                    isOnline
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-400'
                      : 'border-amber-300 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-400'
                  }`}
                >
                  {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">
                    {isOnline ? 'Online' : `Offline (${pendingSyncCount})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setPinModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{session.role}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    logoutERP();
                    setActiveTab('storefront');
                  }}
                  className="inline-flex items-center gap-1 rounded-md bg-red-600 hover:bg-red-500 px-2.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
                  title="Lock ERP & return to Customer Mode"
                >
                  <span>Lock ERP</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setPinModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
                title="Staff (4-Digit PIN) or Owner (6-Digit PIN) Login"
              >
                <KeyRound className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Staff Login</span>
              </button>
            )}

            <PWAInstallButton compact />
          </div>
        </header>

        {/* Offline Banner when disconnected (only in ERP mode) */}
        {isAuthenticated && !isOnline && (
          <div className="no-print bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-900 px-6 py-2 flex items-center justify-between text-xs text-amber-900 dark:text-amber-300">
            <span>
              Offline Mode Active — Billing, barcode scans, alterations, attendance, and stock updates are saving locally to IndexedDB ({pendingSyncCount} queued for sync).
            </span>
            <button
              type="button"
              onClick={() => setManualOffline(false)}
              className="font-semibold underline cursor-pointer"
            >
              Reconnect Online
            </button>
          </div>
        )}

        {/* Super Admin Broadcast Notice Banner (visible inside ERP when configured) */}
        {isAuthenticated && activeTenant.superAdminNotice && (
          <div className="no-print bg-indigo-950 text-indigo-100 border-b border-indigo-800 px-4 sm:px-6 py-2 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong className="text-amber-300">SaaS Super Admin Notice:</strong>{' '}
                {activeTenant.superAdminNotice}
              </span>
            </div>
            <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-900 text-indigo-200 shrink-0">
              {activeTenant.plan} · {activeTenant.billingCycle}
            </span>
          </div>
        )}

        {/* Toast Notification */}
        {toast && (
          <div className="no-print fixed bottom-16 lg:bottom-5 right-5 z-50 rounded-md border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg">
            {toast.message}
          </div>
        )}

        {/* Workspace Viewport */}
        <main className="flex-1 p-3 sm:p-6 w-full max-w-full mx-auto box-border overflow-x-hidden">
          {isAuthenticated && isTenantBlockedForStaff ? (
            <div className="max-w-lg mx-auto my-12 rounded-2xl border-2 border-red-300 bg-white dark:bg-slate-900 p-6 text-center shadow-xl space-y-4">
              <div className="mx-auto w-12 h-12 rounded-full bg-red-100 text-red-700 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Shop Account {activeTenant.status === 'hold' ? 'Placed On Hold' : 'Suspended'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <strong>{activeTenant.shopName}</strong> is currently marked as{' '}
                <span className="uppercase font-bold text-red-600">{activeTenant.status}</span> by
                the SaaS Super Admin.
                {activeTenant.statusReason ? ` Reason: "${activeTenant.statusReason}".` : ''}
              </p>
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPinModalOpen(true)}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Super Admin 6-Digit Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    logoutERP();
                    setActiveTab('storefront');
                  }}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Return to Public Storefront
                </button>
              </div>
            </div>
          ) : (
            <>
              {effectiveTab === 'dashboard' && (
                <DashboardView onNavigate={(tab) => setActiveTab(tab as NavTab)} />
              )}
              {effectiveTab === 'storefront' && (
                <CustomerStorefrontView
                  onNavigate={(tab) => {
                    if (!isAuthenticated || tab === 'dashboard') {
                      if (isAuthenticated) {
                        setActiveTab('dashboard');
                      } else {
                        setPinModalOpen(true);
                      }
                    } else {
                      setActiveTab(tab as NavTab);
                    }
                  }}
                />
              )}
              {effectiveTab === 'pos' && <POSBillingView />}
              {effectiveTab === 'inventory' && <DualInventoryView />}
              {effectiveTab === 'purchase-grn' && <PurchaseGRNView />}
              {effectiveTab === 'alterations' && <AlterationsExchangeView />}
              {effectiveTab === 'customers' && <CustomersSuppliersView />}
              {effectiveTab === 'hr' && <HRPayrollView />}
              {effectiveTab === 'reports' && <ReportsAnalyticsView />}
              {effectiveTab === 'collections' && <CollectionsStudioView />}
              {effectiveTab === 'settings' && <SettingsSuperAdminView />}
            </>
          )}
        </main>
      </div>

      {/* Mobile / Tablet Bottom Navigation — ONLY when authenticated */}
      {isAuthenticated && (
        <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-around py-1.5 px-1">
          {navItems.slice(0, 6).map((item) => {
            const Icon = item.icon;
            const active = effectiveTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded text-[10px] font-medium whitespace-nowrap cursor-pointer ${
                  active ? 'text-indigo-600 dark:text-emerald-400 font-bold' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Staff & Owner PIN Login Modal */}
      <StaffPinModal
        open={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        onSuccess={(role) => {
          setActiveTab(role === 'Super Admin' ? 'settings' : 'dashboard');
        }}
      />
    </div>
  );
};

export default function App() {
  return (
    <ERPProvider>
      <ERPShell />
    </ERPProvider>
  );
}
