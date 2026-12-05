export type PrintFormat = 'thermal-80mm' | 'thermal-58mm' | 'a4';

export type EmployeeRole =
  | 'Owner'
  | 'Store Manager'
  | 'Cashier'
  | 'Salesman'
  | 'Tailor / Master'
  | 'Stock Manager';

export type ActiveSessionRole = EmployeeRole | 'Super Admin';

export type PermissionKey =
  | 'pos_billing'
  | 'view_cost_margin'
  | 'inventory_manage'
  | 'purchase_grn'
  | 'alterations'
  | 'exchanges'
  | 'customers_khata'
  | 'employees_payroll'
  | 'reports_financial'
  | 'settings_tenant'
  | 'super_admin';

export type RolePermissionMatrix = Record<EmployeeRole, PermissionKey[]>;

export interface GstSlab {
  id: string;
  label: string;
  minPrice: number;
  maxPrice: number | null; // null = infinity
  ratePercent: number;
  appliesTo: 'all' | 'readymade' | 'fabric';
}

export interface MembershipTier {
  id: string;
  name: 'Silver' | 'Gold' | 'Platinum';
  minSpend: number;
  pointsMultiplier: number;
  benefits: string;
}

export type ERPModuleKey =
  | 'dashboard'
  | 'storefront'
  | 'pos'
  | 'inventory'
  | 'purchase-grn'
  | 'alterations'
  | 'customers'
  | 'hr'
  | 'reports'
  | 'collections';

export type TenantModuleToggles = Record<ERPModuleKey, boolean>;

export interface TenantConfig {
  id: string;
  shopName: string;
  gstin: string;
  address: string;
  phone: string;
  upiId: string;
  logo: string;
  primaryColor: string;
  defaultPrintFormat: PrintFormat;
  gstSlabs: GstSlab[];
  loyaltyEarnRate: number; // points per Rs. 100
  loyaltyRedeemValue: number; // Rs per 1 point
  membershipTiers: MembershipTier[];
  cutPieceThresholdMeters: number;
  cutPieceDiscountPercent: number;
  invoiceHeader: string;
  invoiceFooter: string;
  invoiceTerms: string;
  // SaaS Super Admin Metadata
  ownerName: string;
  ownerEmail: string;
  ownerPin?: string; // 6-digit Owner PIN
  plan: string;
  billingCycle: 'Monthly' | 'Yearly' | 'One-Time';
  monthlyPrice: number;
  customPlanPrice?: number;
  status: 'active' | 'trial' | 'hold' | 'suspended';
  renewalDate: string;
  activeBranchesCount: number;
  maxStaffLimit?: number;
  enabledModules?: TenantModuleToggles;
  superAdminNotice?: string;
  statusReason?: string;
  storefrontConfig: {
    heroTitle: string;
    heroSubtitle: string;
    bannerImageUrl?: string;
    accentTheme: 'indigo' | 'emerald' | 'amber' | 'rose' | 'violet';
    bannerAnnouncement: string;
    perProductOffers: Record<string, string>;
  };
}

export interface Branch {
  id: string;
  name: string;
  code: string;
  type: 'store' | 'godown';
  address: string;
}

export interface Employee {
  id: string;
  empCode: string;
  name: string;
  phone: string;
  email: string;
  role: EmployeeRole;
  branchId: string;
  joiningDate: string;
  shiftStart: string;
  shiftEnd: string;
  pin: string; // 4-digit Staff PIN
  baseSalary: number;
  commissionPercent: number;
  monthlyTarget: number;
  advanceBalance: number;
  bankOrUpi: string;
  idProof: string;
  address?: string;
  emergencyContact?: string;
  staffImage?: string;
  aadhaarImage?: string;
  active: boolean;
}

