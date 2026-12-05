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
  hasPermission: (perm: PermissionKey) => boolean;
  switchSessionByPin: (pin: string) => { ok: boolean; error?: string };
  switchToSuperAdmin: () => void;
  switchRoleDirect: (role: ActiveSessionRole) => void;
  switchTenant: (tenantId: string) => void;
  updateTenantConfig: (patch: Partial<TenantConfig>) => void;
  addTenant: (tenant: TenantConfig) => void;
  updateTenantById: (id: string, patch: Partial<TenantConfig>) => void;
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

  // Hydrate from IndexedDB / localStorage
  useEffect(() => {
    let mounted = true;
    loadPersistedState<ERPState>('main').then(({ data, engine }) => {
      if (!mounted) return;
      if (data && data.tenants && data.products) {
        setState(data);
        setStorageEngine(engine);
      } else {
        setStorageEngine('seed');
      }
      setIsHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist on state change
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
        setState((prev) => ({
          ...prev,
          syncQueue: prev.syncQueue.map((q) => ({ ...q, synced: true })),
        }));
        setLastSyncedAt(new Date().toISOString());
        notify('Offline transactions synced cleanly.', 'info');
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
    setState((prev) => {
      const next = updater(prev);
      const queueEntry = {
        id: uid('sync'),
        timestamp: new Date().toISOString(),
        action,
        summary,
        synced: isOnline,
      };
      if (isOnline) {
        setLastSyncedAt(new Date().toISOString());
      }
      return {
        ...next,
        syncQueue: [queueEntry, ...next.syncQueue].slice(0, 60),
      };
    });
  };

  const hasPermission = (perm: PermissionKey): boolean => {
    if (session.role === 'Super Admin') {
      return true;
    }
    if (perm === 'super_admin') return false;
    const allowed = state.rolePermissions[session.role] || [];
    return allowed.includes(perm);
  };

  const switchSessionByPin = (pin: string): { ok: boolean; error?: string } => {
    if (pin === '9999') {
      setSession({
        employeeId: null,
        name: 'SaaS Super Admin',
        role: 'Super Admin',
        branchId: state.branches[0]?.id || 'br-main',
      });
      notify('Switched session to Super Admin', 'info');
      return { ok: true };
    }
    const emp = state.employees.find((e) => e.pin === pin && e.active);
    if (!emp) {
      return { ok: false, error: 'Invalid or inactive 4-digit Staff PIN' };
    }
    setSession({
      employeeId: emp.id,
      name: emp.name,
      role: emp.role,
      branchId: emp.branchId,
    });
    notify(`Signed in as ${emp.name} (${emp.role})`, 'success');
    return { ok: true };
  };

  const switchToSuperAdmin = () => {
    setSession({
      employeeId: null,
      name: 'SaaS Super Admin',
      role: 'Super Admin',
      branchId: state.branches[0]?.id || 'br-main',
    });
    notify('Switched to Super Admin control panel', 'info');
  };

  const switchRoleDirect = (role: ActiveSessionRole) => {
    if (role === 'Super Admin') {
      switchToSuperAdmin();
      return;
    }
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
    if (!found) return;
    setState((prev) => ({ ...prev, activeTenantId: tenantId }));
    notify(`Workspace switched to ${found.shopName}`, 'info');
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

  const syncNow = () => {
    if (!isOnline) {
      notify('Cannot sync while offline. Switch online to flush queue.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      syncQueue: prev.syncQueue.map((q) => ({ ...q, synced: true })),
    }));
    setLastSyncedAt(new Date().toISOString());
    notify('All queued entries synced');
  };

  const resetDemoData = async () => {
    await clearPersistedState('main');
    const fresh = createSeedState();
    setState(fresh);
    setSession({
      employeeId: 'emp-1',
      name: 'Rajeshwar Patel',
      role: 'Owner',
      branchId: 'br-main',
    });
    notify('Demo dataset restored to initial state', 'info');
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
        hasPermission,
        switchSessionByPin,
        switchToSuperAdmin,
        switchRoleDirect,
        switchTenant,
        updateTenantConfig,
        addTenant,
        updateTenantById,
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
