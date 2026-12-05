import React, { useState } from 'react';
import { Printer } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { BarcodeSVG } from '../shared/BarcodeSVG';
import { encodeSecretCost, formatINR, formatMeters } from '../../utils/format';

export const BarcodeLabelStudioModal: React.FC<{ onClose?: () => void }> = ({ onClose }) => {
  const { state, activeTenant } = useERP();
  const [layout, setLayout] = useState<'thermal-50x25' | 'a4-sheet'>('thermal-50x25');
  const [showSecretCode, setShowSecretCode] = useState(true);
  const [copiesPerItem, setCopiesPerItem] = useState(2);
  const [selectedBarcodes, setSelectedBarcodes] = useState<string[]>(() => [
    state.variants[0]?.barcode || '',
    state.fabricRolls[0]?.barcode || '',
  ]);

  const allLabelItems = [
    ...state.variants.map((v) => {
      const p = state.products.find((pr) => pr.id === v.productId);
      return {
        barcode: v.barcode,
        title: p?.name || 'Apparel',
        sku: p?.sku || '',
        sub: `Size: ${v.size} · ${v.color}`,
        mrp: p?.mrp || 0,
        rate: p?.sellingPrice || 0,
        secret: p?.secretCode || encodeSecretCost(p?.costPrice || 0),
        unit: 'PCS',
      };
    }),
    ...state.fabricRolls.map((r) => {
      const p = state.products.find((pr) => pr.id === r.productId);
      return {
        barcode: r.barcode,
        title: r.fabricType,
        sku: r.rollNumber,
        sub: `${r.widthInches}" · ${formatMeters(r.remainingMeters)} (${r.gsm} GSM)`,
        mrp: p?.mrp || r.ratePerMeter,
        rate: r.ratePerMeter,
        secret: p?.secretCode || encodeSecretCost(r.costPerMeter),
        unit: 'MTR',
      };
    }),
  ];

  const chosenItems = allLabelItems.filter((item) => selectedBarcodes.includes(item.barcode));

  const toggleBarcode = (bc: string) => {
    setSelectedBarcodes((prev) =>
      prev.includes(bc) ? prev.filter((x) => x !== bc) : [...prev, bc]
    );
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setLayout('thermal-50x25')}
              className={`px-3 py-1 text-xs font-medium rounded cursor-pointer ${
                layout === 'thermal-50x25' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Thermal Roll (50x25mm)
            </button>
            <button
              type="button"
              onClick={() => setLayout('a4-sheet')}
              className={`px-3 py-1 text-xs font-medium rounded cursor-pointer ${
                layout === 'a4-sheet' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              A4 Sticker Sheet (3x8 Grid)
            </button>
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={showSecretCode}
              onChange={(e) => setShowSecretCode(e.target.checked)}
            />
            <span>Include Secret Cost Cipher</span>
          </label>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-600">Copies:</span>
            <input
              type="number"
              min={1}
              max={12}
              value={copiesPerItem}
              onChange={(e) => setCopiesPerItem(Math.max(1, Number(e.target.value) || 1))}
              className="w-14 rounded border border-slate-300 px-2 py-1 font-mono text-xs"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Barcode Labels</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700"
            >
              Done
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Item Picker */}
        <div className="no-print lg:col-span-5 rounded-lg border border-slate-200 bg-white p-4 max-h-[460px] overflow-y-auto space-y-1.5">
          <p className="text-xs font-semibold text-slate-900 mb-2">
            Select Readymade Variants &amp; Fabric Rolls to Re-Print
          </p>
          {allLabelItems.map((item) => {
            const checked = selectedBarcodes.includes(item.barcode);
            return (
              <label
                key={item.barcode}
                className={`flex items-center justify-between rounded border px-3 py-2 text-xs cursor-pointer ${
                  checked ? 'border-slate-900 bg-slate-50' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleBarcode(item.barcode)}
                  />
                  <div>
                    <p className="font-medium text-slate-900">{item.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {item.sku} · {item.sub}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs text-slate-700">
                  {formatINR(item.rate)}
                </span>
              </label>
            );
          })}
        </div>

        {/* Live Sticker Sheet Preview */}
        <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-slate-100 p-4 overflow-y-auto max-h-[460px]">
          <div
            id="print-area"
            className={
              layout === 'a4-sheet'
                ? 'grid grid-cols-2 sm:grid-cols-3 gap-3 bg-white p-4 border border-slate-200'
                : 'flex flex-col items-center gap-3'
            }
          >
            {chosenItems.flatMap((item) =>
              Array.from({ length: copiesPerItem }).map((_, idx) => (
                <div
                  key={`${item.barcode}-${idx}`}
                  className="w-[215px] rounded border border-slate-300 bg-white p-2.5 text-center shadow-2xs"
                >
                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-900 border-b border-slate-200 pb-1">
                    <span className="truncate">{activeTenant.shopName}</span>
                    {showSecretCode && (
                      <span className="font-mono text-[9px] text-slate-500">[{item.secret}]</span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] font-semibold text-slate-900 truncate">
                    {item.title}
                  </p>
                  <p className="text-[10px] text-slate-600 truncate">
                    {item.sku} · {item.sub}
                  </p>
                  <div className="my-1 flex justify-center">
                    <BarcodeSVG value={item.barcode} height={28} width={1.15} fontSize={9} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono font-bold text-slate-900 border-t border-slate-200 pt-1">
                    <span>MRP {formatINR(item.mrp)}</span>
                    <span>
                      {formatINR(item.rate)}/{item.unit}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