export type AttendanceStatus = 'present' | 'late' | 'half-day' | 'leave' | 'absent';

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  checkIn: string;
  checkOut: string;
  notes: string;
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  month: string; // YYYY-MM
  baseSalaryEarned: number;
  commissionEarned: number;
  bonus: number;
  advanceDeducted: number;
  netPayable: number;
  status: 'draft' | 'paid';
  paidDate?: string;
  presentDays: number;
  halfDays: number;
  absentDays: number;
  totalSales: number;
}

export interface Product {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category: 'readymade' | 'fabric' | 'combo';
  unitType: 'PCS' | 'MTR';
  hsnCode: string;
  costPrice: number;
  sellingPrice: number;
  mrp: number;
  secretCode: string;
  supplierId: string;
  branchId: string;
  collectionId: string;
  styleCode: string;
  sizeChartId?: string;
  image?: string;
  createdAt: string;
  lastSoldAt: string;
}

export interface ReadymadeVariant {
  id: string;
  productId: string;
  size: string;
  color: string;
  barcode: string;
  stockQty: number;
  reorderLevel: number;
  measurements?: Record<string, number>;
}

export interface FabricRoll {
  id: string;
  productId: string;
  rollNumber: string;
  barcode: string;
  fabricType: string;
  widthInches: number;
  gsm: number;
  composition: string;
  initialMeters: number;
  remainingMeters: number;
  costPerMeter: number;
  ratePerMeter: number;
  isCutPiece: boolean;
  parentRollId?: string;
  createdAt: string;
  lastSoldAt: string;
}

export interface ComboItem {
  id: string;
  comboProductId: string;
  components: Array<{
    productId: string;
    variantId?: string;
    rollId?: string;
    qtyOrMeters: number;
  }>;
}

export interface SizeChart {
  id: string;
  name: string;
  category: string;
  sizes: Array<{
    sizeLabel: string;
    measurements: Record<string, number>;
  }>;
}

export interface Collection {
  id: string;
  name: string;
  season: string;
  year: number;
  description: string;
  image: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  creditLimit: number;
  udhaarBalance: number;
  loyaltyPoints: number;
  membershipTier: 'Silver' | 'Gold' | 'Platinum';
  dateOfBirth: string;
  preferredSizes: string[];
  preferredColors: string[];
  totalPurchaseValue: number;
  lastPurchaseDate: string;
  referralCode?: string;
  referredBy?: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  gstin: string;
  balanceDue: number;
  performanceScore: number; // 1-100
  city: string;
  debitNoteTotal: number;
}

export interface InvoiceLineItem {
  id: string;
  productId: string;
  variantId?: string;
  rollId?: string;
  name: string;
  sku: string;
  barcode: string;
  category: 'readymade' | 'fabric' | 'combo';
  unitType: 'PCS' | 'MTR';
  sizeOrRollLabel: string;
  qty: number; // integer for PCS, 2-decimal for MTR
  mrp: number;
  unitPrice: number;
  costPrice: number;
  discountPercent: number;
  discountAmount: number;
  gstRate: number;
  gstAmount: number;
  lineTotal: number;
  hsnCode: string;
  isCutPiece?: boolean;
}

export type PaymentMode = 'Cash' | 'UPI' | 'Card' | 'Udhaar' | 'Credit Note';

export interface InvoicePayment {
  mode: PaymentMode;
  amount: number;
  reference?: string;
}

export interface Invoice {
  id: string;
  invoiceNo: string;
  date: string; // ISO string
  branchId: string;
  customerId: string | null; // null = Walk-in Quick Sale
  customerName: string;
  salesmanId: string;
  items: InvoiceLineItem[];
  subtotal: number;
  discountTotal: number;
  gstTotal: number;
  grandTotal: number;
  creditNoteRedeemed: number;
  creditNoteCode?: string;
  loyaltyRedeemed: number;
  loyaltyPointsEarned: number;
  payments: InvoicePayment[];
  status: 'completed' | 'held' | 'returned';
  returnReason?: string;
}

