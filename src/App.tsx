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
    state,
    activeTenant,
    session,
    storageEngine,
    isOnline,
    manualOffline,
    setManualOffline,
    pendingSyncCount,
    toast,
    switchTenant,
  } = useERP();

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [pinModalOpen, setPinModalOpen] = useState(false);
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

  const drawerNavItems: { label: string; tab: NavTab; icon: React.ElementType }[] = [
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
    { label: 'SaaS Admin', tab: 'settings', icon: ShieldCheck },
  ];

  const navItems: { id: NavTab; label: string; shortLabel: string; icon: React.ElementType }[] = [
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
    { id: 'settings', label: 'Settings & Super Admin', shortLabel: 'Admin', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Desktop Left Sidebar */}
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

          {/* Multi-Tenant Shop Selector */}
          <div className="mt-3">
            <select
              aria-label="Switch active tenant shop"
              value={activeTenant.id}
              onChange={(e) => switchTenant(e.target.value)}
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200"
            >
              {state.tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.shopName} ({t.plan.split(' ')[0]})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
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
            <button
              type="button"
              onClick={() => setPinModalOpen(true)}
              className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <KeyRound className="w-3 h-3" />
              <span>PIN</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Slide-out Mobile/Tablet Navigation Drawer (matching reference screenshot) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-2xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Drawer Panel */}
          <div className="relative w-72 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-200">
            {/* Drawer Header */}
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

            {/* Drawer Links */}
            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
              {drawerNavItems.map((item, idx) => {
                const Icon = item.icon;
                const active = activeTab === item.tab;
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

            {/* Drawer Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Staff PIN: {session.name}</span>
                <button
                  type="button"
                  onClick={() => {
                    setPinModalOpen(true);
                    setMobileMenuOpen(false);
                  }}
                  className="rounded bg-slate-900 dark:bg-emerald-600 px-3 py-1 text-white font-medium cursor-pointer"
                >
                  Switch PIN
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-16 lg:pb-0">
        {/* Top Header Bar matching reference jewelry storefront header style */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-4 sm:px-6 py-3">
          {/* Zone 1: Hamburger Menu Trigger & Brand Logo */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>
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
                  {activeTenant.plan} · {activeTenant.gstin.slice(0, 7)}...
                </p>
              </div>
            </div>
          </div>

          {/* Zone 2: Quick Storefront / ERP Navigation Pills */}
          <div className="hidden md:flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('storefront')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                activeTab === 'storefront'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                activeTab === 'dashboard' || activeTab === 'pos' || activeTab === 'inventory'
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>Merchant ERP</span>
            </button>
          </div>

          {/* Zone 3: Offline Toggle, Staff PIN Switcher & PWA Install */}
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

            <button
              type="button"
              onClick={() => setManualOffline(!manualOffline)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                isOnline
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-400'
                  : 'border-amber-300 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-400'
              }`}
              title="Toggle offline simulation mode to test IndexedDB local queue"
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>
                {isOnline ? 'Online' : `Offline (${pendingSyncCount} queued)`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPinModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{session.role}</span>
              <span className="sm:hidden">PIN</span>
            </button>

            <PWAInstallButton compact />
          </div>
        </header>

        {/* Offline Banner when disconnected */}
        {!isOnline && (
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

        {/* Toast Notification */}
        {toast && (
          <div className="no-print fixed bottom-16 lg:bottom-5 right-5 z-50 rounded-md border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg">
            {toast.message}
          </div>
        )}

        {/* Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView onNavigate={(tab) => setActiveTab(tab as NavTab)} />
          )}
          {activeTab === 'storefront' && <CustomerStorefrontView />}
          {activeTab === 'pos' && <POSBillingView />}
          {activeTab === 'inventory' && <DualInventoryView />}
          {activeTab === 'purchase-grn' && <PurchaseGRNView />}
          {activeTab === 'alterations' && <AlterationsExchangeView />}
          {activeTab === 'customers' && <CustomersSuppliersView />}
          {activeTab === 'hr' && <HRPayrollView />}
          {activeTab === 'reports' && <ReportsAnalyticsView />}
          {activeTab === 'collections' && <CollectionsStudioView />}
          {activeTab === 'settings' && <SettingsSuperAdminView />}
        </main>
      </div>

      {/* Mobile / Tablet Bottom Navigation (<15% viewport height) */}
      <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-around py-1.5 px-1">
        {[navItems[0], navItems[1], navItems[2], navItems[4], navItems[5], navItems[8]].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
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

      {/* Staff PIN Modal */}
      <StaffPinModal open={pinModalOpen} onClose={() => setPinModalOpen(false)} />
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
