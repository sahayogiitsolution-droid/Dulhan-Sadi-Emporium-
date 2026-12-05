import React, { useState } from 'react';
import { Layers, Megaphone, MessageCircle, Plus, Ruler, Sparkles } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { buildWhatsAppLink, formatDateShort, formatINR, uid } from '../../utils/format';

export const CollectionsStudioView: React.FC = () => {
  const {
    state,
    addCollection,
    addCampaign,
    toggleCampaign,
    addJobWork,
    updateJobWork,
  } = useERP();

  const [tab, setTab] = useState<'collections' | 'sizecharts' | 'campaigns' | 'jobwork'>(
    'collections'
  );

  // Size Matcher Interactive Tool
  const [selectedChartId, setSelectedChartId] = useState(
    state.sizeCharts[0]?.id || 'sc-shirts'
  );
  const [customerChestOrWaist, setCustomerChestOrWaist] = useState<number>(41.5);

  // New Collection Form
  const [colName, setColName] = useState('');
  const [colSeason, setColSeason] = useState('Monsoon / Festive');

  // New Campaign Form
  const [cmpName, setCmpName] = useState('');
  const [cmpCode, setCmpCode] = useState('FESTIVE10');
  const [cmpDiscount, setCmpDiscount] = useState(10);

  // New Job Work Form
  const [jwVendor, setJwVendor] = useState('Kutch Aari Karigar Studio');
  const [jwWorkType, setJwWorkType] = useState<
    'Embroidery' | 'Block Printing' | 'Dyeing' | 'Stitching'
  >('Embroidery');
  const [jwRollId, setJwRollId] = useState(state.fabricRolls[0]?.id || 'roll-1');
  const [jwMeters, setJwMeters] = useState(6.5);
  const [jwRate, setJwRate] = useState(180);

  const activeChart =
    state.sizeCharts.find((sc) => sc.id === selectedChartId) || state.sizeCharts[0];

  const primaryMeasurementKey = activeChart
    ? Object.keys(activeChart.sizes[0]?.measurements || {})[0] || 'chest'
    : 'chest';

  const recommendedSize = activeChart?.sizes.reduce((best, curr) => {
    const val = curr.measurements[primaryMeasurementKey] || 40;
    const bestVal = best.measurements[primaryMeasurementKey] || 40;
    return Math.abs(val - customerChestOrWaist) < Math.abs(bestVal - customerChestOrWaist)
      ? curr
      : best;
  }, activeChart.sizes[0]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Seasonal Collections, Size Chart Master, Campaigns &amp; Job Work
          </h1>
          <p className="text-xs text-slate-500">
            Curate seasonal lookbooks · Match customer measurements to ideal size · Broadcast WhatsApp festive offers · Track karigar embroidery/dyeing rolls
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          {(
            [
              { id: 'collections', label: 'Collections & Styles', icon: Layers },
              { id: 'sizecharts', label: 'Size Chart Master', icon: Ruler },
              { id: 'campaigns', label: 'Festival Campaigns', icon: Megaphone },
              { id: 'jobwork', label: 'Karigar Job Work', icon: Sparkles },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                tab === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 1. SEASONAL COLLECTIONS */}
      {tab === 'collections' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {state.collections.map((col) => {
              const linkedProducts = state.products.filter(
                (p) => p.collectionId === col.id
              );
              return (
                <div
                  key={col.id}
                  className="rounded-lg border border-slate-200 bg-white overflow-hidden flex flex-col"
                >
                  <div className="aspect-4/3 bg-slate-100 relative overflow-hidden">
                    <img
                      src={col.image}
                      alt={col.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3 text-xs">
                    <div>
                      <p className="text-slate-500">
                        {col.season} · {col.year} · {linkedProducts.length} styles
                      </p>
                      <h3 className="mt-0.5 text-base font-bold text-slate-900">
                        {col.name}
                      </h3>
                      <p className="mt-1 text-slate-600">{col.description}</p>
                    </div>
                    <div className="pt-2 border-t border-slate-100 space-y-1">
                      {linkedProducts.map((lp) => (
                        <div
                          key={lp.id}
                          className="flex justify-between font-mono text-[11px] text-slate-700"
                        >
                          <span className="font-sans truncate pr-2">
                            {lp.name} ({lp.styleCode})
                          </span>
                          <span>
                            {formatINR(lp.sellingPrice)}/{lp.unitType}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-900">Quick Create Collection:</span>
            <input
              type="text"
              value={colName}
              onChange={(e) => setColName(e.target.value)}
              placeholder="Resort Khadi & Indigo Capsule"
              className="flex-1 min-w-[200px] rounded border border-slate-300 px-2.5 py-1.5"
            />
            <input
              type="text"
              value={colSeason}
              onChange={(e) => setColSeason(e.target.value)}
              placeholder="Season"
              className="w-40 rounded border border-slate-300 px-2.5 py-1.5"
            />
            <button
              type="button"
              onClick={() => {
                if (!colName.trim()) return;
                addCollection({
                  id: uid('col'),
                  name: colName.trim(),
                  season: colSeason,
                  year: 2026,
                  description: 'Curated seasonal apparel & bespoke fabric collection.',
                  image: state.collections[0]?.image || '',
                });
                setColName('');
              }}
              className="inline-flex items-center gap-1 rounded bg-slate-900 px-3.5 py-1.5 font-medium text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Collection</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. SIZE CHART MASTER & MEASUREMENT MATCHER */}
      {tab === 'sizecharts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-4 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900">
              Interactive Customer Size Matcher
            </h3>
            <div>
              <label className="block text-slate-600 mb-1">Select Garment Size Chart</label>
              <select
                value={selectedChartId}
                onChange={(e) => setSelectedChartId(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              >
                {state.sizeCharts.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.name} ({sc.category})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-600 mb-1 capitalize">
                Customer {primaryMeasurementKey} Measurement (Inches)
              </label>
              <input
                type="number"
                step="0.5"
                value={customerChestOrWaist}
                onChange={(e) => setCustomerChestOrWaist(parseFloat(e.target.value) || 38)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>

            {recommendedSize && (
              <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3">
                <p className="text-xs text-emerald-800">Recommended Size Fit:</p>
                <p className="mt-0.5 text-lg font-bold text-emerald-950 font-mono">
                  Size {recommendedSize.sizeLabel}
                </p>
                <p className="text-[11px] text-emerald-800 font-mono mt-1">
                  Specs:{' '}
                  {Object.entries(recommendedSize.measurements)
                    .map(([k, v]) => `${k}: ${v}"`)
                    .join(' · ')}
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-4">
            {state.sizeCharts.map((sc) => (
              <div key={sc.id} className="rounded-lg border border-slate-200 bg-white p-4">
                <h4 className="text-sm font-semibold text-slate-900">
                  {sc.name} · <span className="text-xs font-normal text-slate-500">{sc.category}</span>
                </h4>
                <table className="w-full mt-2 text-left border-collapse text-xs font-mono">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-1.5">Size</th>
                      {Object.keys(sc.sizes[0]?.measurements || {}).map((mKey) => (
                        <th key={mKey} className="py-1.5 capitalize">
                          {mKey} (in)
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sc.sizes.map((sz) => (
                      <tr key={sz.sizeLabel}>
                        <td className="py-1.5 font-bold text-slate-900">{sz.sizeLabel}</td>
                        {Object.values(sz.measurements).map((val, i) => (
                          <td key={i} className="py-1.5 text-slate-700">
                            {val}&quot;
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. FESTIVAL CAMPAIGN MANAGER */}
      {tab === 'campaigns' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 rounded-lg border border-slate-200 bg-white p-4 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900">
              Launch Seasonal / Festival Scheme
            </h3>
            <div>
              <label className="block text-slate-600 mb-1">Campaign Title</label>
              <input
                type="text"
                value={cmpName}
                onChange={(e) => setCmpName(e.target.value)}
                placeholder="Diwali Silk & Sherwani Mahotsav"
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">Promo Code</label>
                <input
                  type="text"
                  value={cmpCode}
                  onChange={(e) => setCmpCode(e.target.value.toUpperCase())}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Discount %</label>
                <input
                  type="number"
                  value={cmpDiscount}
                  onChange={(e) => setCmpDiscount(Number(e.target.value) || 10)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!cmpName.trim()) return;
                addCampaign({
                  id: uid('cmp'),
                  name: cmpName.trim(),
                  code: cmpCode,
                  discountPercent: cmpDiscount,
                  minBillAmount: 3000,
                  validFrom: '2026-12-01',
                  validTo: '2027-01-15',
                  targetTier: 'All',
                  whatsappTemplate: `Namaste {{name}}! Celebrate ${cmpName.trim()} with ${cmpDiscount}% OFF (Code: ${cmpCode}) at our showroom.`,
                  active: true,
                });
                setCmpName('');
              }}
              className="w-full rounded-md bg-slate-900 py-2 font-medium text-white cursor-pointer"
            >
              Launch Campaign
            </button>
          </div>

          <div className="lg:col-span-8 space-y-3">
            {state.campaigns.map((cmp) => {
              const sampleCust = state.customers[0];
              const personalized = cmp.whatsappTemplate.replace(
                '{{name}}',
                sampleCust?.name || 'Valued Patron'
              );
              return (
                <div
                  key={cmp.id}
                  className="rounded-lg border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-slate-500">
                      <span className="font-mono font-bold text-slate-900">{cmp.code}</span>
                      <span>·</span>
                      <span>{cmp.discountPercent}% OFF</span>
                      <span>·</span>
                      <span>Tier: {cmp.targetTier}</span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">{cmp.name}</h4>
                    <p className="text-slate-600">{personalized}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleCampaign(cmp.id)}
                      className={`rounded px-2.5 py-1 font-medium cursor-pointer ${
                        cmp.active
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {cmp.active ? 'Active' : 'Paused'}
                    </button>
                    <a
                      href={buildWhatsAppLink(sampleCust?.phone || '9825044120', personalized)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded bg-emerald-600 px-3 py-1.5 font-medium text-white hover:bg-emerald-700"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Broadcast WhatsApp</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. KARIGAR JOB WORK TRACKING */}
      {tab === 'jobwork' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 rounded-lg border border-slate-200 bg-white p-4 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900">
              Dispatch Fabric for External Job Work
            </h3>
            <div>
              <label className="block text-slate-600 mb-1">Karigar / Vendor Name</label>
              <input
                type="text"
                value={jwVendor}
                onChange={(e) => setJwVendor(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">Work Type</label>
                <select
                  value={jwWorkType}
                  onChange={(e) =>
                    setJwWorkType(
                      e.target.value as
                        | 'Embroidery'
                        | 'Block Printing'
                        | 'Dyeing'
                        | 'Stitching'
                    )
                  }
                  className="w-full rounded border border-slate-300 px-2 py-1.5"
                >
                  <option value="Embroidery">Embroidery</option>
                  <option value="Block Printing">Block Printing</option>
                  <option value="Dyeing">Dyeing</option>
                  <option value="Stitching">Stitching</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Source Roll</label>
                <select
                  value={jwRollId}
                  onChange={(e) => setJwRollId(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5"
                >
                  {state.fabricRolls.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.rollNumber}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">Meters Dispatched</label>
                <input
                  type="number"
                  step="0.25"
                  value={jwMeters}
                  onChange={(e) => setJwMeters(parseFloat(e.target.value) || 1)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Job Rate / Meter (₹)</label>
                <input
                  type="number"
                  value={jwRate}
                  onChange={(e) => setJwRate(Number(e.target.value) || 100)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const roll = state.fabricRolls.find((r) => r.id === jwRollId);
                addJobWork({
                  id: uid('jw'),
                  jobNo: `JW-2026-0${15 + state.jobWorkOrders.length}`,
                  vendorName: jwVendor,
                  vendorPhone: '9825300912',
                  workType: jwWorkType,
                  rollId: jwRollId,
                  fabricName: roll?.fabricType || 'Silk Fabric',
                  metersSent: jwMeters,
                  metersReturned: 0,
                  expectedDate: '2026-12-18',
                  ratePerMeter: jwRate,
                  status: 'in-process',
                  notes: `${jwWorkType} work dispatched from ${roll?.rollNumber}`,
                });
              }}
              className="w-full rounded-md bg-slate-900 py-2 font-medium text-white cursor-pointer"
            >
              Dispatch Job Work Challan
            </button>
          </div>

          <div className="lg:col-span-8 rounded-lg border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <th className="py-2.5 px-4 font-medium">Challan / Karigar</th>
                  <th className="py-2.5 px-4 font-medium">Work &amp; Fabric</th>
                  <th className="py-2.5 px-4 font-medium text-right">Sent / Returned</th>
                  <th className="py-2.5 px-4 font-medium text-right">Job Cost</th>
                  <th className="py-2.5 px-4 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.jobWorkOrders.map((jw) => (
                  <tr key={jw.id}>
                    <td className="py-3 px-4">
                      <p className="font-mono font-semibold text-slate-900">{jw.jobNo}</p>
                      <p className="text-slate-500">{jw.vendorName}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">
                        {jw.workType} · {jw.fabricName}
                      </p>
                      <p className="text-[11px] text-slate-500">{jw.notes}</p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      {jw.metersSent.toFixed(2)}m / {jw.metersReturned.toFixed(2)}m
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold">
                      {formatINR(jw.metersSent * jw.ratePerMeter)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {jw.status === 'returned' ? (
                        <span className="text-emerald-700 font-medium">Received Back</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            updateJobWork(jw.id, {
                              status: 'returned',
                              metersReturned: jw.metersSent,
                            })
                          }
                          className="rounded bg-slate-900 px-2.5 py-1 text-white font-medium cursor-pointer"
                        >
                          Mark Returned
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
