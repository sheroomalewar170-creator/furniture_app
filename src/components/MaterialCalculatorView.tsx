import React, { useState } from 'react';
import { FurnitureDesign, MaterialCostItem } from '../types/furniture';
import { calculateMaterialEstimate, DEFAULT_RATES, MaterialRates } from '../utils/materialCalculator';
import { generateMaterialEstimatePdf } from '../utils/pdfGenerator';
import { Calculator, DollarSign, Sliders, RefreshCw, Check, Download } from 'lucide-react';

interface MaterialCalculatorViewProps {
  design: FurnitureDesign;
}

export const MaterialCalculatorView: React.FC<MaterialCalculatorViewProps> = ({ design }) => {
  const [rates, setRates] = useState<MaterialRates>(DEFAULT_RATES);
  const [showRatesEditor, setShowRatesEditor] = useState(false);

  const items = calculateMaterialEstimate(design, rates);
  const totalCost = items.reduce((acc, it) => acc + it.amount, 0);

  const categoryTotals = {
    plywood: items.filter((i) => i.category === 'plywood').reduce((a, b) => a + b.amount, 0),
    laminate: items.filter((i) => i.category === 'laminate').reduce((a, b) => a + b.amount, 0),
    hardware: items.filter((i) => i.category === 'hardware').reduce((a, b) => a + b.amount, 0),
    edge_band: items.filter((i) => i.category === 'edge_band').reduce((a, b) => a + b.amount, 0),
    labor: items.filter((i) => i.category === 'labor').reduce((a, b) => a + b.amount, 0),
    misc: items.filter((i) => i.category === 'misc').reduce((a, b) => a + b.amount, 0),
  };

  return (
    <div className="space-y-4">
      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl shadow-sm">
          <span className="text-xs text-slate-400">Total Material + Labor</span>
          <div className="text-2xl font-bold text-emerald-400 mt-1">
            ${totalCost.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-400">All materials & labor included</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl shadow-sm">
          <span className="text-xs text-slate-400">Plywood (18mm, 12mm, 6mm)</span>
          <div className="text-2xl font-bold text-sky-400 mt-1">
            ${categoryTotals.plywood.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-400">
            {totalCost > 0 ? Math.round((categoryTotals.plywood / totalCost) * 100) : 0}% of total estimate
          </span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl shadow-sm">
          <span className="text-xs text-slate-400">Hardware & Fittings</span>
          <div className="text-2xl font-bold text-indigo-400 mt-1">
            ${categoryTotals.hardware.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-400">Hinges, channels & handles</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl shadow-sm">
          <span className="text-xs text-slate-400">Carpentry Fabrication</span>
          <div className="text-2xl font-bold text-amber-400 mt-1">
            ${categoryTotals.labor.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-400">Pressing & erection charges</span>
        </div>
      </div>

      {/* Rate Customization & PDF Action Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <Sliders className="w-4 h-4 text-sky-400" />
          <span>Local Market Material & Labor Rates:</span>
          <span className="text-slate-400">Match your local timber and hardware supplier</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowRatesEditor(!showRatesEditor)}
            className="text-sky-400 hover:text-sky-300 font-medium px-3 py-1.5 bg-slate-800 rounded-lg border border-slate-700 transition"
          >
            {showRatesEditor ? 'Hide Rates Editor' : 'Edit Unit Rates'}
          </button>
          <button
            onClick={() => generateMaterialEstimatePdf(design)}
            className="flex items-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white font-semibold px-3 py-1.5 rounded-lg shadow transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Material BOM PDF</span>
          </button>
        </div>
      </div>

      {showRatesEditor && (
        <div className="bg-slate-900 border border-sky-800/60 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-slate-400 mb-1">18mm Plywood (per 8x4 sheet)</label>
            <input
              type="number"
              value={rates.plywood18mmPerSheet}
              onChange={(e) => setRates({ ...rates, plywood18mmPerSheet: Number(e.target.value) })}
              className="w-full bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-slate-100 font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">12mm Plywood (per 8x4 sheet)</label>
            <input
              type="number"
              value={rates.plywood12mmPerSheet}
              onChange={(e) => setRates({ ...rates, plywood12mmPerSheet: Number(e.target.value) })}
              className="w-full bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-slate-100 font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">6mm Plywood (per 8x4 sheet)</label>
            <input
              type="number"
              value={rates.plywood6mmPerSheet}
              onChange={(e) => setRates({ ...rates, plywood6mmPerSheet: Number(e.target.value) })}
              className="w-full bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-slate-100 font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">External Decorative Laminate</label>
            <input
              type="number"
              value={rates.laminateExternalPerSheet}
              onChange={(e) => setRates({ ...rates, laminateExternalPerSheet: Number(e.target.value) })}
              className="w-full bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-slate-100 font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Auto-Hinges (per pair)</label>
            <input
              type="number"
              value={rates.autoHingesPair}
              onChange={(e) => setRates({ ...rates, autoHingesPair: Number(e.target.value) })}
              className="w-full bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-slate-100 font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Telescopic Slides (per pair)</label>
            <input
              type="number"
              value={rates.telescopicChannelPair}
              onChange={(e) => setRates({ ...rates, telescopicChannelPair: Number(e.target.value) })}
              className="w-full bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-slate-100 font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Carpentry Labor (per sq.ft)</label>
            <input
              type="number"
              value={rates.carpentryLaborPerSqFt}
              onChange={(e) => setRates({ ...rates, carpentryLaborPerSqFt: Number(e.target.value) })}
              className="w-full bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-slate-100 font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Hydraulic Bed Lift Kit</label>
            <input
              type="number"
              value={rates.bedHydraulicKit}
              onChange={(e) => setRates({ ...rates, bedHydraulicKit: Number(e.target.value) })}
              className="w-full bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-slate-100 font-mono"
            />
          </div>
        </div>
      )}

      {/* Itemized Materials Table */}
      <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-900 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-800 text-slate-400 uppercase text-[10px] font-semibold border-b border-slate-700">
              <tr>
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Material / Description</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3 text-right">Qty</th>
                <th className="py-2.5 px-3">Unit</th>
                <th className="py-2.5 px-3 text-right">Unit Rate ($)</th>
                <th className="py-2.5 px-3 text-right">Amount ($)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {items.map((it, idx) => (
                <tr key={idx} className="hover:bg-slate-800/50 transition">
                  <td className="py-2.5 px-3 text-slate-500 font-mono">{idx + 1}</td>
                  <td className="py-2.5 px-3 font-medium text-slate-200">{it.name}</td>
                  <td className="py-2.5 px-3">
                    <span className="uppercase text-[9px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-mono">
                      {it.category}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-sky-400">
                    {it.quantity}
                  </td>
                  <td className="py-2.5 px-3 text-slate-400 text-[11px]">{it.unit}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-300">
                    ${it.rate.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-400">
                    ${it.amount.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-800/90 font-semibold text-slate-200 border-t border-slate-700">
              <tr>
                <td colSpan={6} className="py-3 px-3 text-right uppercase text-[11px] text-slate-300">
                  Total Bill of Materials:
                </td>
                <td className="py-3 px-3 text-right font-bold text-base text-emerald-400">
                  ${totalCost.toLocaleString()}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
