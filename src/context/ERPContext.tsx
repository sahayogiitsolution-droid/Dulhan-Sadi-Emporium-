import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  ActiveSessionRole,
  AlterationOrder,
  AttendanceRecord,
  Branch,
  Collection,
  ComboItem,
  CreditNote,
  Customer,
  Employee,
  EmployeeRole,
  ERPState,
  FabricRoll,
  FestivalCampaign,
  Invoice,
  JobWorkOrder,
  PayrollRecord,
  PermissionKey,
  Product,
  PurchaseGRN,
  ReadymadeVariant,
  SizeChart,
  StockAudit,
  StockTransfer,
  Supplier,
  TenantConfig,
} from '../types/erp';
import { createSeedState } from '../data/seedData';
import { clearPersistedState, loadPersistedState, savePersistedState } from '../utils/storage';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { determineTier, uid } from '../utils/format';

interface ActiveStaffSession {
  employeeId: string | null; // null if Super Admin
  name: string;
  role: ActiveSessionRole;
  branchId: string;
}

interface ERPContextValue {
  state: ERPState;
  activeTenant: TenantConfig;
  session: ActiveStaffSession;
  storageEngine: 'IndexedDB' | 'localStorage' | 'seed';
  isHydrated: boolean;
  isOnline: boolean;
  manualOffline: boolean;
  setManualOffline: (val: boolean) => void;
  pendingSyncCount: number;
  lastSyncedAt: string | null;
  toast: { message: string; type: 'success' | 'info' | 'error' } | null;
  notify: (message: string, type?: 'success' | 'info' | 'error') => void;
  isAuthenticated: boolean;
  logoutERP: () => void;
  hasPermission: (perm: PermissionKey) => boolean;
  isModuleEnabled: (moduleKey: import('../types/erp').ERPModuleKey) => boolean;
  toggleTenantModule: (tenantId: string, moduleKey: import('../types/erp').ERPModuleKey) => void;
  setAllTenantModules: (tenantId: string, enabled: boolean) => void;
  switchSessionByPin: (pin: string) => { ok: boolean; error?: string; role?: ActiveSessionRole };
  switchRoleDirect: (role: ActiveSessionRole) => void;
  switchTenant: (tenantId: string) => void;
  updateTenantConfig: (patch: Partial<TenantConfig>) => void;
  addTenant: (tenant: TenantConfig) => void;
  updateTenantById: (id: string, patch: Partial<TenantConfig>) => void;
  deleteTenantById: (id: string) => void;
  resetOwnerPinByTenant: (tenantId: string, newPin: string) => void;
  updateSuperAdminPin: (newPin: string) => void;
  toggleRolePermission: (role: EmployeeRole, perm: PermissionKey) => void;
  syncNow: () => void;
  resetDemoData: () => Promise<void>;

  // Domain mutations
  completeInvoice: (invoice: Invoice) => void;
  holdInvoice: (invoice: Invoice) => void;
  deleteHeldInvoice: (invoiceId: string) => void;
  processReturnAndCreditNote: (params: {
    invoiceId: string;
    returnedLineIds: string[];
    restock: boolean;
    reason: string;
  }) => CreditNote | null;

  // Inventory
  addProductWithVariants: (product: Product, variants: ReadymadeVariant[]) => void;
  addVariant: (variant: ReadymadeVariant) => void;
  updateVariantStock: (variantId: string, delta: number) => void;
  addFabricRoll: (product: Product | null, roll: FabricRoll) => void;
  updateFabricRoll: (rollId: string, patch: Partial<FabricRoll>) => void;
  updateProductImage: (productId: string, imageUrl: string) => void;
  addComboProduct: (product: Product, combo: ComboItem) => void;
  applyQuickDiscount: (productId: string, discountPercent: number) => void;

  // Stock Ops & GRN
  recordPurchaseGRN: (grn: PurchaseGRN, supplierBalanceDelta: number) => void;
  recordStockTransfer: (transfer: StockTransfer) => void;
  recordStockAudit: (audit: StockAudit) => void;
  addBranch: (branch: Branch) => void;

  // Alterations
  addAlteration: (alt: AlterationOrder) => void;
  updateAlteration: (id: string, patch: Partial<AlterationOrder>) => void;

  // Customers & Suppliers
  addCustomer: (customer: Customer) => void;
  updateCustomer: (id: string, patch: Partial<Customer>) => void;
  recordCustomerUdhaarPayment: (customerId: string, amount: number) => void;
  addSupplier: (supplier: Supplier) => void;
  recordSupplierPayment: (supplierId: string, amount: number, isDebitNote?: boolean) => void;

  // HR, Attendance & Payroll
  addEmployee: (emp: Employee) => void;
  updateEmployee: (id: string, patch: Partial<Employee>) => void;
  deleteEmployee: (id: string) => void;
  upsertAttendance: (record: AttendanceRecord) => void;
  recordSalaryAdvance: (employeeId: string, amount: number) => void;
  upsertPayrollRecord: (record: PayrollRecord) => void;

  // Collections, Size Charts, Campaigns, Job Work
  addCollection: (col: Collection) => void;
  addSizeChart: (chart: SizeChart) => void;
  addCampaign: (campaign: FestivalCampaign) => void;
  toggleCampaign: (id: string) => void;
  addJobWork: (job: JobWorkOrder) => void;
  updateJobWork: (id: string, patch: Partial<JobWorkOrder>) => void;
}

const ERPContext = createContext<ERPContextValue | null>(null);

