import React, { useMemo, useState } from 'react';
import {
  Barcode,
  Camera,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Plus,
  Printer,
  Scissors,
  Search,
  ShoppingCart,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import {
  AlterationOrder,
  FabricRoll,
  Invoice,
  InvoiceLineItem,
  InvoicePayment,
  PaymentMode,
  Product,
  ReadymadeVariant,
} from '../../types/erp';
import {
  calculateGstRate,
  formatINR,
  formatMeters,
  generateOTP,
  todayYMD,
  uid,
} from '../../utils/format';
import { InvoicePrintModal } from '../shared/InvoicePrintModal';
import { UpiQrSvg } from '../shared/BarcodeSVG';

export const POSBillingView: React.FC = () => {
  const {
    state,
    activeTenant,
    session,
    completeInvoice,
    holdInvoice,
    deleteHeldInvoice,
    addAlteration,
    addCustomer,
    notify,
  } = useERP();

  const [barcodeInput, setBarcodeInput] = useState('');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [categoryTab, setCategoryTab] = useState<'all' | 'readymade' | 'fabric' | 'combo'>('all');
  const [cart, setCart] = useState<InvoiceLineItem[]>([]);

  // Customer & Salesman
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [selectedSalesmanId, setSelectedSalesmanId] = useState<string>(
    state.employees.find((e) => e.role === 'Salesman')?.id || state.employees[0]?.id || 'emp-4'
  );
  const [showQuickCustomerModal, setShowQuickCustomerModal] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');

  // Discounts, Loyalty & Credit Note
  const [billDiscountPct, setBillDiscountPct] = useState<number>(0);
  const [redeemLoyaltyPts, setRedeemLoyaltyPts] = useState<number>(0);
  const [creditNoteInput, setCreditNoteInput] = useState('');
  const [appliedCreditNote, setAppliedCreditNote] = useState<{ code: string; amount: number } | null>(
    null
  );

  // Payment Mode & Split Payments
  const [paymentMode, setPaymentMode] = useState<PaymentMode | 'Split'>('Cash');
  const [splitCash, setSplitCash] = useState<number>(0);
  const [splitUpi, setSplitUpi] = useState<number>(0);
  const [splitCard, setSplitCard] = useState<number>(0);
  const [splitUdhaar, setSplitUdhaar] = useState<number>(0);

  // Modals
  const [showCameraScanner, setShowCameraScanner] = useState(false);
  const [meterPromptRoll, setMeterPromptRoll] = useState<{
    product: Product;
    roll: FabricRoll;
    meters: string;
  } | null>(null);
  const [printedInvoice, setPrintedInvoice] = useState<Invoice | null>(null);
  const [alterationModalInvoice, setAlterationModalInvoice] = useState<Invoice | null>(null);
  const [altTailorId, setAltTailorId] = useState(
    state.employees.find((e) => e.role === 'Tailor / Master')?.id || 'emp-6'
  );
  const [altNotes, setAltNotes] = useState('Standard sleeve / length hem adjustment');
  const [altDueDate, setAltDueDate] = useState(todayYMD());

  const selectedCustomer = state.customers.find((c) => c.id === selectedCustomerId) || null;
  const salesmen = state.employees.filter(
    (e) => e.active && (e.role === 'Salesman' || e.role === 'Store Manager' || e.role === 'Owner')
  );
  const tailors = state.employees.filter((e) => e.active && e.role === 'Tailor / Master');
  const heldInvoices = state.invoices.filter((i) => i.status === 'held');

  // Recompute line item math
  const computeLine = (
    base: Omit<InvoiceLineItem, 'discountAmount' | 'gstRate' | 'gstAmount' | 'lineTotal'>
  ): InvoiceLineItem => {
    const gross = base.unitPrice * base.qty;
    const discountAmount = Number(((gross * base.discountPercent) / 100).toFixed(2));
    const taxable = Math.max(0, gross - discountAmount);
    const effectiveUnit = base.qty > 0 ? taxable / base.qty : base.unitPrice;
    const gstRate = calculateGstRate(effectiveUnit, base.category, activeTenant.gstSlabs);
    const gstAmount = Number(((taxable * gstRate) / 100).toFixed(2));
    const lineTotal = Number((taxable + gstAmount).toFixed(2));
    return {
      ...base,
      discountAmount,
      gstRate,
      gstAmount,
      lineTotal,
    };
  };

  const addReadymadeVariantToCart = (product: Product, variant: ReadymadeVariant) => {
    if (variant.stockQty <= 0) {
      notify(`Out of stock: ${product.name} (${variant.size} · ${variant.color})`, 'error');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((li) => li.variantId === variant.id);
      if (existing) {
        if (existing.qty + 1 > variant.stockQty) {
          notify(`Only ${variant.stockQty} PCS available in stock`, 'error');
          return prev;
        }
        return prev.map((li) =>
          li.variantId === variant.id ? computeLine({ ...li, qty: li.qty + 1 }) : li
        );
      }
      const line = computeLine({
        id: uid('li'),
        productId: product.id,
        variantId: variant.id,
        name: product.name,
        sku: product.sku,
        barcode: variant.barcode,
        category: 'readymade',
        unitType: 'PCS',
        sizeOrRollLabel: `${variant.size} · ${variant.color}`,
        qty: 1,
        mrp: product.mrp,
        unitPrice: product.sellingPrice,
        costPrice: product.costPrice,
        discountPercent: billDiscountPct,
        hsnCode: product.hsnCode,
      });
      return [...prev, line];
    });
  };

  const addFabricRollToCart = (product: Product, roll: FabricRoll, metersCut: number) => {
    const m = Number(metersCut.toFixed(2));
    if (m <= 0 || m > roll.remainingMeters) {
      notify(`Enter valid length up to ${roll.remainingMeters.toFixed(2)}m`, 'error');
      return;
    }
    const autoDiscount = roll.isCutPiece ? activeTenant.cutPieceDiscountPercent : billDiscountPct;
    setCart((prev) => {
      const existing = prev.find((li) => li.rollId === roll.id);
      if (existing) {
        const nextM = Number((existing.qty + m).toFixed(2));
        if (nextM > roll.remainingMeters) {
          notify(`Cannot exceed roll balance (${roll.remainingMeters.toFixed(2)}m)`, 'error');
          return prev;
        }
        return prev.map((li) => (li.rollId === roll.id ? computeLine({ ...li, qty: nextM }) : li));
      }
      const line = computeLine({
        id: uid('li'),
        productId: product.id,
        rollId: roll.id,
        name: product.name,
        sku: product.sku,
        barcode: roll.barcode,
        category: 'fabric',
        unitType: 'MTR',
        sizeOrRollLabel: `${roll.rollNumber} (${roll.widthInches}")`,
        qty: m,
        mrp: product.mrp,
        unitPrice: roll.ratePerMeter,
        costPrice: roll.costPerMeter,
        discountPercent: autoDiscount,
        hsnCode: product.hsnCode,
        isCutPiece: roll.isCutPiece,
      });
      return [...prev, line];
    });
  };

  const addComboToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((li) => li.productId === product.id && li.category === 'combo');
      if (existing) {
        return prev.map((li) =>
          li.id === existing.id ? computeLine({ ...li, qty: li.qty + 1 }) : li
        );
      }
      const line = computeLine({
        id: uid('li'),
        productId: product.id,
        name: product.name,
        sku: product.sku,
        barcode: product.barcode,
        category: 'combo',
        unitType: 'PCS',
        sizeOrRollLabel: 'Combo Pack (Suiting + Shirt)',
        qty: 1,
        mrp: product.mrp,
        unitPrice: product.sellingPrice,
        costPrice: product.costPrice,
        discountPercent: billDiscountPct,
        hsnCode: product.hsnCode,
      });
      return [...prev, line];
    });
  };

  // Barcode scan handler
  const handleBarcodeLookup = (code: string) => {
    const clean = code.trim();
    if (!clean) return;

    const variant = state.variants.find(
      (v) => v.barcode.toLowerCase() === clean.toLowerCase()
    );
    if (variant) {
      const product = state.products.find((p) => p.id === variant.productId);
      if (product) {
        addReadymadeVariantToCart(product, variant);
        setBarcodeInput('');
        return;
      }
    }

    const roll = state.fabricRolls.find(
      (r) =>
        r.barcode.toLowerCase() === clean.toLowerCase() ||
        r.rollNumber.toLowerCase() === clean.toLowerCase()
    );
    if (roll) {
      const product = state.products.find((p) => p.id === roll.productId);
      if (product) {
        setMeterPromptRoll({
          product,
          roll,
          meters: roll.isCutPiece ? roll.remainingMeters.toFixed(2) : '2.25',
        });
        setBarcodeInput('');
        return;
      }
    }

    const prod = state.products.find(
      (p) =>
        p.barcode.toLowerCase() === clean.toLowerCase() ||
        p.sku.toLowerCase() === clean.toLowerCase()
    );
    if (prod) {
      if (prod.category === 'combo') {
        addComboToCart(prod);
        setBarcodeInput('');
        return;
      }
      if (prod.category === 'readymade') {
        const firstVar = state.variants.find((v) => v.productId === prod.id && v.stockQty > 0);
        if (firstVar) {
          addReadymadeVariantToCart(prod, firstVar);
          setBarcodeInput('');
          return;
        }
      }
      if (prod.category === 'fabric') {
        const firstRoll = state.fabricRolls.find(
          (r) => r.productId === prod.id && r.remainingMeters > 0
        );
        if (firstRoll) {
          setMeterPromptRoll({ product: prod, roll: firstRoll, meters: '2.50' });
          setBarcodeInput('');
          return;
        }
      }
    }

    notify(`No item found for barcode / SKU "${clean}"`, 'error');
  };

  // Cart totals
  const totals = useMemo(() => {
    const subtotal = Number(
      cart.reduce((s, li) => s + (li.unitPrice * li.qty - li.discountAmount), 0).toFixed(2)
    );
    const discountTotal = Number(cart.reduce((s, li) => s + li.discountAmount, 0).toFixed(2));
    const gstTotal = Number(cart.reduce((s, li) => s + li.gstAmount, 0).toFixed(2));
    const grossWithGst = Number((subtotal + gstTotal).toFixed(2));

    const maxLoyaltyValue = selectedCustomer
      ? Math.min(
          selectedCustomer.loyaltyPoints * activeTenant.loyaltyRedeemValue,
          Math.floor(grossWithGst * 0.5)
        )
      : 0;
    const loyaltyRedeemed = Math.min(redeemLoyaltyPts, maxLoyaltyValue);
    const creditNoteRedeemed = appliedCreditNote
      ? Math.min(appliedCreditNote.amount, Math.max(0, grossWithGst - loyaltyRedeemed))
      : 0;

    const grandTotal = Number(
      Math.max(0, grossWithGst - loyaltyRedeemed - creditNoteRedeemed).toFixed(2)
    );

    const tierObj = activeTenant.membershipTiers.find(
      (t) => t.name === (selectedCustomer?.membershipTier || 'Silver')
    );
    const multiplier = tierObj?.pointsMultiplier || 1;
    const loyaltyPointsEarned = selectedCustomer
      ? Math.floor((grandTotal / 100) * activeTenant.loyaltyEarnRate * multiplier)
      : 0;

    return {
      subtotal,
      discountTotal,
      gstTotal,
      loyaltyRedeemed,
      creditNoteRedeemed,
      grandTotal,
      loyaltyPointsEarned,
    };
  }, [cart, selectedCustomer, redeemLoyaltyPts, appliedCreditNote, activeTenant]);

  const handleApplyCreditNote = () => {
    const clean = creditNoteInput.trim().toUpperCase();
    if (!clean) return;
    const found = state.creditNotes.find(
      (cn) => cn.code.toUpperCase() === clean && cn.remainingAmount > 0
    );
    if (!found) {
      notify('Invalid or already redeemed Credit Note code', 'error');
      return;
    }
    setAppliedCreditNote({ code: found.code, amount: found.remainingAmount });
    notify(`Applied ${found.code} (${formatINR(found.remainingAmount)} available)`);
  };

  const handleCompleteSale = (openAlterationAfter = false) => {
    if (cart.length === 0) {
      notify('Add at least one Readymade or Fabric item to bill', 'error');
      return;
    }

    let payments: InvoicePayment[] = [];
    if (paymentMode === 'Split') {
      const sumSplit = Number((splitCash + splitUpi + splitCard + splitUdhaar).toFixed(2));
      if (Math.abs(sumSplit - totals.grandTotal) > 0.5) {
        notify(
          `Split total (${formatINR(sumSplit)}) must match Grand Total (${formatINR(totals.grandTotal)})`,
          'error'
        );
        return;
      }
      if (splitUdhaar > 0 && !selectedCustomer) {
        notify('Select a customer to record Udhaar (Khata credit)', 'error');
        return;
      }
      if (splitCash > 0) payments.push({ mode: 'Cash', amount: splitCash });
      if (splitUpi > 0) payments.push({ mode: 'UPI', amount: splitUpi, reference: 'UPI-QR' });
      if (splitCard > 0) payments.push({ mode: 'Card', amount: splitCard });
      if (splitUdhaar > 0) payments.push({ mode: 'Udhaar', amount: splitUdhaar });
    } else {
      if (paymentMode === 'Udhaar' && !selectedCustomer) {
        notify('Select a customer for Udhaar credit billing (not allowed for Walk-in)', 'error');
        return;
      }
      if (
        paymentMode === 'Udhaar' &&
        selectedCustomer &&
        selectedCustomer.udhaarBalance + totals.grandTotal > selectedCustomer.creditLimit
      ) {
        notify(
          `Exceeds customer credit limit of ${formatINR(selectedCustomer.creditLimit)}`,
          'error'
        );
        return;
      }
      payments = [{ mode: paymentMode, amount: totals.grandTotal }];
    }

    const invoice: Invoice = {
      id: uid('inv'),
      invoiceNo: `${activeTenant.logo}-${new Date().getFullYear()}-${1043 + state.invoices.length}`,
      date: new Date().toISOString(),
      branchId: session.branchId,
      customerId: selectedCustomer ? selectedCustomer.id : null,
      customerName: selectedCustomer ? selectedCustomer.name : 'Walk-in Customer',
      salesmanId: selectedSalesmanId,
      items: cart,
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      gstTotal: totals.gstTotal,
      grandTotal: totals.grandTotal,
      creditNoteRedeemed: totals.creditNoteRedeemed,
      creditNoteCode: appliedCreditNote?.code,
      loyaltyRedeemed: totals.loyaltyRedeemed,
      loyaltyPointsEarned: totals.loyaltyPointsEarned,
      payments,
      status: 'completed',
    };

    completeInvoice(invoice);
    setCart([]);
    setAppliedCreditNote(null);
    setCreditNoteInput('');
    setRedeemLoyaltyPts(0);

    if (openAlterationAfter) {
      setAlterationModalInvoice(invoice);
    } else {
      setPrintedInvoice(invoice);
    }
  };

  const handleParkBill = () => {
    if (cart.length === 0) return;
    const held: Invoice = {
      id: uid('held'),
      invoiceNo: `HOLD-${100 + heldInvoices.length + 1}`,
      date: new Date().toISOString(),
      branchId: session.branchId,
      customerId: selectedCustomer ? selectedCustomer.id : null,
      customerName: selectedCustomer ? selectedCustomer.name : 'Walk-in Customer',
      salesmanId: selectedSalesmanId,
      items: cart,
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      gstTotal: totals.gstTotal,
      grandTotal: totals.grandTotal,
      creditNoteRedeemed: 0,
      loyaltyRedeemed: 0,
      loyaltyPointsEarned: 0,
      payments: [],
      status: 'held',
    };
    holdInvoice(held);
    setCart([]);
  };

  const handleResumeBill = (held: Invoice) => {
    setCart(held.items);
    setSelectedCustomerId(held.customerId || '');
    setSelectedSalesmanId(held.salesmanId);
    deleteHeldInvoice(held.id);
    notify(`Resumed parked bill ${held.invoiceNo}`, 'info');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start text-slate-900 dark:text-slate-100">
      {/* LEFT 7 COLS: Barcode Scanner + Dual Catalog */}
      <div className="xl:col-span-7 space-y-4">
        {/* Fast Barcode Bar */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleBarcodeLookup(barcodeInput);
              }}
              className="flex-1 flex gap-2"
            >
              <div className="relative flex-1">
                <Barcode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  placeholder="Scan or type Barcode / Roll No / SKU (e.g. 890101010011 or THN-WS-101)..."
                  className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:border-slate-900 dark:focus:border-slate-300 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                Add Item
              </button>
            </form>

            <button
              type="button"
              onClick={() => setShowCameraScanner(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Camera Scan</span>
            </button>
          </div>

          {/* Parked / Held Bills Bar */}
          {heldInvoices.length > 0 && (
            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2 flex-wrap">
              <span className="text-xs font-medium text-amber-700">Parked Bills:</span>
              {heldInvoices.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => handleResumeBill(h)}
                  className="inline-flex items-center gap-1.5 rounded border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  <PlayCircle className="w-3.5 h-3.5" />
                  <span>
                    {h.invoiceNo} · {h.customerName} ({formatINR(h.grandTotal)})
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product & Roll Selector Grid */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
            <div className="flex items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-800 p-1">
              {(
                [
                  { id: 'all', label: 'All Items' },
                  { id: 'readymade', label: 'Readymade (PCS)' },
                  { id: 'fabric', label: 'Fabric Rolls (MTR)' },
                  { id: 'combo', label: 'Combos' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryTab(tab.id)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    categoryTab === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Filter by article, color, roll..."
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-8 pr-2.5 py-1.5 text-xs text-slate-900 dark:text-white focus:border-slate-900 dark:focus:border-slate-300 focus:outline-none"
              />
            </div>
          </div>

          <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[540px] overflow-y-auto">
            {/* Readymade Variants */}
            {(categoryTab === 'all' || categoryTab === 'readymade') &&
              state.products
                .filter((p) => p.category === 'readymade')
                .filter(
                  (p) =>
                    !catalogSearch ||
                    p.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
                    p.sku.toLowerCase().includes(catalogSearch.toLowerCase())
                )
                .map((product) => {
                  const pVars = state.variants.filter((v) => v.productId === product.id);
                  const gstRate = calculateGstRate(
                    product.sellingPrice,
                    'readymade',
                    activeTenant.gstSlabs
                  );
                  return (
                    <div
                      key={product.id}
                      className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-slate-900">{product.name}</p>
                            <p className="text-[11px] text-slate-500 font-mono">
                              {product.sku} · HSN {product.hsnCode} · GST {gstRate}%
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="text-right font-mono">
                              <p className="text-xs font-bold text-slate-900">
                                {formatINR(product.sellingPrice)}
                              </p>
                              <p className="text-[10px] text-slate-400 line-through">
                                MRP {formatINR(product.mrp)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const firstVar = pVars.find((v) => v.stockQty > 0) || pVars[0];
                                if (firstVar) addReadymadeVariantToCart(product, firstVar);
                              }}
                              className="h-7 w-7 rounded-md bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-600 flex items-center justify-center font-bold text-xs transition shadow-2xs cursor-pointer"
                              title="Quick +1"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {pVars.map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              disabled={v.stockQty <= 0}
                              onClick={() => addReadymadeVariantToCart(product, v)}
                              className={`rounded border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                                v.stockQty <= 0
                                  ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                                  : v.stockQty <= v.reorderLevel
                                  ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-900 hover:text-white'
                              }`}
                            >
                              {v.size} · {v.color} ({v.stockQty})
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}

            {/* Fabric Rolls (Per-Meter with 2-decimal precision) */}
            {(categoryTab === 'all' || categoryTab === 'fabric') &&
              state.fabricRolls
                .filter(
                  (r) =>
                    !catalogSearch ||
                    r.fabricType.toLowerCase().includes(catalogSearch.toLowerCase()) ||
                    r.rollNumber.toLowerCase().includes(catalogSearch.toLowerCase())
                )
                .map((roll) => {
                  const product = state.products.find((p) => p.id === roll.productId);
                  if (!product) return null;
                  return (
                    <div
                      key={roll.id}
                      className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex flex-col justify-between"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-slate-900">{roll.fabricType}</p>
                          <p className="text-[11px] text-slate-500 font-mono">
                            Roll {roll.rollNumber} · {roll.widthInches}&quot; · {roll.gsm} GSM
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Balance:{' '}
                            <span className="font-mono font-semibold text-slate-900">
                              {formatMeters(roll.remainingMeters)}
                            </span>
                            {roll.isCutPiece
                              ? ` · Cut-Piece (-${activeTenant.cutPieceDiscountPercent}%)`
                              : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-right font-mono">
                            <p className="text-xs font-bold text-slate-900">
                              {formatINR(roll.ratePerMeter)}/m
                            </p>
                            <p className="text-[10px] text-slate-500">GST 5%</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => addFabricRollToCart(product, roll, 1.0)}
                            className="h-7 w-7 rounded-md bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-600 flex items-center justify-center font-bold text-xs transition shadow-2xs cursor-pointer"
                            title="Quick +1m"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                        {[1.25, 2.25, 3.25].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            disabled={roll.remainingMeters < preset}
                            onClick={() => addFabricRollToCart(product, roll, preset)}
                            className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-mono text-slate-800 hover:bg-slate-900 hover:text-white disabled:opacity-40 cursor-pointer"
                          >
                            +{preset.toFixed(2)}m
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            setMeterPromptRoll({
                              product,
                              roll,
                              meters: roll.isCutPiece
                                ? roll.remainingMeters.toFixed(2)
                                : '1.60',
                            })
                          }
                          className="rounded border border-slate-900 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-800 cursor-pointer"
                        >
                          Custom m
                        </button>
                      </div>
                    </div>
                  );
                })}

            {/* Combos */}
            {(categoryTab === 'all' || categoryTab === 'combo') &&
              state.products
                .filter((p) => p.category === 'combo')
                .map((comboProd) => (
                  <div
                    key={comboProd.id}
                    className="rounded-md border border-slate-200 p-3 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{comboProd.name}</p>
                      <p className="text-[11px] text-slate-500">
                        Auto-deducts 3.15m Suiting + 1 Formal Shirt
                      </p>
                      <p className="mt-1 font-mono text-xs font-bold text-slate-900">
                        {formatINR(comboProd.sellingPrice)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => addComboToCart(comboProd)}
                      className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
                    >
                      + Add Combo
                    </button>
                  </div>
                ))}
          </div>
        </div>
      </div>

      {/* RIGHT 5 COLS: Hybrid Cart & Checkout */}
      <div className="xl:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col">
        {/* Customer & Salesman Header */}
        <div className="border-b border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/60 dark:bg-slate-800/40">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-slate-700" />
              <span>Hybrid Billing Counter ({cart.length} lines)</span>
            </h2>
            <button
              type="button"
              onClick={handleParkBill}
              disabled={cart.length === 0}
              className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <PauseCircle className="w-3.5 h-3.5" />
              <span>Hold Bill</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Customer (or Walk-in Quick Sale)
              </label>
              <div className="flex gap-1.5">
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                >
                  <option value="">Walk-in Quick Sale</option>
                  {state.customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.membershipTier} · {c.loyaltyPoints} pts)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowQuickCustomerModal(true)}
                  className="rounded-md border border-slate-300 bg-white px-2 text-slate-700 hover:bg-slate-100 cursor-pointer"
                  title="Quick Add Customer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Salesman (Synced for Commission)
              </label>
              <select
                value={selectedSalesmanId}
                onChange={(e) => setSelectedSalesmanId(e.target.value)}
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
              >
                {salesmen.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.commissionPercent}% comm.)
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Cart Lines */}
        <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
          {cart.length === 0 ? (
            <div className="py-12 px-4 text-center">
              <p className="text-xs text-slate-500">
                Cart is empty. Scan a barcode or click any Readymade size / Fabric roll length on the left.
              </p>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.id} className="p-3 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900 truncate">{item.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {item.sizeOrRollLabel} · {formatINR(item.unitPrice)}/{item.unitType} · GST{' '}
                    {item.gstRate}%
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step={item.unitType === 'MTR' ? '0.05' : '1'}
                    min={item.unitType === 'MTR' ? '0.10' : '1'}
                    value={item.qty}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (Number.isNaN(val) || val <= 0) return;
                      const formattedQty =
                        item.unitType === 'MTR' ? Number(val.toFixed(2)) : Math.round(val);
                      setCart((prev) =>
                        prev.map((li) =>
                          li.id === item.id ? computeLine({ ...li, qty: formattedQty }) : li
                        )
                      );
                    }}
                    className="w-16 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-1.5 py-1 text-right font-mono text-xs text-slate-900 dark:text-white"
                  />
                  <span className="text-[11px] font-mono text-slate-500 w-7">{item.unitType}</span>
                </div>

                <div className="text-right font-mono w-20">
                  <p className="font-semibold text-slate-900">{formatINR(item.lineTotal)}</p>
                  {item.discountPercent > 0 && (
                    <p className="text-[10px] text-emerald-700">-{item.discountPercent}%</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setCart((prev) => prev.filter((li) => li.id !== item.id))}
                  className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Discount, Loyalty & Credit Note Controls */}
        <div className="border-t border-slate-200 p-4 space-y-3 bg-slate-50/40 text-xs">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] text-slate-600 mb-1">Bill Discount %</label>
              <input
                type="number"
                min={0}
                max={50}
                value={billDiscountPct}
                onChange={(e) => {
                  const pct = Math.max(0, Math.min(50, Number(e.target.value) || 0));
                  setBillDiscountPct(pct);
                  setCart((prev) =>
                    prev.map((li) => computeLine({ ...li, discountPercent: pct }))
                  );
                }}
                className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 font-mono text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-600 mb-1">
                Redeem Loyalty ({selectedCustomer?.loyaltyPoints || 0} pts)
              </label>
              <input
                type="number"
                min={0}
                max={selectedCustomer?.loyaltyPoints || 0}
                disabled={!selectedCustomer}
                value={redeemLoyaltyPts}
                onChange={(e) => setRedeemLoyaltyPts(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 font-mono text-xs disabled:bg-slate-100 dark:disabled:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-600 mb-1">Credit Note Code</label>
              <div className="flex gap-1">
                <input
                  type="text"
                  value={creditNoteInput}
                  onChange={(e) => setCreditNoteInput(e.target.value)}
                  placeholder="CN-RV-8821"
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 font-mono text-xs text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleApplyCreditNote}
                  className="rounded bg-slate-800 px-2 text-[11px] text-white hover:bg-slate-700 cursor-pointer"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>

          {/* Summary Breakdown */}
          <div className="pt-2 border-t border-slate-200 space-y-1">
            <div className="flex justify-between text-slate-600">
              <span>Taxable Value</span>
              <span className="font-mono">{formatINR(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Slab GST (5% &amp; 12%)</span>
              <span className="font-mono">{formatINR(totals.gstTotal)}</span>
            </div>
            {totals.loyaltyRedeemed > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Loyalty Redeemed</span>
                <span className="font-mono">-{formatINR(totals.loyaltyRedeemed)}</span>
              </div>
            )}
            {totals.creditNoteRedeemed > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Credit Note ({appliedCreditNote?.code})</span>
                <span className="font-mono">-{formatINR(totals.creditNoteRedeemed)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-slate-300 text-base font-bold text-slate-900">
              <span>Net Payable</span>
              <span className="font-mono">{formatINR(totals.grandTotal)}</span>
            </div>
          </div>

          {/* Payment Modes */}
          <div className="pt-2">
            <label className="block text-[11px] font-medium text-slate-600 mb-1.5">
              Payment Mode
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {(['Cash', 'UPI', 'Card', 'Udhaar', 'Split'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setPaymentMode(m);
                    if (m === 'Split') {
                      const half = Number((totals.grandTotal / 2).toFixed(2));
                      setSplitCash(half);
                      setSplitUpi(Number((totals.grandTotal - half).toFixed(2)));
                      setSplitCard(0);
                      setSplitUdhaar(0);
                    }
                  }}
                  className={`py-1.5 rounded border text-xs font-medium transition-colors cursor-pointer ${
                    paymentMode === m
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic UPI QR Preview */}
          {paymentMode === 'UPI' && totals.grandTotal > 0 && (
            <div className="rounded-md border border-slate-200 bg-white p-3 flex items-center gap-3">
              <UpiQrSvg
                upiUri={`upi://pay?pa=${activeTenant.upiId}&pn=${encodeURIComponent(
                  activeTenant.shopName
                )}&am=${totals.grandTotal.toFixed(2)}&cu=INR`}
                size={84}
              />
              <div>
                <p className="text-xs font-semibold text-slate-900">Dynamic UPI QR Ready</p>
                <p className="font-mono text-xs text-slate-600">{activeTenant.upiId}</p>
                <p className="font-mono text-xs font-bold text-emerald-700 mt-0.5">
                  Amount: {formatINR(totals.grandTotal)}
                </p>
              </div>
            </div>
          )}

          {/* Split Payment Inputs */}
          {paymentMode === 'Split' && (
            <div className="grid grid-cols-2 gap-2 rounded-md border border-slate-200 bg-white p-2.5">
              <div>
                <label className="block text-[10px] text-slate-500">Cash (₹)</label>
                <input
                  type="number"
                  value={splitCash}
                  onChange={(e) => setSplitCash(Number(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2 py-1 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500">UPI (₹)</label>
                <input
                  type="number"
                  value={splitUpi}
                  onChange={(e) => setSplitUpi(Number(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2 py-1 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500">Card (₹)</label>
                <input
                  type="number"
                  value={splitCard}
                  onChange={(e) => setSplitCard(Number(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2 py-1 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500">Udhaar Khata (₹)</label>
                <input
                  type="number"
                  value={splitUdhaar}
                  onChange={(e) => setSplitUdhaar(Number(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2 py-1 font-mono text-xs"
                />
              </div>
            </div>
          )}

          {/* Checkout Buttons */}
          <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleCompleteSale(false)}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Complete &amp; Print Bill</span>
            </button>
            <button
              type="button"
              onClick={() => handleCompleteSale(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-900 bg-white px-4 py-2.5 text-xs font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>Bill + Alteration Slip</span>
            </button>
          </div>
        </div>
      </div>

      {/* Custom Decimal Meter Prompt Modal */}
      {meterPromptRoll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-5 shadow-xl">
            <h3 className="text-sm font-semibold text-slate-900">
              Cut Fabric Length · {meterPromptRoll.roll.rollNumber}
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              {meterPromptRoll.roll.fabricType} · Remaining:{' '}
              <span className="font-mono font-semibold">
                {formatMeters(meterPromptRoll.roll.remainingMeters)}
              </span>
            </p>
            <div className="mt-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Meters to Cut (2-Decimal Precision)
              </label>
              <input
                type="number"
                step="0.05"
                min="0.10"
                max={meterPromptRoll.roll.remainingMeters}
                value={meterPromptRoll.meters}
                onChange={(e) =>
                  setMeterPromptRoll({ ...meterPromptRoll, meters: e.target.value })
                }
                className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMeterPromptRoll(null)}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  addFabricRollToCart(
                    meterPromptRoll.product,
                    meterPromptRoll.roll,
                    parseFloat(meterPromptRoll.meters) || 0
                  );
                  setMeterPromptRoll(null);
                }}
                className="rounded-md bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
              >
                Add to Bill
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Simulated Camera Barcode Scanner Modal */}
      {showCameraScanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Camera Barcode Scanner</h3>
              <button
                type="button"
                onClick={() => setShowCameraScanner(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-3 rounded-md bg-slate-900 p-4 text-center text-white">
              <p className="text-xs text-slate-300">Optical Laser Reticle Active — Tap any tag below to simulate instant scan</p>
              <div className="my-3 h-0.5 bg-red-500 w-3/4 mx-auto" />
            </div>
            <div className="mt-3 space-y-1.5 max-h-56 overflow-y-auto">
              {state.variants.slice(0, 4).map((v) => {
                const p = state.products.find((pr) => pr.id === v.productId);
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      handleBarcodeLookup(v.barcode);
                      setShowCameraScanner(false);
                    }}
                    className="w-full text-left rounded border border-slate-200 px-3 py-2 text-xs hover:bg-slate-50 flex justify-between items-center cursor-pointer"
                  >
                    <span>
                      {p?.name} ({v.size} · {v.color})
                    </span>
                    <span className="font-mono text-slate-600">{v.barcode}</span>
                  </button>
                );
              })}
              {state.fabricRolls.slice(0, 3).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    handleBarcodeLookup(r.barcode);
                    setShowCameraScanner(false);
                  }}
                  className="w-full text-left rounded border border-slate-200 px-3 py-2 text-xs hover:bg-slate-50 flex justify-between items-center cursor-pointer"
                >
                  <span>
                    {r.fabricType} ({r.rollNumber})
                  </span>
                  <span className="font-mono text-slate-600">{r.barcode}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Quick Customer Modal */}
      {showQuickCustomerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-5 shadow-xl">
            <h3 className="text-sm font-semibold text-slate-900">Quick Add Customer</h3>
            <div className="mt-3 space-y-2.5 text-xs">
              <div>
                <label className="block text-slate-600 mb-1">Full Name</label>
                <input
                  type="text"
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  placeholder="Aarav Mehta"
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">WhatsApp Mobile Number</label>
                <input
                  type="text"
                  value={newCustomerPhone}
                  onChange={(e) => setNewCustomerPhone(e.target.value)}
                  placeholder="9825012345"
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowQuickCustomerModal(false)}
                className="rounded border border-slate-300 px-3 py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!newCustomerName.trim() || !newCustomerPhone.trim()) return;
                  const id = uid('cust');
                  addCustomer({
                    id,
                    name: newCustomerName.trim(),
                    phone: newCustomerPhone.trim(),
                    email: '',
                    creditLimit: 15000,
                    udhaarBalance: 0,
                    loyaltyPoints: 50,
                    membershipTier: 'Silver',
                    dateOfBirth: '1995-06-15',
                    preferredSizes: ['L'],
                    preferredColors: ['Ivory'],
                    totalPurchaseValue: 0,
                    lastPurchaseDate: new Date().toISOString(),
                  });
                  setSelectedCustomerId(id);
                  setNewCustomerName('');
                  setNewCustomerPhone('');
                  setShowQuickCustomerModal(false);
                }}
                className="rounded bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white cursor-pointer"
              >
                Save &amp; Select
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Post-Bill Alteration Quick Link Modal */}
      {alterationModalInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center gap-2 text-emerald-700 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span>Invoice {alterationModalInvoice.invoiceNo} Saved — Create Tailor Slip</span>
            </div>
            <div className="mt-3 space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 mb-1">Assign Tailor / Master</label>
                <select
                  value={altTailorId}
                  onChange={(e) => setAltTailorId(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                >
                  {tailors.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Measurements &amp; Stitching Notes</label>
                <textarea
                  rows={2}
                  value={altNotes}
                  onChange={(e) => setAltNotes(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Delivery Due Date</label>
                <input
                  type="date"
                  value={altDueDate}
                  onChange={(e) => setAltDueDate(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const inv = alterationModalInvoice;
                  setAlterationModalInvoice(null);
                  setPrintedInvoice(inv);
                }}
                className="rounded border border-slate-300 px-3 py-1.5 text-xs"
              >
                Skip Alteration
              </button>
              <button
                type="button"
                onClick={() => {
                  const inv = alterationModalInvoice;
                  const tailor = state.employees.find((e) => e.id === altTailorId);
                  const cust = state.customers.find((c) => c.id === inv.customerId);
                  const alt: AlterationOrder = {
                    id: uid('alt'),
                    slipNo: `ALT-2026-${405 + state.alterations.length}`,
                    invoiceId: inv.id,
                    invoiceNo: inv.invoiceNo,
                    itemName: inv.items.map((i) => `${i.name} (${i.sizeOrRollLabel})`).join(', '),
                    customerName: inv.customerName,
                    customerPhone: cust?.phone || activeTenant.phone,
                    tailorId: altTailorId,
                    tailorName: tailor?.name || 'Master Salim Ansari',
                    measurementsOrNotes: altNotes,
                    photos: [],
                    dueDate: altDueDate,
                    status: 'pending',
                    deliveryOTP: generateOTP(),
                    createdAt: new Date().toISOString(),
                  };
                  addAlteration(alt);
                  setAlterationModalInvoice(null);
                  setPrintedInvoice(inv);
                }}
                className="inline-flex items-center gap-1 rounded bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Slip &amp; Print Bill</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Invoice Modal */}
      <InvoicePrintModal invoice={printedInvoice} onClose={() => setPrintedInvoice(null)} />
    </div>
  );
};
