import React, { useState } from 'react';
import { CutPiece, BoardThickness, PartCategory, FurnitureDesign } from '../types/furniture';
import { calculateSheetYield, formatInches, inchToMm } from '../utils/cuttingListEngine';
import { optimizeSheetLayout, NestedSheet } from '../utils/sheetNestingEngine';
import { generateCuttingListPdf, exportProjectCsv } from '../utils/pdfGenerator';
import {
  Scissors,
  Layers,
  Download,
  Search,
  Plus,
  Trash2,
  Edit2,
  FileText,
  CheckCircle2,
  AlertCircle,
  Eye,
  Sliders,
} from 'lucide-react';

interface CuttingListViewerProps {
  cuttingList: CutPiece[];
  furnitureDesign: FurnitureDesign;
  onUpdateCuttingList?: (newList: CutPiece[]) => void;
}

export const CuttingListViewer: React.FC<CuttingListViewerProps> = ({
  cuttingList,
  furnitureDesign,
  onUpdateCuttingList,
}) => {
  const [activeView, setActiveView] = useState<'table' | 'sheets'>('table');
  const [thicknessFilter, setThicknessFilter] = useState<'all' | '18' | '12' | '6'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingPiece, setEditingPiece] = useState<CutPiece | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Active sheet thickness for the sheet nesting viewer
  const [sheetViewerThickness, setSheetViewerThickness] = useState<BoardThickness>(18);
  const [activeSheetIndex, setActiveSheetIndex] = useState(0);

  const yieldData = calculateSheetYield(cuttingList);
  const nestedSheets = optimizeSheetLayout(cuttingList, sheetViewerThickness);

  const filteredPieces = cuttingList.filter((piece) => {
    if (thicknessFilter === '18' && piece.thicknessMm !== 18) return false;
    if (thicknessFilter === '12' && piece.thicknessMm !== 12) return false;
    if (thicknessFilter === '6' && piece.thicknessMm !== 6) return false;
    if (categoryFilter !== 'all' && (piece.category || 'carcass') !== categoryFilter) return false;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      return (
        piece.name.toLowerCase().includes(q) ||
        piece.partType.toLowerCase().includes(q) ||
        (piece.notes && piece.notes.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const handleDeletePiece = (id: string) => {
    if (!onUpdateCuttingList) return;
    const updated = cuttingList.filter((p) => p.id !== id);
    onUpdateCuttingList(updated);
  };

  const handleSavePiece = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPiece || !onUpdateCuttingList) return;

    const exists = cuttingList.some((p) => p.id === editingPiece.id);
    let updated: CutPiece[];
    if (exists) {
      updated = cuttingList.map((p) => (p.id === editingPiece.id ? editingPiece : p));
    } else {
      updated = [editingPiece, ...cuttingList];
    }
    onUpdateCuttingList(updated);
    setEditingPiece(null);
    setIsAddModalOpen(false);
  };

  const handleOpenAddModal = () => {
    setEditingPiece({
      id: 'custom-' + Date.now(),
      name: 'Custom Filler / Panel',
      category: 'carcass',
      partType: 'custom',
      lengthInches: 24,
      widthInches: 12,
      thicknessMm: 18,
      quantity: 1,
      lengthMm: inchToMm(24),
      widthMm: inchToMm(12),
      edgeBandingSides: { l1: true, l2: false, w1: false, w2: false },
      notes: 'Manually added custom part',
      isCustom: true,
    });
    setIsAddModalOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* KPI Stats Cards (18mm, 12mm, 6mm, Edge Banding) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>18mm Plywood</span>
            <span className="text-[10px] bg-sky-950 text-sky-400 border border-sky-800 px-1.5 py-0.5 rounded font-mono">
              8ft × 4ft
            </span>
          </div>
          <div className="text-2xl font-bold text-sky-400">
            {yieldData.sheets18mm} <span className="text-xs font-normal text-slate-300">Sheets</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {yieldData.totalArea18mmSqFt} sq.ft (+ 12% kerf)
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>12mm Drawers/Core</span>
            <span className="text-[10px] bg-indigo-950 text-indigo-400 border border-indigo-800 px-1.5 py-0.5 rounded font-mono">
              8ft × 4ft
            </span>
          </div>
          <div className="text-2xl font-bold text-indigo-400">
            {yieldData.sheets12mm} <span className="text-xs font-normal text-slate-300">Sheets</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {yieldData.totalArea12mmSqFt} sq.ft
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>6mm Back Panels</span>
            <span className="text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800 px-1.5 py-0.5 rounded font-mono">
              8ft × 4ft
            </span>
          </div>
          <div className="text-2xl font-bold text-emerald-400">
            {yieldData.sheets6mm} <span className="text-xs font-normal text-slate-300">Sheets</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {yieldData.totalArea6mmSqFt} sq.ft
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>PVC Edge Banding</span>
            <span className="text-[10px] bg-amber-950 text-amber-400 border border-amber-800 px-1.5 py-0.5 rounded">
              PVC Tape
            </span>
          </div>
          <div className="text-2xl font-bold text-amber-400">
            {yieldData.edgeBandingRunningMeters} <span className="text-xs font-normal text-slate-300">Meters</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {yieldData.edgeBandingRunningFeet} running feet
          </p>
        </div>
      </div>

      {/* Main Mode Switcher & Export Header */}
      <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Table vs Sheet Optimizer View toggle */}
        <div className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs w-full sm:w-auto">
          <button
            onClick={() => setActiveView('table')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg font-semibold transition flex items-center justify-center gap-1.5 ${
              activeView === 'table' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>Cutting List Table ({cuttingList.length})</span>
          </button>
          <button
            onClick={() => setActiveView('sheets')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg font-semibold transition flex items-center justify-center gap-1.5 ${
              activeView === 'sheets' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>8×4 Sheet Diagrams & Optimizer</span>
          </button>
        </div>

        {/* Action Buttons: Add Custom Piece + Download Reports */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          {onUpdateCuttingList && (
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Custom Piece</span>
            </button>
          )}

          <button
            onClick={() => generateCuttingListPdf(furnitureDesign)}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-medium transition"
            title="Download Factory Job-card PDF"
          >
            <Download className="w-3.5 h-3.5 text-sky-400" />
            <span>Cutting PDF</span>
          </button>

          <button
            onClick={() => exportProjectCsv(furnitureDesign)}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-medium transition"
            title="Export CSV for CNC / Panel Saw"
          >
            <FileText className="w-3.5 h-3.5 text-emerald-400" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {activeView === 'table' ? (
        /* TABLE VIEW */
        <div className="space-y-3">
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/90 p-3 rounded-xl border border-slate-800 text-xs">
            {/* Thickness Filters */}
            <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto">
              <span className="text-slate-400 mr-1 font-semibold">Thickness:</span>
              {(['all', '18', '12', '6'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setThicknessFilter(t)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition ${
                    thicknessFilter === t
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {t === 'all' ? 'All Boards' : `${t}mm`}
                </button>
              ))}
            </div>

            {/* Category Filter */}
            <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto">
              <span className="text-slate-400 mr-1 font-semibold">Category:</span>
              {[
                { id: 'all', label: 'All' },
                { id: 'carcass', label: 'Carcass' },
                { id: 'shutter', label: 'Shutters' },
                { id: 'back_panel', label: 'Backing' },
                { id: 'drawer', label: 'Drawers' },
                { id: 'shelf', label: 'Shelves' },
              ].map((c) => (
                <button
                  key={c.id}
                  onClick={() => setCategoryFilter(c.id)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition ${
                    categoryFilter === c.id
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search pieces..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          {/* Cutting List Table */}
          <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-900 shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-800 text-slate-400 uppercase text-[10px] font-semibold border-b border-slate-700">
                  <tr>
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Part Description</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Thick</th>
                    <th className="py-2.5 px-3">Length (in)</th>
                    <th className="py-2.5 px-3">Width (in)</th>
                    <th className="py-2.5 px-3">Metric (mm)</th>
                    <th className="py-2.5 px-3 text-center">Qty</th>
                    <th className="py-2.5 px-3">Edge Band</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredPieces.map((piece, index) => {
                    const eb = [
                      piece.edgeBandingSides.l1 ? 'L1' : '',
                      piece.edgeBandingSides.l2 ? 'L2' : '',
                      piece.edgeBandingSides.w1 ? 'W1' : '',
                      piece.edgeBandingSides.w2 ? 'W2' : '',
                    ]
                      .filter(Boolean)
                      .join('+');

                    return (
                      <tr key={piece.id || index} className="hover:bg-slate-800/50 transition">
                        <td className="py-2.5 px-3 text-slate-500 font-mono">{index + 1}</td>
                        <td className="py-2.5 px-3 font-medium text-slate-100">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                piece.thicknessMm === 18
                                  ? 'bg-sky-400'
                                  : piece.thicknessMm === 12
                                  ? 'bg-indigo-400'
                                  : 'bg-emerald-400'
                              }`}
                            />
                            <span>{piece.name}</span>
                            {piece.isCustom && (
                              <span className="text-[9px] bg-amber-950 text-amber-300 border border-amber-800 px-1 py-0.2 rounded font-mono">
                                CUSTOM
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="uppercase text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                            {piece.category || 'carcass'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                              piece.thicknessMm === 18
                                ? 'bg-sky-950 text-sky-300 border border-sky-800'
                                : piece.thicknessMm === 12
                                ? 'bg-indigo-950 text-indigo-300 border border-indigo-800'
                                : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            }`}
                          >
                            {piece.thicknessMm}mm
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-sky-300">
                          {formatInches(piece.lengthInches)}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-sky-300">
                          {formatInches(piece.widthInches)}
                        </td>
                        <td className="py-2.5 px-3 text-slate-400 font-mono text-[11px]">
                          {piece.lengthMm} × {piece.widthMm}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="bg-slate-800 px-2 py-0.5 rounded text-amber-300 font-bold">
                            {piece.quantity}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          {eb ? (
                            <span className="text-[10px] bg-amber-950 text-amber-300 border border-amber-800 px-1.5 py-0.5 rounded font-mono">
                              {eb}
                            </span>
                          ) : (
                            <span className="text-slate-500 text-[10px]">-</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => {
                                setEditingPiece({ ...piece });
                                setIsAddModalOpen(true);
                              }}
                              className="p-1 text-slate-400 hover:text-sky-400 rounded hover:bg-slate-800 transition"
                              title="Edit Piece"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeletePiece(piece.id)}
                              className="p-1 text-slate-400 hover:text-red-400 rounded hover:bg-slate-800 transition"
                              title="Delete Piece"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* SHEET OPTIMIZER & DIAGRAM VIEW */
        <div className="space-y-4">
          {/* Thickness Tab for Sheet Optimization */}
          <div className="flex items-center justify-between bg-slate-900 p-3 rounded-xl border border-slate-800 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-semibold">Select Board Thickness:</span>
              <button
                onClick={() => {
                  setSheetViewerThickness(18);
                  setActiveSheetIndex(0);
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  sheetViewerThickness === 18 ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                18mm Carcass ({yieldData.sheets18mm} Sheets)
              </button>
              <button
                onClick={() => {
                  setSheetViewerThickness(12);
                  setActiveSheetIndex(0);
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  sheetViewerThickness === 12 ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                12mm Core ({yieldData.sheets12mm} Sheets)
              </button>
              <button
                onClick={() => {
                  setSheetViewerThickness(6);
                  setActiveSheetIndex(0);
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  sheetViewerThickness === 6 ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                6mm Backing ({yieldData.sheets6mm} Sheets)
              </button>
            </div>

            <span className="text-slate-400 font-mono text-[11px]">
              Standard Sheet: 96&quot; × 48&quot; (8ft × 4ft) | Kerf: 3.2mm
            </span>
          </div>

          {nestedSheets.length === 0 ? (
            <div className="text-center py-12 bg-slate-900 border border-slate-800 rounded-xl text-slate-400 text-xs">
              No {sheetViewerThickness}mm parts found in this furniture unit.
            </div>
          ) : (
            <div className="space-y-4">
              {/* Sheet Carousel / Selector */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                {nestedSheets.map((sh, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveSheetIndex(idx)}
                    className={`px-4 py-2 rounded-xl font-bold transition flex items-center gap-2 shrink-0 ${
                      activeSheetIndex === idx
                        ? 'bg-sky-600 text-white shadow-lg'
                        : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
                    }`}
                  >
                    <span>Sheet {sh.sheetIndex} of {nestedSheets.length}</span>
                    <span className="text-[10px] bg-slate-950/60 px-1.5 py-0.5 rounded font-mono font-normal">
                      {sh.efficiencyPercent}% yield
                    </span>
                  </button>
                ))}
              </div>

              {/* Active Sheet Diagram Card */}
              {nestedSheets[activeSheetIndex] && (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-100">
                        Plywood Sheet #{nestedSheets[activeSheetIndex].sheetIndex} ({sheetViewerThickness}mm)
                      </span>
                      <span className="bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded font-mono font-semibold text-[11px]">
                        Efficiency: {nestedSheets[activeSheetIndex].efficiencyPercent}%
                      </span>
                      <span className="text-slate-400 text-[11px]">
                        Scrap: {nestedSheets[activeSheetIndex].scrapAreaSqInches} sq.in
                      </span>
                    </div>

                    <span className="text-slate-400 font-mono text-[11px]">
                      {nestedSheets[activeSheetIndex].pieces.length} cut pieces placed
                    </span>
                  </div>

                  {/* High Precision SVG Sheet Diagram */}
                  <div className="w-full overflow-x-auto bg-slate-950 rounded-xl p-2 border border-slate-800 flex justify-center">
                    <svg
                      viewBox="0 0 96 48"
                      className="w-full max-w-4xl h-auto border-2 border-amber-600/60 rounded bg-amber-950/20 select-none"
                      style={{ minHeight: '260px' }}
                    >
                      <defs>
                        <pattern id="scrapPattern" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                          <line x1="0" y1="0" x2="0" y2="4" stroke="#475569" strokeWidth="0.5" opacity="0.3" />
                        </pattern>
                      </defs>

                      {/* Sheet Background / Scrap area */}
                      <rect x="0" y="0" width="96" height="48" fill="url(#scrapPattern)" />

                      {/* Placed Pieces */}
                      {nestedSheets[activeSheetIndex].pieces.map((p, pIdx) => {
                        const isSelectedThickness = p.thicknessMm === 18;
                        const fillCol = isSelectedThickness ? '#0284c7' : '#4f46e5';

                        return (
                          <g key={pIdx}>
                            <rect
                              x={p.x}
                              y={p.y}
                              width={p.width}
                              height={p.height}
                              fill={fillCol}
                              fillOpacity="0.35"
                              stroke={isSelectedThickness ? '#38bdf8' : '#818cf8'}
                              strokeWidth="0.35"
                              rx="0.2"
                            />
                            {/* Piece Label */}
                            <text
                              x={p.x + p.width / 2}
                              y={p.y + p.height / 2 - 0.4}
                              textAnchor="middle"
                              fill="#f8fafc"
                              fontSize="1.6"
                              fontWeight="bold"
                              fontFamily="sans-serif"
                            >
                              {p.name.length > 20 ? p.name.substring(0, 18) + '..' : p.name}
                            </text>
                            <text
                              x={p.x + p.width / 2}
                              y={p.y + p.height / 2 + 1.6}
                              textAnchor="middle"
                              fill="#cbd5e1"
                              fontSize="1.3"
                              fontFamily="monospace"
                            >
                              {p.width}&quot; × {p.height}&quot; ({p.edgeBandingCode})
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Piece Modal */}
      {isAddModalOpen && editingPiece && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-5 shadow-2xl text-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Scissors className="w-4 h-4 text-sky-400" />
              {editingPiece.isCustom ? 'Add Custom Cut Piece' : 'Edit Cut Piece Specifications'}
            </h3>

            <form onSubmit={handleSavePiece} className="space-y-3">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Part Description Name</label>
                <input
                  type="text"
                  required
                  value={editingPiece.name}
                  onChange={(e) => setEditingPiece({ ...editingPiece, name: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Category</label>
                  <select
                    value={editingPiece.category || 'carcass'}
                    onChange={(e) =>
                      setEditingPiece({ ...editingPiece, category: e.target.value as PartCategory })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200"
                  >
                    <option value="carcass">Carcass</option>
                    <option value="shutter">Shutter / Door</option>
                    <option value="back_panel">Backing Panel</option>
                    <option value="drawer">Drawer Box</option>
                    <option value="shelf">Shelf</option>
                    <option value="misc">Miscellaneous</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Board Thickness</label>
                  <select
                    value={editingPiece.thicknessMm}
                    onChange={(e) =>
                      setEditingPiece({
                        ...editingPiece,
                        thicknessMm: Number(e.target.value) as BoardThickness,
                      })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200"
                  >
                    <option value="18">18mm (Carcass & Shutters)</option>
                    <option value="12">12mm (Drawers & Core)</option>
                    <option value="6">6mm (Thin Backing & Bottoms)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Length (in)</label>
                  <input
                    type="number"
                    step="0.125"
                    required
                    value={editingPiece.lengthInches}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setEditingPiece({
                        ...editingPiece,
                        lengthInches: val,
                        lengthMm: inchToMm(val),
                      });
                    }}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Width (in)</label>
                  <input
                    type="number"
                    step="0.125"
                    required
                    value={editingPiece.widthInches}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setEditingPiece({
                        ...editingPiece,
                        widthInches: val,
                        widthMm: inchToMm(val),
                      });
                    }}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editingPiece.quantity}
                    onChange={(e) =>
                      setEditingPiece({ ...editingPiece, quantity: Number(e.target.value) })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Edge Banding Sides</label>
                <div className="grid grid-cols-4 gap-2 text-xs">
                  <label className="flex items-center gap-1.5 bg-slate-800 p-2 rounded border border-slate-700">
                    <input
                      type="checkbox"
                      checked={editingPiece.edgeBandingSides.l1}
                      onChange={(e) =>
                        setEditingPiece({
                          ...editingPiece,
                          edgeBandingSides: {
                            ...editingPiece.edgeBandingSides,
                            l1: e.target.checked,
                          },
                        })
                      }
                      className="accent-sky-500"
                    />
                    <span>L1</span>
                  </label>
                  <label className="flex items-center gap-1.5 bg-slate-800 p-2 rounded border border-slate-700">
                    <input
                      type="checkbox"
                      checked={editingPiece.edgeBandingSides.l2}
                      onChange={(e) =>
                        setEditingPiece({
                          ...editingPiece,
                          edgeBandingSides: {
                            ...editingPiece.edgeBandingSides,
                            l2: e.target.checked,
                          },
                        })
                      }
                      className="accent-sky-500"
                    />
                    <span>L2</span>
                  </label>
                  <label className="flex items-center gap-1.5 bg-slate-800 p-2 rounded border border-slate-700">
                    <input
                      type="checkbox"
                      checked={editingPiece.edgeBandingSides.w1}
                      onChange={(e) =>
                        setEditingPiece({
                          ...editingPiece,
                          edgeBandingSides: {
                            ...editingPiece.edgeBandingSides,
                            w1: e.target.checked,
                          },
                        })
                      }
                      className="accent-sky-500"
                    />
                    <span>W1</span>
                  </label>
                  <label className="flex items-center gap-1.5 bg-slate-800 p-2 rounded border border-slate-700">
                    <input
                      type="checkbox"
                      checked={editingPiece.edgeBandingSides.w2}
                      onChange={(e) =>
                        setEditingPiece({
                          ...editingPiece,
                          edgeBandingSides: {
                            ...editingPiece.edgeBandingSides,
                            w2: e.target.checked,
                          },
                        })
                      }
                      className="accent-sky-500"
                    />
                    <span>W2</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setEditingPiece(null);
                    setIsAddModalOpen(false);
                  }}
                  className="px-3 py-1.5 text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-sky-600 hover:bg-sky-500 text-white font-semibold px-4 py-1.5 rounded-lg shadow"
                >
                  Save Piece
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