export interface CreditNote {
  id: string;
  code: string;
  sourceInvoiceId: string;
  sourceInvoiceNo: string;
  customerId: string | null;
  customerName: string;
  amount: number;
  remainingAmount: number;
  createdAt: string;
  status: 'active' | 'partially-used' | 'redeemed';
  reason: string;
}

export interface AlterationOrder {
  id: string;
  slipNo: string;
  invoiceId: string;
  invoiceNo: string;
  itemName: string;
  customerName: string;
  customerPhone: string;
  tailorId: string;
  tailorName: string;
  measurementsOrNotes: string;
  photos: string[]; // data URLs
  dueDate: string;
  status: 'pending' | 'in-progress' | 'ready' | 'delivered';
  deliveryOTP: string;
  createdAt: string;
}

export interface PurchaseGRNItem {
  productId: string;
  productName: string;
  category: 'readymade' | 'fabric';
  variantOrRollLabel: string;
  qtyOrMeters: number;
  unitCost: number;
  lineTotal: number;
  generatedBarcode: string;
}

export interface PurchaseGRN {
  id: string;
  grnNo: string;
  supplierId: string;
  branchId: string;
  invoiceRef: string;
  date: string;
  items: PurchaseGRNItem[];
  totalAmount: number;
  generatedBarcodesCount: number;
}

export interface StockTransferItem {
  productId: string;
  itemLabel: string;
  variantId?: string;
  rollId?: string;
  unitType: 'PCS' | 'MTR';
  qtyOrMeters: number;
}

export interface StockTransfer {
  id: string;
  transferNo: string;
  fromBranchId: string;
  toBranchId: string;
  date: string;
  items: StockTransferItem[];
  status: 'in-transit' | 'completed';
}

export interface StockAuditItem {
  itemId: string;
  productId: string;
  variantId?: string;
  rollId?: string;
  itemLabel: string;
  barcode: string;
  unitType: 'PCS' | 'MTR';
  systemQty: number;
  physicalQty: number;
  difference: number;
}

export interface StockAudit {
  id: string;
  auditNo: string;
  branchId: string;
  date: string;
  items: StockAuditItem[];
  status: 'draft' | 'reconciled';
}

export interface FestivalCampaign {
  id: string;
  name: string;
  code: string;
  discountPercent: number;
  minBillAmount: number;
  validFrom: string;
  validTo: string;
  targetTier: 'All' | 'Silver' | 'Gold' | 'Platinum';
  whatsappTemplate: string;
  active: boolean;
}

export interface JobWorkOrder {
  id: string;
  jobNo: string;
  vendorName: string;
  vendorPhone: string;
  workType: 'Embroidery' | 'Block Printing' | 'Dyeing' | 'Stitching';
  rollId: string;
  fabricName: string;
  metersSent: number;
  metersReturned: number;
  expectedDate: string;
  ratePerMeter: number;
  status: 'sent' | 'in-process' | 'returned';
  notes: string;
}

export interface SyncQueueItem {
  id: string;
  timestamp: string;
  action: string;
  summary: string;
  synced: boolean;
}

export interface ERPState {
  activeTenantId: string;
  superAdminPin?: string;
  tenants: TenantConfig[];
  branches: Branch[];
  employees: Employee[];
  attendance: AttendanceRecord[];
  payroll: PayrollRecord[];
  products: Product[];
  variants: ReadymadeVariant[];
  fabricRolls: FabricRoll[];
  combos: ComboItem[];
  sizeCharts: SizeChart[];
  collections: Collection[];
  customers: Customer[];
  suppliers: Supplier[];
  invoices: Invoice[];
  creditNotes: CreditNote[];
  alterations: AlterationOrder[];
  purchaseGRNs: PurchaseGRN[];
  stockTransfers: StockTransfer[];
  stockAudits: StockAudit[];
  campaigns: FestivalCampaign[];
  jobWorkOrders: JobWorkOrder[];
  rolePermissions: RolePermissionMatrix;
  syncQueue: SyncQueueItem[];
}