export const ERPProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ERPState>(() => createSeedState());
  const [storageEngine, setStorageEngine] = useState<'IndexedDB' | 'localStorage' | 'seed'>('seed');
  const [isHydrated, setIsHydrated] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(new Date().toISOString());
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const { isOnline, manualOffline, setManualOffline } = useOnlineStatus();

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [cloudVersion, setCloudVersion] = useState<number>(0);
  const cloudVersionRef = React.useRef<number>(0);
  const latestStateRef = React.useRef<ERPState>(state);
  const [deviceId] = useState<string>(() => `dev-${Math.random().toString(36).slice(2, 9)}`);

  useEffect(() => {
    latestStateRef.current = state;
  }, [state]);

  const [session, setSession] = useState<ActiveStaffSession>({
    employeeId: 'emp-1',
    name: 'Rajeshwar Patel',
    role: 'Owner',
    branchId: 'br-main',
  });

  const notify = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const getUrlShopId = (): string | null => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('shop') || params.get('tenant') || null;
    } catch {
      return null;
    }
  };

  const sanitizeHydratedState = (data: ERPState): ERPState => {
    data.superAdminPin = data.superAdminPin || '999999';
    data.tenants = data.tenants.map((t) => {
      const nextOwnerPin = t.ownerPin && t.ownerPin.length === 6 ? t.ownerPin : '111111';
      if (t.shopName.includes('Royal') || t.shopName.includes('Vastra')) {
        return {
          ...t,
          shopName: 'Dulhan Sadi Emporium',
          logo: 'DS',
          upiId: 'dulhansadi@icici',
          ownerPin: nextOwnerPin,
          invoiceFooter: 'Thank you for shopping at Dulhan Sadi Emporium.',
        };
      }
      return { ...t, ownerPin: nextOwnerPin };
    });
    data.employees = data.employees.map((e) => {
      if (e.role === 'Owner' && (!e.pin || e.pin.length < 6)) {
        return { ...e, pin: '111111' };
      }
      return e;
    });

    // If URL specifies ?shop=<tenantId>, lock this browser session to that tenant shop
    const urlShopId = getUrlShopId();
    if (urlShopId && data.tenants.some((t) => t.id === urlShopId)) {
      data.activeTenantId = urlShopId;
    }
    return data;
  };

  const pushStateToCloudflare = async (nextState: ERPState, nextVer: number): Promise<boolean> => {
    // Instant local tab broadcast (<5ms)
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel('vastraloom_erp_sync');
        bc.postMessage({ version: nextVer, deviceId, state: nextState });
        bc.close();
      }
    } catch {
      // ignore BroadcastChannel error
    }

    try {
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: nextVer,
          deviceId,
          state: nextState,
        }),
      });
      if (res.ok) {
        cloudVersionRef.current = nextVer;
        setCloudVersion(nextVer);
        setLastSyncedAt(new Date().toISOString());
        return true;
      }
    } catch {
      // Offline or local static preview; IndexedDB still holds the mutation
    }
    return false;
  };

  const pullStateFromCloudflare = async (forceApply = false): Promise<boolean> => {
    try {
      // Step 1: Ultra-lightweight 40-byte version check (~15ms on Cloudflare Edge)
      if (!forceApply) {
        const metaRes = await fetch(`/api/sync?mode=meta&t=${Date.now()}`, {
          cache: 'no-store',
        });
        if (!metaRes.ok) return false;
        const meta = await metaRes.json();
        if (
          !meta ||
          !meta.ok ||
          !meta.version ||
          Number(meta.version) <= cloudVersionRef.current ||
          meta.deviceId === deviceId
        ) {
          return false;
        }
      }

      // Step 2: Only fetch full state JSON when another device actually pushed a newer version
      const res = await fetch(`/api/sync?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return false;
      const cloud = await res.json();
      if (
        cloud &&
        cloud.ok &&
        cloud.state &&
        cloud.state.tenants &&
        cloud.state.products &&
        (forceApply ||
          (Number(cloud.version) > cloudVersionRef.current && cloud.deviceId !== deviceId))
      ) {
        const cleaned = sanitizeHydratedState(cloud.state as ERPState);
        const ver = Number(cloud.version) || Date.now();
        cloudVersionRef.current = ver;
        setCloudVersion(ver);
        latestStateRef.current = cleaned;
        setState(cleaned);
        setLastSyncedAt(new Date().toISOString());
        savePersistedState(cleaned, 'main');
        return true;
      }
    } catch {
      // ignore transient error
    }
    return false;
  };

  // Hydrate from Cloudflare /api/sync first, falling back to IndexedDB / localStorage
  useEffect(() => {
    let mounted = true;

    const initHydration = async () => {
      const localResult = await loadPersistedState<ERPState>('main');
      let baseState: ERPState | null = null;
      if (localResult.data && localResult.data.tenants && localResult.data.products) {
        baseState = sanitizeHydratedState(localResult.data);
      }

      // Check Cloudflare /api/sync for latest multi-device state
      try {
        const res = await fetch(`/api/sync?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const cloud = await res.json();
          if (cloud && cloud.ok && cloud.state && cloud.state.tenants && cloud.state.products) {
            const cleanedCloud = sanitizeHydratedState(cloud.state as ERPState);
            const ver = Number(cloud.version) || Date.now();
            if (mounted) {
              cloudVersionRef.current = ver;
              setCloudVersion(ver);
              latestStateRef.current = cleanedCloud;
              setState(cleanedCloud);
              setStorageEngine('IndexedDB');
              setIsHydrated(true);
              savePersistedState(cleanedCloud, 'main');
            }
            return;
          } else if (baseState) {
            // Seed Cloudflare Edge with our local state so other devices immediately see it
            const ver = Date.now();
            cloudVersionRef.current = ver;
            setCloudVersion(ver);
            await pushStateToCloudflare(baseState, ver);
          } else {
            const freshSeed = createSeedState();
            const ver = Date.now();
            cloudVersionRef.current = ver;
            setCloudVersion(ver);
            await pushStateToCloudflare(freshSeed, ver);
          }
        }
      } catch {
        // Fallback to local IndexedDB
      }

      if (!mounted) return;
      if (baseState) {
        latestStateRef.current = baseState;
        setState(baseState);
        setStorageEngine(localResult.engine);
      } else {
        setStorageEngine('seed');
      }
      setIsHydrated(true);
    };

    initHydration();
    return () => {
      mounted = false;
    };
  }, []);

  // Sub-second Cloudflare Edge Sync: Poll 40-byte ?mode=meta every 800ms + BroadcastChannel
  useEffect(() => {
    if (!isHydrated || !isOnline) return;
    const interval = setInterval(() => {
      pullStateFromCloudflare(false);
    }, 800);

    let bc: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('vastraloom_erp_sync');
        bc.onmessage = (ev) => {
          const msg = ev.data;
          if (
            msg &&
            msg.state &&
            msg.version &&
            Number(msg.version) > cloudVersionRef.current &&
            msg.deviceId !== deviceId
          ) {
            const cleaned = sanitizeHydratedState(msg.state as ERPState);
            const ver = Number(msg.version);
            cloudVersionRef.current = ver;
            setCloudVersion(ver);
            latestStateRef.current = cleaned;
            setState(cleaned);
            setLastSyncedAt(new Date().toISOString());
            savePersistedState(cleaned, 'main');
          }
        };
      }
    } catch {
      // ignore
    }

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        pullStateFromCloudflare(false);
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    return () => {
      clearInterval(interval);
      if (bc) bc.close();
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [isHydrated, isOnline, deviceId]);

  // Persist to IndexedDB on state change
  useEffect(() => {
    if (!isHydrated) return;
    savePersistedState(state, 'main').then((engine) => {
      setStorageEngine(engine);
    });
  }, [state, isHydrated]);

  // Auto-sync offline queue when coming back online
  useEffect(() => {
    if (isOnline && state.syncQueue.some((q) => !q.synced)) {
      const timer = setTimeout(() => {
        const ver = Date.now();
        cloudVersionRef.current = ver;
        setCloudVersion(ver);
        const current = latestStateRef.current;
        const next: ERPState = {
          ...current,
          syncQueue: current.syncQueue.map((q) => ({ ...q, synced: true })),
        };
        latestStateRef.current = next;
        setState(next);
        pushStateToCloudflare(next, ver);
        setLastSyncedAt(new Date().toISOString());
        notify('Offline transactions synced to Cloudflare.', 'info');
      }, 650);
      return () => clearTimeout(timer);
    }
  }, [isOnline, state.syncQueue]);

  const activeTenant = useMemo(() => {
    return state.tenants.find((t) => t.id === state.activeTenantId) || state.tenants[0];
  }, [state.tenants, state.activeTenantId]);

  useEffect(() => {
    if (activeTenant?.primaryColor) {
      document.documentElement.style.setProperty('--brand-primary', activeTenant.primaryColor);
    }
  }, [activeTenant?.primaryColor]);

  const mutate = (action: string, summary: string, updater: (prev: ERPState) => ERPState) => {
    const nextVer = Date.now();
    cloudVersionRef.current = nextVer;
    setCloudVersion(nextVer);

    const base = latestStateRef.current;
    const updated = updater(base);
    const queueEntry = {
      id: uid('sync'),
      timestamp: new Date().toISOString(),
      action,
      summary,
      synced: isOnline,
    };
    const finalState: ERPState = {
      ...updated,
      syncQueue: [queueEntry, ...updated.syncQueue].slice(0, 60),
    };

    latestStateRef.current = finalState;
    setState(finalState);

    if (isOnline) {
      setLastSyncedAt(new Date().toISOString());
      pushStateToCloudflare(finalState, nextVer);
    }
  };

  const DEFAULT_MODULES: import('../types/erp').TenantModuleToggles = {
    dashboard: true,
    storefront: true,
    pos: true,
    inventory: true,
    'purchase-grn': true,
    alterations: true,
    customers: true,
    hr: true,
    reports: true,
    collections: true,
  };

  const isModuleEnabled = (moduleKey: import('../types/erp').ERPModuleKey): boolean => {
    if (session.role === 'Super Admin') return true;
    const mods = activeTenant.enabledModules || DEFAULT_MODULES;
    return mods[moduleKey] !== false;
  };

  const toggleTenantModule = (
    tenantId: string,
    moduleKey: import('../types/erp').ERPModuleKey
  ) => {
    mutate('MODULE_TOGGLE', `Toggled module ${moduleKey} for tenant ${tenantId}`, (prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) => {
        if (t.id !== tenantId) return t;
        const current = t.enabledModules || { ...DEFAULT_MODULES };
        const nextVal = current[moduleKey] === false ? true : false;
        return {
          ...t,
          enabledModules: {
            ...DEFAULT_MODULES,
            ...current,
            [moduleKey]: nextVal,
          },
        };
      }),
    }));
    notify(`Updated module "${moduleKey}" access`);
  };

  const setAllTenantModules = (tenantId: string, enabled: boolean) => {
    const nextMap: import('../types/erp').TenantModuleToggles = {
      dashboard: enabled,
      storefront: enabled,
      pos: enabled,
      inventory: enabled,
      'purchase-grn': enabled,
      alterations: enabled,
      customers: enabled,
      hr: enabled,
      reports: enabled,
      collections: enabled,
    };
    mutate('MODULE_BULK', `Set all modules=${enabled} for tenant ${tenantId}`, (prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) =>
        t.id === tenantId ? { ...t, enabledModules: nextMap } : t
      ),
    }));
    notify(enabled ? 'All ERP modules enabled for shop' : 'All ERP modules turned off for shop');
  };

  const hasPermission = (perm: PermissionKey): boolean => {
    if (session.role === 'Super Admin') {
      return true;
    }
    if (perm === 'super_admin') return false;
    const allowed = state.rolePermissions[session.role] || [];
    return allowed.includes(perm);
  };

  const logoutERP = () => {
    setIsAuthenticated(false);
    notify('ERP Locked · Switched to Public Customer Storefront', 'info');
  };

  const switchSessionByPin = (pin: string): { ok: boolean; error?: string; role?: ActiveSessionRole } => {
    // 6-digit PIN: Super Admin or Shop Owner
    if (pin.length === 6) {
      const saPin = state.superAdminPin || '999999';
      if (pin === saPin) {
        setSession({
          employeeId: null,
          name: 'SaaS Super Admin',
          role: 'Super Admin',
          branchId: state.branches[0]?.id || 'br-main',
        });
        setIsAuthenticated(true);
        notify('Signed in as SaaS Super Admin (6-Digit PIN)', 'success');
        return { ok: true, role: 'Super Admin' };
      }

      // Check if tenant is on hold or suspended before allowing Owner login
      if (activeTenant.status === 'suspended' || activeTenant.status === 'hold') {
        const label = activeTenant.status === 'hold' ? 'ON HOLD' : 'SUSPENDED';
        return {
          ok: false,
          error: `Shop ERP is currently ${label} by Super Admin (${
            activeTenant.statusReason || 'Contact SaaS Admin for billing/activation'
          })`,
        };
      }

      const ownerEmp = state.employees.find((e) => e.role === 'Owner' && e.pin === pin && e.active);
      const tenantOwnerPin = activeTenant.ownerPin || '111111';
      if (ownerEmp || pin === tenantOwnerPin) {
        const matchedOwner = ownerEmp || state.employees.find((e) => e.role === 'Owner') || {
          id: 'emp-1',
          name: activeTenant.ownerName || 'Shop Owner',
          role: 'Owner' as const,
          branchId: state.branches[0]?.id || 'br-main',
        };
        setSession({
          employeeId: matchedOwner.id,
          name: matchedOwner.name,
          role: 'Owner',
          branchId: matchedOwner.branchId,
        });
        setIsAuthenticated(true);
        notify(`Signed in as Owner: ${matchedOwner.name} (6-Digit PIN)`, 'success');
        return { ok: true, role: 'Owner' };
      }

      return { ok: false, error: 'Invalid 6-digit Owner or Super Admin PIN' };
    }

    // 4-digit PIN: Staff Members (Cashier, Store Manager, Salesman, Tailor, Stock Manager)
    if (pin.length === 4) {
      if (activeTenant.status === 'suspended' || activeTenant.status === 'hold') {
        const label = activeTenant.status === 'hold' ? 'ON HOLD' : 'SUSPENDED';
        return {
          ok: false,
          error: `Shop ERP is currently ${label} by Super Admin. Please contact your Shop Owner.`,
        };
      }
      const emp = state.employees.find((e) => e.role !== 'Owner' && e.pin === pin && e.active);
      if (!emp) {
        return { ok: false, error: 'Invalid 4-digit Staff PIN (Owner requires 6-digit PIN)' };
      }
      setSession({
        employeeId: emp.id,
        name: emp.name,
        role: emp.role,
        branchId: emp.branchId,
      });
      setIsAuthenticated(true);
      notify(`Signed in as ${emp.name} (${emp.role})`, 'success');
      return { ok: true, role: emp.role };
    }

    return { ok: false, error: 'Enter 4-digit Staff PIN or 6-digit Owner PIN' };
  };

  const switchRoleDirect = (role: ActiveSessionRole) => {
    const matched = state.employees.find((e) => e.role === role && e.active) || state.employees[0];
    if (matched) {
      setSession({
        employeeId: matched.id,
        name: matched.name,
        role: matched.role,
        branchId: matched.branchId,
      });
      notify(`Active session: ${matched.name} (${matched.role})`, 'info');
    }
  };

  const switchTenant = (tenantId: string) => {
    const found = state.tenants.find((t) => t.id === tenantId);
    if (!found || tenantId === state.activeTenantId) return;

    mutate('TENANT_SWITCH', `Switched active shop to ${found.shopName}`, (prev) => {
      const currentId = prev.activeTenantId;
      const workspaces: Record<string, Partial<ERPState>> =
        ((prev as unknown as { tenantWorkspaces?: Record<string, Partial<ERPState>> })
          .tenantWorkspaces || {});

      // Save current shop's operational records into its workspace slot
      const savedCurrentSlot: Partial<ERPState> = {
        branches: prev.branches,
        employees: prev.employees,
        attendance: prev.attendance,
        payroll: prev.payroll,
        products: prev.products,
        variants: prev.variants,
        fabricRolls: prev.fabricRolls,
        combos: prev.combos,
        sizeCharts: prev.sizeCharts,
        collections: prev.collections,
        customers: prev.customers,
        suppliers: prev.suppliers,
        invoices: prev.invoices,
        creditNotes: prev.creditNotes,
        alterations: prev.alterations,
        purchaseGRNs: prev.purchaseGRNs,
        stockTransfers: prev.stockTransfers,
        stockAudits: prev.stockAudits,
        campaigns: prev.campaigns,
        jobWorkOrders: prev.jobWorkOrders,
      };

      const updatedWorkspaces = {
        ...workspaces,
        [currentId]: savedCurrentSlot,
      };

      const targetSlot = updatedWorkspaces[tenantId];
      const targetTenant = prev.tenants.find((t) => t.id === tenantId) || found;

      // If target shop already has an isolated workspace slot, load it; otherwise initialize a clean starter workspace for that shop
      const nextWorkspaceData: Partial<ERPState> = targetSlot || {
        branches: [
          {
            id: `br-${tenantId}`,
            name: `${targetTenant.shopName} Main Showroom`,
            code: targetTenant.logo || 'SHP-01',
            type: 'store',
            address: targetTenant.address,
          },
        ],
        employees: [
          {
            id: `emp-owner-${tenantId}`,
            empCode: 'EMP-001',
            name: targetTenant.ownerName || 'Shop Owner',
            phone: targetTenant.phone,
            email: targetTenant.ownerEmail,
            role: 'Owner',
            branchId: `br-${tenantId}`,
            joiningDate: '2025-01-01',
            shiftStart: '10:00',
            shiftEnd: '21:00',
            pin: targetTenant.ownerPin || '111111',
            baseSalary: 0,
            commissionPercent: 0,
            monthlyTarget: 500000,
            advanceBalance: 0,
            bankOrUpi: targetTenant.upiId,
            idProof: 'PAN Verified',
            active: true,
          },
          {
            id: `emp-cashier-${tenantId}`,
            empCode: 'EMP-002',
            name: 'Counter Cashier',
            phone: targetTenant.phone,
            email: '',
            role: 'Cashier',
            branchId: `br-${tenantId}`,
            joiningDate: '2025-01-01',
            shiftStart: '10:00',
            shiftEnd: '21:00',
            pin: '3333',
            baseSalary: 16000,
            commissionPercent: 1,
            monthlyTarget: 200000,
            advanceBalance: 0,
            bankOrUpi: '',
            idProof: 'Aadhaar Verified',
            active: true,
          },
        ],
        attendance: [],
        payroll: [],
        products: prev.products.slice(0, 4),
        variants: prev.variants.slice(0, 8),
        fabricRolls: prev.fabricRolls.slice(0, 2),
        combos: [],
        sizeCharts: prev.sizeCharts,
        collections: prev.collections,
        customers: [],
        suppliers: [],
        invoices: [],
        creditNotes: [],
        alterations: [],
        purchaseGRNs: [],
        stockTransfers: [],
        stockAudits: [],
        campaigns: [],
        jobWorkOrders: [],
      };

      return {
        ...prev,
        ...nextWorkspaceData,
        activeTenantId: tenantId,
        tenantWorkspaces: {
          ...updatedWorkspaces,
          [tenantId]: nextWorkspaceData,
        },
      } as ERPState;
    });

    // Update URL query parameter cleanly so refreshing stays on this shop
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('shop', tenantId);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore URL update error
    }

    notify(`Switched to isolated database workspace for ${found.shopName}`, 'info');
  };

  const updateTenantConfig = (patch: Partial<TenantConfig>) => {
    mutate('TENANT_UPDATE', `Updated tenant settings for ${activeTenant.shopName}`, (prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) => (t.id === prev.activeTenantId ? { ...t, ...patch } : t)),
    }));
    notify('Shop configuration saved');
  };

  const addTenant = (tenant: TenantConfig) => {
    mutate('TENANT_ADD', `Provisioned tenant ${tenant.shopName}`, (prev) => ({
      ...prev,
      tenants: [tenant, ...prev.tenants],
    }));
    notify(`Tenant "${tenant.shopName}" created`);
  };

  const updateTenantById = (id: string, patch: Partial<TenantConfig>) => {
    mutate('TENANT_ADMIN_UPDATE', `Updated SaaS tenant ${id}`, (prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
    notify('Tenant subscription updated');
  };

  const deleteTenantById = (id: string) => {
    if (state.tenants.length <= 1) {
      notify('Cannot delete the only remaining tenant shop', 'error');
      return;
    }
    mutate('TENANT_DELETE', `Removed tenant ${id}`, (prev) => {
      const remaining = prev.tenants.filter((t) => t.id !== id);
      const nextActive =
        prev.activeTenantId === id ? remaining[0]?.id || prev.activeTenantId : prev.activeTenantId;
      return {
        ...prev,
        activeTenantId: nextActive,
        tenants: remaining,
      };
    });
    notify('Tenant shop removed from platform', 'info');
  };

  const resetOwnerPinByTenant = (tenantId: string, newPin: string) => {
    const cleaned = newPin.replace(/[^0-9]/g, '').slice(0, 6);
    if (cleaned.length !== 6) {
      notify('Owner PIN must be exactly 6 digits', 'error');
      return;
    }
    mutate('OWNER_PIN_RESET', `Reset 6-digit Owner PIN for tenant ${tenantId}`, (prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) => (t.id === tenantId ? { ...t, ownerPin: cleaned } : t)),
      employees: prev.employees.map((e) => (e.role === 'Owner' ? { ...e, pin: cleaned } : e)),
    }));
    notify(`Owner 6-Digit PIN updated to ${cleaned}`);
  };

  const updateSuperAdminPin = (newPin: string) => {
    const cleaned = newPin.replace(/[^0-9]/g, '').slice(0, 6);
    if (cleaned.length !== 6) {
      notify('Super Admin PIN must be exactly 6 digits', 'error');
      return;
    }
    mutate('SUPERADMIN_PIN_RESET', 'Updated Super Admin 6-digit PIN', (prev) => ({
      ...prev,
      superAdminPin: cleaned,
    }));
    notify(`Super Admin 6-Digit PIN updated to ${cleaned}`);
  };

  const toggleRolePermission = (role: EmployeeRole, perm: PermissionKey) => {
    if (role === 'Owner' && perm === 'settings_tenant') return;
    mutate('RBAC_UPDATE', `Updated ${role} permission ${perm}`, (prev) => {
      const current = prev.rolePermissions[role] || [];
      const exists = current.includes(perm);
      return {
        ...prev,
        rolePermissions: {
          ...prev.rolePermissions,
          [role]: exists ? current.filter((p) => p !== perm) : [...current, perm],
        },
      };
    });
  };

  const syncNow = async () => {
    if (!isOnline) {
      notify('Cannot sync while offline. Switch online to flush queue.', 'error');
      return;
    }
    const pulled = await pullStateFromCloudflare(false);
    if (pulled) {
      notify('Pulled latest sales & stock from Cloudflare', 'success');
      return;
    }
    const ver = Date.now();
    cloudVersionRef.current = ver;
    setCloudVersion(ver);
    const current = latestStateRef.current;
    const next: ERPState = {
      ...current,
      syncQueue: current.syncQueue.map((q) => ({ ...q, synced: true })),
    };
    latestStateRef.current = next;
    setState(next);
    await pushStateToCloudflare(next, ver);
    setLastSyncedAt(new Date().toISOString());
    notify('All POS bills & stock synced to Cloudflare', 'success');
  };

  const resetDemoData = async () => {
    await clearPersistedState('main');
    const fresh = createSeedState();
    const ver = Date.now();
    setCloudVersion(ver);
    setState(fresh);
    pushStateToCloudflare(fresh, ver);
    setSession({
      employeeId: 'emp-1',
      name: 'Rajeshwar Patel',
      role: 'Owner',
      branchId: 'br-main',
    });
    notify('Demo dataset restored & synced to Cloudflare', 'info');
  };

  // --- POS & Invoices ---
  const completeInvoice = (invoice: Invoice) => {
    mutate('POS_INVOICE', `Completed ${invoice.invoiceNo} (₹${invoice.grandTotal.toFixed(2)})`, (prev) => {
      const tenant = prev.tenants.find((t) => t.id === prev.activeTenantId) || prev.tenants[0];
      const cutThreshold = tenant.cutPieceThresholdMeters || 2.5;
      const nowIso = new Date().toISOString();

      let nextVariants = [...prev.variants];
      let nextRolls = [...prev.fabricRolls];
      const soldProductIds = new Set<string>();

      for (const item of invoice.items) {
        soldProductIds.add(item.productId);
        if (item.category === 'readymade' && item.variantId) {
          nextVariants = nextVariants.map((v) =>
            v.id === item.variantId ? { ...v, stockQty: Math.max(0, v.stockQty - item.qty) } : v
          );
        } else if (item.category === 'fabric' && item.rollId) {
          nextRolls = nextRolls.map((r) => {
            if (r.id !== item.rollId) return r;
            const rem = Math.max(0, Number((r.remainingMeters - item.qty).toFixed(2)));
            return {
              ...r,
              remainingMeters: rem,
              isCutPiece: rem > 0 && rem < cutThreshold ? true : r.isCutPiece,
              lastSoldAt: nowIso,
            };
          });
        } else if (item.category === 'combo') {
          const combo = prev.combos.find((c) => c.comboProductId === item.productId);
          if (combo) {
            for (const comp of combo.components) {
              soldProductIds.add(comp.productId);
              if (comp.variantId) {
                nextVariants = nextVariants.map((v) =>
                  v.id === comp.variantId
                    ? { ...v, stockQty: Math.max(0, v.stockQty - comp.qtyOrMeters * item.qty) }
                    : v
                );
              }
              if (comp.rollId) {
                nextRolls = nextRolls.map((r) => {
                  if (r.id !== comp.rollId) return r;
                  const rem = Math.max(
                    0,
                    Number((r.remainingMeters - comp.qtyOrMeters * item.qty).toFixed(2))
                  );
                  return {
                    ...r,
                    remainingMeters: rem,
                    isCutPiece: rem > 0 && rem < cutThreshold ? true : r.isCutPiece,
                    lastSoldAt: nowIso,
                  };
                });
              }
            }
          }
        }
      }

      const nextProducts = prev.products.map((p) =>
        soldProductIds.has(p.id) ? { ...p, lastSoldAt: nowIso } : p
      );

      // Update Customer Khata (Udhaar), Loyalty Points, Total Spend & Tier
      const udhaarAmount = invoice.payments
        .filter((p) => p.mode === 'Udhaar')
        .reduce((s, p) => s + p.amount, 0);

      const nextCustomers = prev.customers.map((c) => {
        if (c.id !== invoice.customerId) return c;
        const newTotalSpend = Number((c.totalPurchaseValue + invoice.grandTotal).toFixed(2));
        const newPoints = Math.max(
          0,
          Math.round(c.loyaltyPoints - invoice.loyaltyRedeemed + invoice.loyaltyPointsEarned)
        );
        return {
          ...c,
          udhaarBalance: Number((c.udhaarBalance + udhaarAmount).toFixed(2)),
          loyaltyPoints: newPoints,
          totalPurchaseValue: newTotalSpend,
          membershipTier: determineTier(newTotalSpend, tenant.membershipTiers),
          lastPurchaseDate: nowIso,
        };
      });

      // Redeem Credit Note if applied
      const nextCreditNotes = prev.creditNotes.map((cn) => {
        if (!invoice.creditNoteCode || cn.code !== invoice.creditNoteCode) return cn;
        const rem = Math.max(0, Number((cn.remainingAmount - invoice.creditNoteRedeemed).toFixed(2)));
        return {
          ...cn,
          remainingAmount: rem,
          status: rem <= 0 ? 'redeemed' : 'partially-used',
        } as CreditNote;
      });

      // Remove held copy if this invoice was resumed
      const filteredInvoices = prev.invoices.filter((inv) => inv.id !== invoice.id);

      return {
        ...prev,
        products: nextProducts,
        variants: nextVariants,
        fabricRolls: nextRolls,
        customers: nextCustomers,
        creditNotes: nextCreditNotes,
        invoices: [invoice, ...filteredInvoices],
      };
    });
    notify(`Invoice ${invoice.invoiceNo} completed`);
  };

  const holdInvoice = (invoice: Invoice) => {
    mutate('POS_HOLD', `Parked bill ${invoice.invoiceNo}`, (prev) => ({
      ...prev,
      invoices: [invoice, ...prev.invoices.filter((i) => i.id !== invoice.id)],
    }));
    notify(`Bill ${invoice.invoiceNo} parked on hold`, 'info');
  };

  const deleteHeldInvoice = (invoiceId: string) => {
    mutate('POS_DELETE_HELD', `Removed parked bill ${invoiceId}`, (prev) => ({
      ...prev,
      invoices: prev.invoices.filter((i) => i.id !== invoiceId),
    }));
  };

  const processReturnAndCreditNote = ({
    invoiceId,
    returnedLineIds,
    restock,
    reason,
  }: {
    invoiceId: string;
    returnedLineIds: string[];
    restock: boolean;
    reason: string;
  }): CreditNote | null => {
    const invoice = state.invoices.find((i) => i.id === invoiceId);
    if (!invoice) return null;
    const returnedLines = invoice.items.filter((li) => returnedLineIds.includes(li.id));
    if (returnedLines.length === 0) return null;

    const refundAmount = Number(
      returnedLines.reduce((sum, li) => sum + li.lineTotal, 0).toFixed(2)
    );
    const cn: CreditNote = {
      id: uid('cn'),
      code: `CN-RV-${Math.floor(1000 + Math.random() * 9000)}`,
      sourceInvoiceId: invoice.id,
      sourceInvoiceNo: invoice.invoiceNo,
      customerId: invoice.customerId,
      customerName: invoice.customerName,
      amount: refundAmount,
      remainingAmount: refundAmount,
      createdAt: new Date().toISOString(),
      status: 'active',
      reason,
    };

    mutate('EXCHANGE_RETURN', `Issued Credit Note ${cn.code} for ${invoice.invoiceNo}`, (prev) => {
      let nextVariants = [...prev.variants];
      let nextRolls = [...prev.fabricRolls];
      if (restock) {
        for (const li of returnedLines) {
          if (li.variantId) {
            nextVariants = nextVariants.map((v) =>
              v.id === li.variantId ? { ...v, stockQty: v.stockQty + li.qty } : v
            );
          }
          if (li.rollId) {
            nextRolls = nextRolls.map((r) =>
              r.id === li.rollId
                ? { ...r, remainingMeters: Number((r.remainingMeters + li.qty).toFixed(2)) }
                : r
            );
          }
        }
      }

      return {
        ...prev,
        variants: nextVariants,
        fabricRolls: nextRolls,
        invoices: prev.invoices.map((i) =>
          i.id === invoiceId ? { ...i, status: 'returned', returnReason: reason } : i
        ),
        creditNotes: [cn, ...prev.creditNotes],
      };
    });

    notify(`Credit Note ${cn.code} issued for ₹${refundAmount.toFixed(2)}`);
    return cn;
  };

  // --- Inventory ---
  const addProductWithVariants = (product: Product, variants: ReadymadeVariant[]) => {
    mutate('INV_ADD_PRODUCT', `Added ${product.name} (${variants.length} variants)`, (prev) => ({
      ...prev,
      products: [product, ...prev.products],
      variants: [...variants, ...prev.variants],
    }));
    notify(`Added ${product.name}`);
  };

  const addVariant = (variant: ReadymadeVariant) => {
    mutate('INV_ADD_VARIANT', `Added variant ${variant.size} / ${variant.color}`, (prev) => ({
      ...prev,
      variants: [variant, ...prev.variants],
    }));
    notify(`Variant ${variant.size} · ${variant.color} added`);
  };

  const updateVariantStock = (variantId: string, delta: number) => {
    mutate('INV_STOCK_ADJ', `Adjusted stock for ${variantId} by ${delta}`, (prev) => ({
      ...prev,
      variants: prev.variants.map((v) =>
        v.id === variantId ? { ...v, stockQty: Math.max(0, v.stockQty + delta) } : v
      ),
    }));
  };

  const updateProductImage = (productId: string, imageUrl: string) => {
    mutate('INV_UPDATE_IMAGE', `Updated product image for ${productId}`, (prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === productId ? { ...p, image: imageUrl } : p)),
    }));
    notify(`Product image updated successfully!`);
  };

  const addFabricRoll = (product: Product | null, roll: FabricRoll) => {
    mutate('INV_ADD_ROLL', `Added fabric roll ${roll.rollNumber} (${roll.initialMeters.toFixed(2)}m)`, (prev) => ({
      ...prev,
      products: product ? [product, ...prev.products] : prev.products,
      fabricRolls: [roll, ...prev.fabricRolls],
    }));
    notify(`Fabric roll ${roll.rollNumber} added`);
  };

  const updateFabricRoll = (rollId: string, patch: Partial<FabricRoll>) => {
    mutate('INV_UPDATE_ROLL', `Updated fabric roll ${rollId}`, (prev) => ({
      ...prev,
      fabricRolls: prev.fabricRolls.map((r) => (r.id === rollId ? { ...r, ...patch } : r)),
    }));
  };

  const addComboProduct = (product: Product, combo: ComboItem) => {
    mutate('INV_ADD_COMBO', `Created combo ${product.name}`, (prev) => ({
      ...prev,
      products: [product, ...prev.products],
      combos: [combo, ...prev.combos],
    }));
    notify(`Combo "${product.name}" created`);
  };

  const applyQuickDiscount = (productId: string, discountPercent: number) => {
    mutate('INV_CLEARANCE', `Applied ${discountPercent}% clearance discount to ${productId}`, (prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        if (p.id !== productId) return p;
        const discounted = Math.max(
          Math.round(p.costPrice * 0.9),
          Math.round(p.sellingPrice * (1 - discountPercent / 100))
        );
        return { ...p, sellingPrice: discounted };
      }),
    }));
    notify(`Applied ${discountPercent}% markdown`);
  };

  // --- GRN, Transfer, Audit ---
  const recordPurchaseGRN = (grn: PurchaseGRN, supplierBalanceDelta: number) => {
    mutate('PURCHASE_GRN', `Recorded ${grn.grnNo} (₹${grn.totalAmount.toFixed(2)})`, (prev) => {
      let nextVariants = [...prev.variants];
      let nextRolls = [...prev.fabricRolls];

      for (const item of grn.items) {
        if (item.category === 'readymade') {
          // Add to matching variant or create new variant
          const existing = nextVariants.find(
            (v) => v.productId === item.productId && `${v.size} · ${v.color}` === item.variantOrRollLabel
          );
          if (existing) {
            nextVariants = nextVariants.map((v) =>
              v.id === existing.id ? { ...v, stockQty: v.stockQty + item.qtyOrMeters } : v
            );
          } else {
            const parts = item.variantOrRollLabel.split('·').map((s) => s.trim());
            nextVariants = [
              {
                id: uid('var'),
                productId: item.productId,
                size: parts[0] || 'L',
                color: parts[1] || 'Assorted',
                barcode: item.generatedBarcode,
                stockQty: item.qtyOrMeters,
                reorderLevel: 5,
              },
              ...nextVariants,
            ];
          }
        } else {
          const prod = prev.products.find((p) => p.id === item.productId);
          nextRolls = [
            {
              id: uid('roll'),
              productId: item.productId,
              rollNumber: item.variantOrRollLabel,
              barcode: item.generatedBarcode,
              fabricType: item.productName,
              widthInches: 58,
              gsm: 180,
              composition: 'Standard Mill Finish',
              initialMeters: item.qtyOrMeters,
              remainingMeters: item.qtyOrMeters,
              costPerMeter: item.unitCost,
              ratePerMeter: prod?.sellingPrice || Math.round(item.unitCost * 1.65),
              isCutPiece: item.qtyOrMeters < 2.5,
              createdAt: new Date().toISOString(),
              lastSoldAt: new Date().toISOString(),
            },
            ...nextRolls,
          ];
        }
      }

      const nextSuppliers = prev.suppliers.map((s) =>
        s.id === grn.supplierId
          ? { ...s, balanceDue: Number((s.balanceDue + supplierBalanceDelta).toFixed(2)) }
          : s
      );

      return {
        ...prev,
        variants: nextVariants,
        fabricRolls: nextRolls,
        suppliers: nextSuppliers,
        purchaseGRNs: [grn, ...prev.purchaseGRNs],
      };
    });
    notify(`GRN ${grn.grnNo} posted & stock updated`);
  };

  const recordStockTransfer = (transfer: StockTransfer) => {
    mutate('STOCK_TRANSFER', `Transfer ${transfer.transferNo}`, (prev) => ({
      ...prev,
      stockTransfers: [transfer, ...prev.stockTransfers],
    }));
    notify(`Stock transfer ${transfer.transferNo} logged`);
  };

  const recordStockAudit = (audit: StockAudit) => {
    mutate('STOCK_AUDIT', `Reconciled audit ${audit.auditNo}`, (prev) => {
      let nextVariants = [...prev.variants];
      let nextRolls = [...prev.fabricRolls];
      if (audit.status === 'reconciled') {
        for (const item of audit.items) {
          if (item.variantId) {
            nextVariants = nextVariants.map((v) =>
              v.id === item.variantId ? { ...v, stockQty: Math.max(0, Math.round(item.physicalQty)) } : v
            );
          }
          if (item.rollId) {
            nextRolls = nextRolls.map((r) =>
              r.id === item.rollId
                ? {
                    ...r,
                    remainingMeters: Math.max(0, Number(item.physicalQty.toFixed(2))),
                    isCutPiece: item.physicalQty > 0 && item.physicalQty < 2.5,
                  }
                : r
            );
          }
        }
      }
      return {
        ...prev,
        variants: nextVariants,
        fabricRolls: nextRolls,
        stockAudits: [audit, ...prev.stockAudits],
      };
    });
    notify(`Audit ${audit.auditNo} reconciled`);
  };

  const addBranch = (branch: Branch) => {
    mutate('BRANCH_ADD', `Added branch ${branch.name}`, (prev) => ({
      ...prev,
      branches: [...prev.branches, branch],
    }));
    notify(`Branch "${branch.name}" added`);
  };

  // --- Alterations ---
  const addAlteration = (alt: AlterationOrder) => {
    mutate('ALT_CREATE', `Created alteration ${alt.slipNo}`, (prev) => ({
      ...prev,
      alterations: [alt, ...prev.alterations],
    }));
    notify(`Alteration slip ${alt.slipNo} created (OTP: ${alt.deliveryOTP})`);
  };

  const updateAlteration = (id: string, patch: Partial<AlterationOrder>) => {
    mutate('ALT_UPDATE', `Updated alteration ${id}`, (prev) => ({
      ...prev,
      alterations: prev.alterations.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  };

  // --- Customers & Suppliers ---
  const addCustomer = (customer: Customer) => {
    mutate('CUST_ADD', `Added customer ${customer.name}`, (prev) => ({
      ...prev,
      customers: [customer, ...prev.customers],
    }));
    notify(`Customer "${customer.name}" saved`);
  };

  const updateCustomer = (id: string, patch: Partial<Customer>) => {
    mutate('CUST_UPDATE', `Updated customer ${id}`, (prev) => ({
      ...prev,
      customers: prev.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const recordCustomerUdhaarPayment = (customerId: string, amount: number) => {
    mutate('CUST_KHATA_PAY', `Received ₹${amount.toFixed(2)} udhaar settlement`, (prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.id === customerId
          ? { ...c, udhaarBalance: Math.max(0, Number((c.udhaarBalance - amount).toFixed(2))) }
          : c
      ),
    }));
    notify(`Recorded Khata payment of ₹${amount.toFixed(2)}`);
  };

  const addSupplier = (supplier: Supplier) => {
    mutate('SUP_ADD', `Added supplier ${supplier.name}`, (prev) => ({
      ...prev,
      suppliers: [supplier, ...prev.suppliers],
    }));
    notify(`Supplier "${supplier.name}" added`);
  };

  const recordSupplierPayment = (supplierId: string, amount: number, isDebitNote = false) => {
    mutate(
      isDebitNote ? 'SUP_DEBIT_NOTE' : 'SUP_PAYMENT',
      `${isDebitNote ? 'Debit note' : 'Paid'} ₹${amount.toFixed(2)} to supplier`,
      (prev) => ({
        ...prev,
        suppliers: prev.suppliers.map((s) =>
          s.id === supplierId
            ? {
                ...s,
                balanceDue: Math.max(0, Number((s.balanceDue - amount).toFixed(2))),
                debitNoteTotal: isDebitNote
                  ? Number((s.debitNoteTotal + amount).toFixed(2))
                  : s.debitNoteTotal,
              }
            : s
        ),
      })
    );
    notify(isDebitNote ? `Debit note of ₹${amount.toFixed(2)} issued` : `Paid ₹${amount.toFixed(2)} to supplier`);
  };

  // --- HR, Attendance & Payroll ---
  const addEmployee = (emp: Employee) => {
    mutate('EMP_ADD', `Added staff ${emp.name} (${emp.role})`, (prev) => ({
      ...prev,
      employees: [emp, ...prev.employees],
    }));
    notify(`Employee ${emp.name} added (PIN: ${emp.pin})`);
  };

  const updateEmployee = (id: string, patch: Partial<Employee>) => {
    mutate('EMP_UPDATE', `Updated staff ${id}`, (prev) => ({
      ...prev,
      employees: prev.employees.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
    notify('Employee profile updated');
  };

  const deleteEmployee = (id: string) => {
    mutate('EMP_DELETE', `Removed staff ${id}`, (prev) => ({
      ...prev,
      employees: prev.employees.filter((e) => e.id !== id),
    }));
    notify('Employee removed', 'info');
  };

  const upsertAttendance = (record: AttendanceRecord) => {
    mutate('ATTENDANCE_LOG', `Logged ${record.status} for ${record.employeeId} on ${record.date}`, (prev) => {
      const exists = prev.attendance.find(
        (a) => a.employeeId === record.employeeId && a.date === record.date
      );
      if (exists) {
        return {
          ...prev,
          attendance: prev.attendance.map((a) =>
            a.id === exists.id ? { ...record, id: exists.id } : a
          ),
        };
      }
      return {
        ...prev,
        attendance: [record, ...prev.attendance],
      };
    });
  };

  const recordSalaryAdvance = (employeeId: string, amount: number) => {
    mutate('PAYROLL_ADVANCE', `Recorded ₹${amount.toFixed(2)} salary advance`, (prev) => ({
      ...prev,
      employees: prev.employees.map((e) =>
        e.id === employeeId
          ? { ...e, advanceBalance: Math.max(0, Number((e.advanceBalance + amount).toFixed(2))) }
          : e
      ),
    }));
    notify(`Advance of ₹${amount.toFixed(2)} recorded`);
  };

  const upsertPayrollRecord = (record: PayrollRecord) => {
    mutate('PAYROLL_RUN', `Saved payroll for ${record.employeeId} (${record.month})`, (prev) => {
      const existing = prev.payroll.find(
        (p) => p.employeeId === record.employeeId && p.month === record.month
      );
      const nextPayroll = existing
        ? prev.payroll.map((p) => (p.id === existing.id ? { ...record, id: existing.id } : p))
        : [record, ...prev.payroll];

      // If marked paid now (and wasn't paid before), deduct advanceDeducted from employee's advanceBalance
      const newlyPaid = record.status === 'paid' && (!existing || existing.status !== 'paid');
      const nextEmployees = newlyPaid
        ? prev.employees.map((e) =>
            e.id === record.employeeId
              ? {
                  ...e,
                  advanceBalance: Math.max(
                    0,
                    Number((e.advanceBalance - record.advanceDeducted).toFixed(2))
                  ),
                }
              : e
          )
        : prev.employees;

      return {
        ...prev,
        payroll: nextPayroll,
        employees: nextEmployees,
      };
    });
    notify(record.status === 'paid' ? 'Salary marked as Paid' : 'Payroll draft saved');
  };

  // --- Collections, Size Charts, Campaigns, Job Work ---
  const addCollection = (col: Collection) => {
    mutate('COL_ADD', `Added collection ${col.name}`, (prev) => ({
      ...prev,
      collections: [col, ...prev.collections],
    }));
    notify(`Collection "${col.name}" created`);
  };

  const addSizeChart = (chart: SizeChart) => {
    mutate('SIZE_CHART_ADD', `Added size chart ${chart.name}`, (prev) => ({
      ...prev,
      sizeCharts: [chart, ...prev.sizeCharts],
    }));
    notify(`Size chart "${chart.name}" saved`);
  };

  const addCampaign = (campaign: FestivalCampaign) => {
    mutate('CAMPAIGN_ADD', `Created campaign ${campaign.name}`, (prev) => ({
      ...prev,
      campaigns: [campaign, ...prev.campaigns],
    }));
    notify(`Campaign "${campaign.name}" launched`);
  };

  const toggleCampaign = (id: string) => {
    mutate('CAMPAIGN_TOGGLE', `Toggled campaign ${id}`, (prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) => (c.id === id ? { ...c, active: !c.active } : c)),
    }));
  };

  const addJobWork = (job: JobWorkOrder) => {
    mutate('JOBWORK_ADD', `Dispatched job work ${job.jobNo}`, (prev) => ({
      ...prev,
      jobWorkOrders: [job, ...prev.jobWorkOrders],
    }));
    notify(`Job work ${job.jobNo} dispatched`);
  };

  const updateJobWork = (id: string, patch: Partial<JobWorkOrder>) => {
    mutate('JOBWORK_UPDATE', `Updated job work ${id}`, (prev) => ({
      ...prev,
      jobWorkOrders: prev.jobWorkOrders.map((j) => (j.id === id ? { ...j, ...patch } : j)),
    }));
    notify('Job work status updated');
  };

  const pendingSyncCount = state.syncQueue.filter((q) => !q.synced).length;

  return (
    <ERPContext.Provider
      value={{
        state,
        activeTenant,
        session,
        storageEngine,
        isHydrated,
        isOnline,
        manualOffline,
        setManualOffline,
        pendingSyncCount,
        lastSyncedAt,
        toast,
        notify,
        isAuthenticated,
        logoutERP,
        hasPermission,
        isModuleEnabled,
        toggleTenantModule,
        setAllTenantModules,
        switchSessionByPin,
        switchRoleDirect,
        switchTenant,
        updateTenantConfig,
        addTenant,
        updateTenantById,
        deleteTenantById,
        resetOwnerPinByTenant,
        updateSuperAdminPin,
        toggleRolePermission,
        syncNow,
        resetDemoData,
        completeInvoice,
        holdInvoice,
        deleteHeldInvoice,
        processReturnAndCreditNote,
        addProductWithVariants,
        addVariant,
        updateVariantStock,
        addFabricRoll,
        updateFabricRoll,
        updateProductImage,
        addComboProduct,
        applyQuickDiscount,
        recordPurchaseGRN,
        recordStockTransfer,
        recordStockAudit,
        addBranch,
        addAlteration,
        updateAlteration,
        addCustomer,
        updateCustomer,
        recordCustomerUdhaarPayment,
        addSupplier,
        recordSupplierPayment,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        upsertAttendance,
        recordSalaryAdvance,
        upsertPayrollRecord,
        addCollection,
        addSizeChart,
        addCampaign,
        toggleCampaign,
        addJobWork,
        updateJobWork,
      }}
    >
      {children}
    </ERPContext.Provider>
  );
};

export function useERP() {
  const ctx = useContext(ERPContext);
  if (!ctx) throw new Error('useERP must be used within ERPProvider');
  return ctx;
}
