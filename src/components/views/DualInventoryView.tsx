import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Barcode,
  Camera,
  ClipboardCheck,
  PackagePlus,
  Plus,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import {
  encodeSecretCost,
  formatDateShort,
  formatINR,
  formatMeters,
  generateBarcode,
  uid,
} from '../../utils/format';
import { BarcodeLabelStudioModal } from './BarcodeLabelStudioModal';
import { MobileCameraScannerModal } from '../shared/MobileCameraScannerModal';
import { PurchaseGRN, PurchaseGRNItem, StockAuditItem } from '../../types/erp';

type InventoryTab =
  | 'readymade'
  | 'fabric'
  | 'combos'
  | 'grn'
  | 'transfers'
  | 'audit'
  | 'labels';

export const DualInventoryView: React.FC = () => {
  const {
    state,
    activeTenant,
    hasPermission,
    addProductWithVariants,
    addFabricRoll,
    addComboProduct,
    updateVariantStock,
    recordPurchaseGRN,
    recordStockTransfer,
    recordStockAudit,
    addBranch,
  } = useERP();

  const canViewCost = hasPermission('view_cost_margin');
  const [activeTab, setActiveTab] = useState<InventoryTab>('readymade');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [scannerTarget, setScannerTarget] = useState<'readymade' | 'fabric' | 'audit' | null>(null);

  // Readymade Article Modal State
  const [showAddReadymade, setShowAddReadymade] = useState(false);
  const [rmName, setRmName] = useState('');
  const [rmSku, setRmSku] = useState('RM-KURT-510');
  const [rmCustomBarcode, setRmCustomBarcode] = useState('');
  const [rmHsn, setRmHsn] = useState('6204');
  const [rmCost, setRmCost] = useState(650);
  const [rmPrice, setRmPrice] = useState(1195);
  const [rmMrp, setRmMrp] = useState(1499);
  const [rmSizes, setRmSizes] = useState('M, L, XL');
  const [rmColor, setRmColor] = useState('Royal Indigo');
  const [rmQtyPerSize, setRmQtyPerSize] = useState(8);

  // Fabric Roll Modal State
  const [showAddRoll, setShowAddRoll] = useState(false);
  const [rollNumber, setRollNumber] = useState('THN-LN-412');
  const [rollCustomBarcode, setRollCustomBarcode] = useState('');
  const [fabricType, setFabricType] = useState('Pure 80 Lea Linen Shirting');
  const [widthInches, setWidthInches] = useState(58);
  const [gsm, setGsm] = useState(165);
  const [composition, setComposition] = useState('100% European Flax');
  const [initialMeters, setInitialMeters] = useState(32.5);
  const [costPerMeter, setCostPerMeter] = useState(440);
  const [ratePerMeter, setRatePerMeter] = useState(790);

  // Combo Form
  const [comboName, setComboName] = useState('Festive Kurta Fabric + Jacket Combo');
  const [comboPrice, setComboPrice] = useState(3290);
  const [comboRollId, setComboRollId] = useState(state.fabricRolls[0]?.id || 'roll-1');
  const [comboMeters, setComboMeters] = useState(2.75);
  const [comboVariantId, setComboVariantId] = useState(state.variants[0]?.id || 'var-1');

  // GRN Form
  const [grnSupplierId, setGrnSupplierId] = useState(state.suppliers[0]?.id || 'sup-1');
  const [grnBranchId, setGrnBranchId] = useState(state.branches[0]?.id || 'br-main');
  const [grnInvoiceRef, setGrnInvoiceRef] = useState('MILL/26-27/9921');
  const [grnProductId, setGrnProductId] = useState(state.products[0]?.id || 'prod-1');
  const [grnLabel, setGrnLabel] = useState('L · Ivory');
  const [grnQty, setGrnQty] = useState(15);
  const [grnUnitCost, setGrnUnitCost] = useState(720);

  // Transfer Form
  const [fromBranch, setFromBranch] = useState('br-godown');
  const [toBranch, setToBranch] = useState('br-main');
  const [trfVariantId, setTrfVariantId] = useState(state.variants[0]?.id || 'var-1');
  const [trfQty, setTrfQty] = useState(5);
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchCode, setNewBranchCode] = useState('SUR-03');

  // Stock Audit State
  const [auditScanInput, setAuditScanInput] = useState('');
  const [auditPhysicalMap, setAuditPhysicalMap] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    state.variants.slice(0, 5).forEach((v) => {
      map[v.id] = v.stockQty;
    });
    state.fabricRolls.slice(0, 3).forEach((r) => {
      map[r.id] = r.remainingMeters;
    });
    return map;
  });

  const handleSaveReadymade = () => {
    if (!rmName.trim()) return;
    const prodId = uid('prod');
    const baseBarcode = rmCustomBarcode.trim() || generateBarcode('8901');
    const newProd = {
      id: prodId,
      sku: rmSku.trim(),
      barcode: baseBarcode,
      name: rmName.trim(),
      category: 'readymade' as const,
      unitType: 'PCS' as const,
      hsnCode: rmHsn,
      costPrice: rmCost,
      sellingPrice: rmPrice,
      mrp: rmMrp,
      secretCode: encodeSecretCost(rmCost),
      supplierId: state.suppliers[0]?.id || 'sup-1',
      branchId: state.branches[0]?.id || 'br-main',
      collectionId: state.collections[0]?.id || 'col-summer',
      styleCode: `ST-${Math.floor(100 + Math.random() * 900)}`,
      createdAt: new Date().toISOString(),
      lastSoldAt: new Date().toISOString(),
    };
    const sizes = rmSizes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const vars = sizes.map((sz, idx) => ({
      id: uid('var'),
      productId: prodId,
      size: sz,
      color: rmColor.trim() || 'Standard',
      barcode:
        rmCustomBarcode.trim() && idx === 0
          ? rmCustomBarcode.trim()
          : generateBarcode('89010'),
      stockQty: rmQtyPerSize,
      reorderLevel: 5,
    }));
    addProductWithVariants(newProd, vars);
    setRmName('');
    setRmCustomBarcode('');
    setShowAddReadymade(false);
  };

  const handleSaveFabricRoll = () => {
    if (!fabricType.trim() || !rollNumber.trim()) return;
    const prodId = uid('prod');
    const customCode = rollCustomBarcode.trim() || generateBarcode('89020');
    const newProd = {
      id: prodId,
      sku: `FB-${rollNumber.trim()}`,
      barcode: customCode,
      name: fabricType.trim(),
      category: 'fabric' as const,
      unitType: 'MTR' as const,
      hsnCode: '5208',
      costPrice: costPerMeter,
      sellingPrice: ratePerMeter,
      mrp: Math.round(ratePerMeter * 1.15),
      secretCode: encodeSecretCost(costPerMeter),
      supplierId: state.suppliers[1]?.id || 'sup-2',
      branchId: state.branches[0]?.id || 'br-main',
      collectionId: state.collections[0]?.id || 'col-summer',
      styleCode: `FL-${Math.floor(100 + Math.random() * 900)}`,
      createdAt: new Date().toISOString(),
      lastSoldAt: new Date().toISOString(),
    };
    const rem = Number(initialMeters.toFixed(2));
    addFabricRoll(newProd, {
      id: uid('roll'),
      productId: prodId,
      rollNumber: rollNumber.trim(),
      barcode: customCode,
      fabricType: fabricType.trim(),
      widthInches,
      gsm,
      composition,
      initialMeters: rem,
      remainingMeters: rem,
      costPerMeter,
      ratePerMeter,
      isCutPiece: rem < activeTenant.cutPieceThresholdMeters,
      createdAt: new Date().toISOString(),
      lastSoldAt: new Date().toISOString(),
    });
    setRollCustomBarcode('');
    setShowAddRoll(false);
  };

  const handlePostGRN = () => {
    const prod = state.products.find((p) => p.id === grnProductId);
    if (!prod || grnQty <= 0) return;
    const lineTotal = Number((grnQty * grnUnitCost).toFixed(2));
    const item: PurchaseGRNItem = {
      productId: prod.id,
      productName: prod.name,
      category: prod.category === 'fabric' ? 'fabric' : 'readymade',
      variantOrRollLabel: grnLabel,
      qtyOrMeters: grnQty,
      unitCost: grnUnitCost,
      lineTotal,
      generatedBarcode: generateBarcode('8904'),
    };
    const grn: PurchaseGRN = {
      id: uid('grn'),
      grnNo: `GRN-2026-0${82 + state.purchaseGRNs.length}`,
      supplierId: grnSupplierId,
      branchId: grnBranchId,
      invoiceRef: grnInvoiceRef,
      date: new Date().toISOString(),
      items: [item],
      totalAmount: lineTotal,
      generatedBarcodesCount: prod.category === 'fabric' ? 1 : Math.round(grnQty),
    };
    recordPurchaseGRN(grn, lineTotal);
  };

  const handleReconcileAudit = () => {
    const items: StockAuditItem[] = [
      ...state.variants.slice(0, 5).map((v) => {
        const p = state.products.find((pr) => pr.id === v.productId);
        const phys = auditPhysicalMap[v.id] ?? v.stockQty;
        return {
          itemId: v.id,
          productId: v.productId,
          variantId: v.id,
          itemLabel: `${p?.name} (${v.size} · ${v.color})`,
          barcode: v.barcode,
          unitType: 'PCS' as const,
          systemQty: v.stockQty,
          physicalQty: phys,
          difference: phys - v.stockQty,
        };
      }),
      ...state.fabricRolls.slice(0, 3).map((r) => {
        const phys = auditPhysicalMap[r.id] ?? r.remainingMeters;
        return {
          itemId: r.id,
          productId: r.productId,
          rollId: r.id,
          itemLabel: `${r.fabricType} (${r.rollNumber})`,
          barcode: r.barcode,
          unitType: 'MTR' as const,
          systemQty: r.remainingMeters,
          physicalQty: phys,
          difference: Number((phys - r.remainingMeters).toFixed(2)),
        };
      }),
    ];

    recordStockAudit({
      id: uid('aud'),
      auditNo: `AUD-2026-0${12 + state.stockAudits.length}`,
      branchId: state.branches[0]?.id || 'br-main',
      date: new Date().toISOString(),
      items,
      status: 'reconciled',
    });
  };

  // Auto-reorder suggestions based on reorderLevel & velocity
  const reorderSuggestions = state.variants
    .filter((v) => v.stockQty <= v.reorderLevel)
    .map((v) => {
      const p = state.products.find((pr) => pr.id === v.productId);
      const suggestedQty = Math.max(12, v.reorderLevel * 3 - v.stockQty);
      return {
        variant: v,
        product: p,
        suggestedQty,
        estCost: suggestedQty * (p?.costPrice || 500),
      };
    });

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Dual Inventory, Fabric Thaans &amp; Stock Operations
          </h1>
          <p className="text-xs text-slate-500">
            Readymade Size-Color Matrices (PCS) · Per-Meter Fabric Rolls &amp; Auto Cut-Pieces (MTR) · GRN &amp; Barcode Studio
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800"
          >
            <option value="all">All Branches &amp; Godowns</option>
            {state.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.code})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowAddReadymade(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Readymade Article</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddRoll(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-900 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 hover:bg-slate-50 cursor-pointer"
          >
            <PackagePlus className="w-3.5 h-3.5" />
            <span>New Fabric Roll / Thaan</span>
          </button>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
        {(
          [
            { id: 'readymade', label: 'Readymade Matrix (PCS)' },
            { id: 'fabric', label: 'Fabric Rolls & Cut-Pieces (MTR)' },
            { id: 'combos', label: 'Bundling / Combos' },
            { id: 'grn', label: 'Purchase Entry (GRN)' },
            { id: 'transfers', label: 'Branch / Godown Transfers' },
            { id: 'audit', label: 'Stock Audit & Reorder' },
            { id: 'labels', label: 'Barcode & Label Studio' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: READYMADE MATRIX */}
      {activeTab === 'readymade' && (
        <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <th className="py-2.5 px-4 font-medium">Article / Style Code</th>
                <th className="py-2.5 px-4 font-medium">Size · Color Variants &amp; Stock</th>
                {canViewCost && <th className="py-2.5 px-4 font-medium text-right">Cost / Cipher</th>}
                <th className="py-2.5 px-4 font-medium text-right">Selling / MRP</th>
                <th className="py-2.5 px-4 font-medium text-right">Total PCS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.products
                .filter((p) => p.category === 'readymade')
                .filter((p) => branchFilter === 'all' || p.branchId === branchFilter)
                .map((p) => {
                  const pVars = state.variants.filter((v) => v.productId === p.id);
                  const totalPcs = pVars.reduce((s, v) => s + v.stockQty, 0);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{p.name}</p>
                        <p className="text-[11px] text-slate-500 font-mono">
                          {p.sku} · Style {p.styleCode} · HSN {p.hsnCode}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          {pVars.map((v) => (
                            <div
                              key={v.id}
                              className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px]"
                            >
                              <span className="font-medium text-slate-900">
                                {v.size} · {v.color}
                              </span>
                              <span
                                className={`font-mono font-bold ${
                                  v.stockQty <= v.reorderLevel
                                    ? 'text-red-600'
                                    : 'text-emerald-700'
                                }`}
                              >
                                {v.stockQty}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateVariantStock(v.id, 1)}
                                className="rounded bg-white border border-slate-300 px-1 text-[10px] hover:bg-slate-100 cursor-pointer"
                                title="Quick +1 stock"
                              >
                                +1
                              </button>
                            </div>
                          ))}
                        </div>
                      </td>
                      {canViewCost && (
                        <td className="py-3 px-4 text-right font-mono">
                          <p className="text-slate-800">{formatINR(p.costPrice)}</p>
                          <p className="text-[11px] text-slate-400">Code: {p.secretCode}</p>
                        </td>
                      )}
                      <td className="py-3 px-4 text-right font-mono">
                        <p className="font-semibold text-slate-900">{formatINR(p.sellingPrice)}</p>
                        <p className="text-[11px] text-slate-400">MRP {formatINR(p.mrp)}</p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                        {totalPcs} PCS
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: FABRIC ROLLS & CUT-PIECE REMNANTS */}
      {activeTab === 'fabric' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-600">
              Auto Cut-Piece Rule: Rolls with remaining length &lt;{' '}
              <strong className="font-mono text-slate-900">
                {activeTenant.cutPieceThresholdMeters.toFixed(2)}m
              </strong>{' '}
              are automatically flagged as Cut-Piece Remnants with{' '}
              <strong className="font-mono text-emerald-700">
                {activeTenant.cutPieceDiscountPercent}% discount
              </strong>{' '}
              at POS.
            </span>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <th className="py-2.5 px-4 font-medium">Roll / Thaan No</th>
                  <th className="py-2.5 px-4 font-medium">Fabric Type &amp; Specs</th>
                  <th className="py-2.5 px-4 font-medium text-right">Initial Meters</th>
                  <th className="py-2.5 px-4 font-medium text-right">Remaining Meters</th>
                  {canViewCost && <th className="py-2.5 px-4 font-medium text-right">Cost/m</th>}
                  <th className="py-2.5 px-4 font-medium text-right">Selling Rate/m</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.fabricRolls.map((roll) => (
                  <tr key={roll.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono">
                      <p className="font-semibold text-slate-900">{roll.rollNumber}</p>
                      <p className="text-[11px] text-slate-400">{roll.barcode}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{roll.fabricType}</p>
                      <p className="text-[11px] text-slate-500">
                        Width {roll.widthInches}&quot; · {roll.gsm} GSM · {roll.composition}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-600">
                      {formatMeters(roll.initialMeters)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                      {formatMeters(roll.remainingMeters)}
                    </td>
                    {canViewCost && (
                      <td className="py-3 px-4 text-right font-mono text-slate-600">
                        {formatINR(roll.costPerMeter)}
                      </td>
                    )}
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900">
                      {formatINR(roll.ratePerMeter)}/m
                    </td>
                    <td className="py-3 px-4">
                      {roll.isCutPiece ||
                      roll.remainingMeters < activeTenant.cutPieceThresholdMeters ? (
                        <span className="text-amber-700 font-medium">
                          Cut-Piece Remnant (-{activeTenant.cutPieceDiscountPercent}%)
                        </span>
                      ) : (
                        <span className="text-emerald-700 font-medium">Active Thaan</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: BUNDLING / COMBOS */}
      {activeTab === 'combos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-4 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900">Create New Combo Bundle</h3>
            <p className="text-slate-500">
              Selling a combo automatically deducts component Readymade PCS and Fabric Roll meters.
            </p>
            <div>
              <label className="block text-slate-600 mb-1">Combo Pack Title</label>
              <input
                type="text"
                value={comboName}
                onChange={(e) => setComboName(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Combo Selling Price (₹)</label>
              <input
                type="number"
                value={comboPrice}
                onChange={(e) => setComboPrice(Number(e.target.value) || 0)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">Component Fabric Roll</label>
                <select
                  value={comboRollId}
                  onChange={(e) => setComboRollId(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5"
                >
                  {state.fabricRolls.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.rollNumber} ({r.fabricType})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Meters per Combo</label>
                <input
                  type="number"
                  step="0.05"
                  value={comboMeters}
                  onChange={(e) => setComboMeters(parseFloat(e.target.value) || 1)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5 font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Component Readymade Variant (1 PCS)</label>
              <select
                value={comboVariantId}
                onChange={(e) => setComboVariantId(e.target.value)}
                className="w-full rounded border border-slate-300 px-2 py-1.5"
              >
                {state.variants.map((v) => {
                  const p = state.products.find((pr) => pr.id === v.productId);
                  return (
                    <option key={v.id} value={v.id}>
                      {p?.name} ({v.size} · {v.color})
                    </option>
                  );
                })}
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                const prodId = uid('prod');
                const roll = state.fabricRolls.find((r) => r.id === comboRollId);
                const variant = state.variants.find((v) => v.id === comboVariantId);
                addComboProduct(
                  {
                    id: prodId,
                    sku: `CB-${Math.floor(100 + Math.random() * 900)}`,
                    barcode: generateBarcode('8903'),
                    name: comboName,
                    category: 'combo',
                    unitType: 'PCS',
                    hsnCode: '6203',
                    costPrice: Math.round(comboPrice * 0.6),
                    sellingPrice: comboPrice,
                    mrp: Math.round(comboPrice * 1.15),
                    secretCode: encodeSecretCost(Math.round(comboPrice * 0.6)),
                    supplierId: 'sup-2',
                    branchId: 'br-main',
                    collectionId: 'col-wedding',
                    styleCode: 'CB-26',
                    createdAt: new Date().toISOString(),
                    lastSoldAt: new Date().toISOString(),
                  },
                  {
                    id: uid('combo'),
                    comboProductId: prodId,
                    components: [
                      {
                        productId: roll?.productId || 'prod-6',
                        rollId: comboRollId,
                        qtyOrMeters: comboMeters,
                      },
                      {
                        productId: variant?.productId || 'prod-1',
                        variantId: comboVariantId,
                        qtyOrMeters: 1,
                      },
                    ],
                  }
                );
              }}
              className="w-full rounded-md bg-slate-900 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
            >
              Save Combo Bundle
            </button>
          </div>

          <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Active Combo Bundles</h3>
            {state.combos.map((c) => {
              const prod = state.products.find((p) => p.id === c.comboProductId);
              return (
                <div
                  key={c.id}
                  className="rounded border border-slate-200 p-3 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{prod?.name}</p>
                    <p className="text-slate-500 font-mono">
                      SKU: {prod?.sku} · Barcode: {prod?.barcode} · {c.components.length} linked components
                    </p>
                  </div>
                  <span className="font-mono font-bold text-slate-900">
                    {formatINR(prod?.sellingPrice || 0)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: PURCHASE ENTRY (GRN) */}
      {activeTab === 'grn' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-4 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Truck className="w-4 h-4 text-slate-700" />
              <span>Record Supplier Purchase (GRN)</span>
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">Supplier</label>
                <select
                  value={grnSupplierId}
                  onChange={(e) => setGrnSupplierId(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5"
                >
                  {state.suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Receiving Branch/Godown</label>
                <select
                  value={grnBranchId}
                  onChange={(e) => setGrnBranchId(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5"
                >
                  {state.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Supplier Bill Reference</label>
              <input
                type="text"
                value={grnInvoiceRef}
                onChange={(e) => setGrnInvoiceRef(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Article / Fabric</label>
              <select
                value={grnProductId}
                onChange={(e) => setGrnProductId(e.target.value)}
                className="w-full rounded border border-slate-300 px-2 py-1.5"
              >
                {state.products
                  .filter((p) => p.category !== 'combo')
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.unitType})
                    </option>
                  ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">Size·Color / Roll No</label>
                <input
                  type="text"
                  value={grnLabel}
                  onChange={(e) => setGrnLabel(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Qty / Meters</label>
                <input
                  type="number"
                  step="0.5"
                  value={grnQty}
                  onChange={(e) => setGrnQty(Number(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Unit Cost (₹)</label>
                <input
                  type="number"
                  value={grnUnitCost}
                  onChange={(e) => setGrnUnitCost(Number(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5 font-mono"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={handlePostGRN}
              className="w-full rounded-md bg-slate-900 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
            >
              Post GRN, Inward Stock &amp; Generate Barcodes
            </button>
          </div>

          <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Purchase GRN Register</h3>
            <div className="divide-y divide-slate-100">
              {state.purchaseGRNs.map((g) => {
                const sup = state.suppliers.find((s) => s.id === g.supplierId);
                return (
                  <div key={g.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-mono font-semibold text-slate-900">
                        {g.grnNo} · Ref: {g.invoiceRef}
                      </p>
                      <p className="text-slate-500">
                        {sup?.name} · {formatDateShort(g.date)} · {g.generatedBarcodesCount} barcodes generated
                      </p>
                    </div>
                    <span className="font-mono font-bold text-slate-900">
                      {formatINR(g.totalAmount)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: STOCK TRANSFERS & BRANCHES */}
      {activeTab === 'transfers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 text-xs">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-slate-700" />
                <span>Inter-Branch / Godown Stock Transfer</span>
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 mb-1">From Branch / Godown</label>
                  <select
                    value={fromBranch}
                    onChange={(e) => setFromBranch(e.target.value)}
                    className="w-full rounded border border-slate-300 px-2 py-1.5"
                  >
                    {state.branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">To Store</label>
                  <select
                    value={toBranch}
                    onChange={(e) => setToBranch(e.target.value)}
                    className="w-full rounded border border-slate-300 px-2 py-1.5"
                  >
                    {state.branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-slate-600 mb-1">Item to Dispatch</label>
                  <select
                    value={trfVariantId}
                    onChange={(e) => setTrfVariantId(e.target.value)}
                    className="w-full rounded border border-slate-300 px-2 py-1.5"
                  >
                    {state.variants.map((v) => {
                      const p = state.products.find((pr) => pr.id === v.productId);
                      return (
                        <option key={v.id} value={v.id}>
                          {p?.name} ({v.size} · {v.color})
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Qty (PCS)</label>
                  <input
                    type="number"
                    value={trfQty}
                    onChange={(e) => setTrfQty(Number(e.target.value) || 1)}
                    className="w-full rounded border border-slate-300 px-2 py-1.5 font-mono"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const v = state.variants.find((va) => va.id === trfVariantId);
                  const p = state.products.find((pr) => pr.id === v?.productId);
                  if (!v || !p) return;
                  recordStockTransfer({
                    id: uid('trf'),
                    transferNo: `TRF-2026-0${20 + state.stockTransfers.length}`,
                    fromBranchId: fromBranch,
                    toBranchId: toBranch,
                    date: new Date().toISOString(),
                    items: [
                      {
                        productId: p.id,
                        variantId: v.id,
                        itemLabel: `${p.name} (${v.size} · ${v.color})`,
                        unitType: 'PCS',
                        qtyOrMeters: trfQty,
                      },
                    ],
                    status: 'completed',
                  });
                }}
                className="w-full rounded-md bg-slate-900 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
              >
                Dispatch Stock Transfer
              </button>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-2.5 text-xs">
              <h3 className="text-sm font-semibold text-slate-900">Add Store Branch / Godown</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  placeholder="Adajan Showroom"
                  className="flex-1 rounded border border-slate-300 px-2.5 py-1.5"
                />
                <input
                  type="text"
                  value={newBranchCode}
                  onChange={(e) => setNewBranchCode(e.target.value)}
                  placeholder="SUR-03"
                  className="w-24 rounded border border-slate-300 px-2 py-1.5 font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newBranchName.trim()) return;
                    addBranch({
                      id: uid('br'),
                      name: newBranchName.trim(),
                      code: newBranchCode.trim() || 'BR-NEW',
                      type: 'store',
                      address: 'Surat, Gujarat',
                    });
                    setNewBranchName('');
                  }}
                  className="rounded bg-slate-900 px-3 py-1.5 text-white font-medium cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Recent Stock Transfers</h3>
            <div className="divide-y divide-slate-100">
              {state.stockTransfers.map((t) => {
                const fb = state.branches.find((b) => b.id === t.fromBranchId);
                const tb = state.branches.find((b) => b.id === t.toBranchId);
                return (
                  <div key={t.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-mono font-semibold text-slate-900">{t.transferNo}</p>
                      <p className="text-slate-600">
                        {fb?.name} → {tb?.name} · {t.items.map((i) => `${i.itemLabel} (${i.qtyOrMeters} ${i.unitType})`).join(', ')}
                      </p>
                    </div>
                    <span className="text-emerald-700 font-medium capitalize">{t.status}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: CYCLE AUDIT & AUTO REORDER SUGGESTIONS */}
      {activeTab === 'audit' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Cycle Count Scanner */}
          <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-slate-700" />
                <span>Cycle Count &amp; Stock Reconciliation</span>
              </h3>
              <button
                type="button"
                onClick={handleReconcileAudit}
                className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
              >
                Reconcile Physical Stock
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const code = auditScanInput.trim();
                const v = state.variants.find((va) => va.barcode === code);
                if (v) {
                  setAuditPhysicalMap((prev) => ({
                    ...prev,
                    [v.id]: (prev[v.id] ?? v.stockQty) + 1,
                  }));
                  setAuditScanInput('');
                }
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={auditScanInput}
                onChange={(e) => setAuditScanInput(e.target.value)}
                placeholder="Scan barcode during physical count (e.g. 890101010011) to increment physical qty..."
                className="flex-1 rounded border border-slate-300 px-3 py-1.5 text-xs font-mono"
              />
              <button
                type="submit"
                className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 cursor-pointer"
              >
                Scan +1
              </button>
            </form>

            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2">Item / Roll</th>
                  <th className="py-2 text-right">System</th>
                  <th className="py-2 text-right">Physical</th>
                  <th className="py-2 text-right">Variance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.variants.slice(0, 5).map((v) => {
                  const p = state.products.find((pr) => pr.id === v.productId);
                  const phys = auditPhysicalMap[v.id] ?? v.stockQty;
                  const diff = phys - v.stockQty;
                  return (
                    <tr key={v.id}>
                      <td className="py-2">
                        <p className="font-medium text-slate-900">
                          {p?.name} ({v.size} · {v.color})
                        </p>
                        <p className="font-mono text-[10px] text-slate-400">{v.barcode}</p>
                      </td>
                      <td className="py-2 text-right font-mono">{v.stockQty} PCS</td>
                      <td className="py-2 text-right">
                        <input
                          type="number"
                          value={phys}
                          onChange={(e) =>
                            setAuditPhysicalMap((prev) => ({
                              ...prev,
                              [v.id]: Number(e.target.value) || 0,
                            }))
                          }
                          className="w-16 rounded border border-slate-300 px-1.5 py-0.5 text-right font-mono text-xs"
                        />
                      </td>
                      <td
                        className={`py-2 text-right font-mono font-semibold ${
                          diff < 0
                            ? 'text-red-600'
                            : diff > 0
                            ? 'text-emerald-700'
                            : 'text-slate-400'
                        }`}
                      >
                        {diff > 0 ? `+${diff}` : diff}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Auto Reorder Suggestions */}
          <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>Auto-Reorder Purchase Suggestions</span>
            </h3>
            <p className="text-xs text-slate-500">
              Computed from sales velocity and variant reorder thresholds.
            </p>
            <div className="divide-y divide-slate-100">
              {reorderSuggestions.map((s) => (
                <div
                  key={s.variant.id}
                  className="py-2.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-medium text-slate-900">{s.product?.name}</p>
                    <p className="text-slate-500">
                      {s.variant.size} · {s.variant.color} (Stock: {s.variant.stockQty} / Min:{' '}
                      {s.variant.reorderLevel})
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold text-slate-900">
                      Order +{s.suggestedQty} PCS
                    </p>
                    <button
                      type="button"
                      onClick={() => updateVariantStock(s.variant.id, s.suggestedQty)}
                      className="mt-1 text-[11px] font-medium text-emerald-700 hover:underline cursor-pointer"
                    >
                      Quick Restock Now
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: BARCODE & LABEL STUDIO */}
      {activeTab === 'labels' && <BarcodeLabelStudioModal />}

      {/* Add Readymade Modal */}
      {showAddReadymade && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-5 shadow-xl space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900">
              Add Readymade Article &amp; Size Matrix
            </h3>
            <div>
              <label className="block text-slate-600 mb-1">Article Name</label>
              <input
                type="text"
                value={rmName}
                onChange={(e) => setRmName(e.target.value)}
                placeholder="Handblock Indigo Cotton Kurta"
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>

            {/* Scan / Enter Existing Manufacturer Barcode or Auto-Generate */}
            <div>
              <label className="block text-slate-600 mb-1">
                Scan Manufacturer Barcode (Mobile Cam / Gun) or Leave Blank to Auto-Generate
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={rmCustomBarcode}
                  onChange={(e) => setRmCustomBarcode(e.target.value)}
                  placeholder="Scan barcode or leave blank..."
                  className="flex-1 rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setScannerTarget('readymade')}
                  className="inline-flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-white font-semibold cursor-pointer shrink-0"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Mobile Scan</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">SKU Code</label>
                <input
                  type="text"
                  value={rmSku}
                  onChange={(e) => setRmSku(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">HSN Code</label>
                <input
                  type="text"
                  value={rmHsn}
                  onChange={(e) => setRmHsn(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">Cost (₹)</label>
                <input
                  type="number"
                  value={rmCost}
                  onChange={(e) => setRmCost(Number(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Selling (₹)</label>
                <input
                  type="number"
                  value={rmPrice}
                  onChange={(e) => setRmPrice(Number(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">MRP (₹)</label>
                <input
                  type="number"
                  value={rmMrp}
                  onChange={(e) => setRmMrp(Number(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5 font-mono"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">Sizes (comma)</label>
                <input
                  type="text"
                  value={rmSizes}
                  onChange={(e) => setRmSizes(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Color</label>
                <input
                  type="text"
                  value={rmColor}
                  onChange={(e) => setRmColor(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">PCS / Size</label>
                <input
                  type="number"
                  value={rmQtyPerSize}
                  onChange={(e) => setRmQtyPerSize(Number(e.target.value) || 1)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5 font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddReadymade(false)}
                className="rounded border border-slate-300 px-3 py-1.5"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveReadymade}
                className="rounded bg-slate-900 px-4 py-1.5 font-medium text-white cursor-pointer"
              >
                Create Matrix &amp; Barcodes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Fabric Roll Modal */}
      {showAddRoll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-5 shadow-xl space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900">
              Inward New Fabric Roll / Thaan (MTR)
            </h3>

            <div>
              <label className="block text-slate-600 mb-1">
                Scan Mill Roll Barcode (Mobile Cam / Gun) or Auto-Generate
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={rollCustomBarcode}
                  onChange={(e) => setRollCustomBarcode(e.target.value)}
                  placeholder="Scan roll barcode or leave blank..."
                  className="flex-1 rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setScannerTarget('fabric')}
                  className="inline-flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-white font-semibold cursor-pointer shrink-0"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Mobile Scan</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">Roll / Thaan Number</label>
                <input
                  type="text"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Initial Roll Length (m)</label>
                <input
                  type="number"
                  step="0.25"
                  value={initialMeters}
                  onChange={(e) => setInitialMeters(parseFloat(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Fabric Description</label>
              <input
                type="text"
                value={fabricType}
                onChange={(e) => setFabricType(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">Width (Inches)</label>
                <input
                  type="number"
                  value={widthInches}
                  onChange={(e) => setWidthInches(Number(e.target.value) || 58)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">GSM</label>
                <input
                  type="number"
                  value={gsm}
                  onChange={(e) => setGsm(Number(e.target.value) || 160)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Composition</label>
                <input
                  type="text"
                  value={composition}
                  onChange={(e) => setComposition(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">Cost per Meter (₹)</label>
                <input
                  type="number"
                  value={costPerMeter}
                  onChange={(e) => setCostPerMeter(Number(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Selling Rate per Meter (₹)</label>
                <input
                  type="number"
                  value={ratePerMeter}
                  onChange={(e) => setRatePerMeter(Number(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddRoll(false)}
                className="rounded border border-slate-300 px-3 py-1.5"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveFabricRoll}
                className="rounded bg-slate-900 px-4 py-1.5 font-medium text-white cursor-pointer"
              >
                Add Roll &amp; Barcode
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Mobile Camera Barcode Scanner for Inventory & Stock Audit */}
      <MobileCameraScannerModal
        open={scannerTarget !== null}
        onClose={() => setScannerTarget(null)}
        title="Inventory Mobile Camera & Laser Barcode Scanner"
        onDetected={(code) => {
          if (scannerTarget === 'readymade') {
            setRmCustomBarcode(code);
          } else if (scannerTarget === 'fabric') {
            setRollCustomBarcode(code);
          } else if (scannerTarget === 'audit') {
            setAuditScanInput(code);
          }
        }}
      />
    </div>
  );
};
