import React, { useState } from 'react';
import {
  DesignImageAsset,
  FurnitureDesign,
  FurnitureType,
  EdgeBandingThickness,
  Project,
} from '../types/furniture';
import { Visualizer3D } from './Visualizer3D';
import { Visualizer2D } from './Visualizer2D';
import { DesignImagesStrip } from './DesignImagesStrip';
import {
  Box,
  Plus,
  Copy,
  Trash2,
  Scissors,
  FileText,
  Check,
  Minus,
  Layers,
  Palette,
} from 'lucide-react';

interface FurnitureDesignerModuleProps {
  activeProject: Project;
  activeDesign: FurnitureDesign;
  activeDesignIndex: number;
  images?: DesignImageAsset[];
  onSaveImage?: (asset: DesignImageAsset) => void;
  onDeleteImage?: (id: string) => void;
  onSelectDesignIndex: (index: number) => void;
  onUpdateCurrentDesign: (updated: Partial<FurnitureDesign>) => void;
  onAddNewDesign: (type: FurnitureType) => void;
  onDuplicateCurrentDesign: () => void;
  onDeleteCurrentDesign: () => void;
  onNavigateTab: (tab: 'cutting_list' | 'quotation' | 'materials') => void;
}

const COLOR_PRESETS = [
  { name: 'Walnut', hex: '#4a332a' },
  { name: 'Oak', hex: '#b08968' },
  { name: 'Teak', hex: '#8a5a36' },
  { name: 'Slate', hex: '#334155' },
  { name: 'Navy', hex: '#1e293b' },
  { name: 'Nordic Blue', hex: '#0284c7' },
  { name: 'Sage', hex: '#4d7c6f' },
  { name: 'Pure White', hex: '#f8fafc' },
];

export const FurnitureDesignerModule: React.FC<FurnitureDesignerModuleProps> = ({
  activeProject,
  activeDesign,
  activeDesignIndex,
  images = [],
  onSaveImage,
  onDeleteImage,
  onSelectDesignIndex,
  onUpdateCurrentDesign,
  onAddNewDesign,
  onDuplicateCurrentDesign,
  onDeleteCurrentDesign,
  onNavigateTab,
}) => {
  const [viewMode2D3D, setViewMode2D3D] = useState<'3d' | '2d'>('3d');
  const [savedToast, setSavedToast] = useState(false);

  const handleSaveFeedback = () => {
    onUpdateCurrentDesign({ updatedAt: new Date().toISOString() });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  // Unified component counts helpers (shelves, drawers, doors, partitions) per furniture type
  const getComponentCounts = () => {
    switch (activeDesign.type) {
      case 'wardrobe':
        return {
          shelves: activeDesign.wardrobeConfig?.shelvesCount ?? 6,
          drawers: activeDesign.wardrobeConfig?.drawersCount ?? 2,
          doors: activeDesign.wardrobeConfig?.sections ?? 3,
          partitions: Math.max(0, (activeDesign.wardrobeConfig?.sections ?? 3) - 1),
        };
      case 'bed':
        return {
          shelves: activeDesign.bedConfig?.shelvesCount ?? 0,
          drawers: activeDesign.bedConfig?.drawersCount ?? 2,
          doors: activeDesign.bedConfig?.sideTablesCount ?? 2,
          partitions: activeDesign.bedConfig?.partitionsCount ?? 2,
        };
      case 'table':
        return {
          shelves: activeDesign.tableConfig?.shelvesCount ?? 1,
          drawers: activeDesign.tableConfig?.drawersCount ?? 2,
          doors: activeDesign.tableConfig?.doorsCount ?? 1,
          partitions: activeDesign.tableConfig?.partitionsCount ?? 1,
        };
      case 'tv_unit':
        return {
          shelves: activeDesign.tvUnitConfig?.openLedgesCount ?? 2,
          drawers: activeDesign.tvUnitConfig?.drawersCount ?? 2,
          doors: activeDesign.tvUnitConfig?.doorsCount ?? 2,
          partitions: activeDesign.tvUnitConfig?.partitionsCount ?? 2,
        };
      case 'bookshelf':
        return {
          shelves: activeDesign.bookshelfConfig?.shelvesCount ?? 6,
          drawers: 0,
          doors: activeDesign.bookshelfConfig?.hasBottomCabinet ? activeDesign.bookshelfConfig?.columnsCount || 3 : 0,
          partitions: Math.max(0, (activeDesign.bookshelfConfig?.columnsCount || 3) - 1),
        };
      default:
        return {
          shelves: activeDesign.cabinetConfig?.shelvesCount ?? 6,
          drawers: activeDesign.cabinetConfig?.drawersCount ?? 0,
          doors:
            activeDesign.cabinetConfig?.doorsCoverage === 'fully_open'
              ? 0
              : activeDesign.cabinetConfig?.doorsCount ?? activeDesign.cabinetConfig?.columnsCount ?? 2,
          partitions: Math.max(0, (activeDesign.cabinetConfig?.columnsCount ?? 2) - 1),
        };
    }
  };

  const counts = getComponentCounts();

  const updateComponentCount = (
    field: 'shelves' | 'drawers' | 'doors' | 'partitions',
    nextVal: number
  ) => {
    const val = Math.max(0, nextVal);
    if (activeDesign.type === 'wardrobe') {
      const base = activeDesign.wardrobeConfig || {
        sections: 3,
        doorsType: 'hinged' as const,
        hasLoft: false,
        loftHeightInches: 18,
        drawersCount: 2,
        hangingRodsCount: 2,
        shelvesCount: 6,
      };
      if (field === 'shelves') onUpdateCurrentDesign({ wardrobeConfig: { ...base, shelvesCount: Math.min(16, val) } });
      if (field === 'drawers') onUpdateCurrentDesign({ wardrobeConfig: { ...base, drawersCount: Math.min(8, val) } });
      if (field === 'doors') onUpdateCurrentDesign({ wardrobeConfig: { ...base, sections: Math.max(1, Math.min(6, val)) } });
      if (field === 'partitions') onUpdateCurrentDesign({ wardrobeConfig: { ...base, sections: Math.max(1, Math.min(6, val + 1)) } });
    } else if (activeDesign.type === 'table') {
      const base = activeDesign.tableConfig || {
        tableStyle: 'study' as const,
        partitionsCount: 1,
        drawersCount: 2,
        doorsCount: 1,
        shelvesCount: 1,
        hasLowerShelf: true,
        legStyle: 'panel' as const,
      };
      if (field === 'shelves') onUpdateCurrentDesign({ tableConfig: { ...base, shelvesCount: Math.min(6, val), hasLowerShelf: val > 0 } });
      if (field === 'drawers') onUpdateCurrentDesign({ tableConfig: { ...base, drawersCount: Math.min(6, val) } });
      if (field === 'doors') onUpdateCurrentDesign({ tableConfig: { ...base, doorsCount: Math.min(4, val) } });
      if (field === 'partitions') onUpdateCurrentDesign({ tableConfig: { ...base, partitionsCount: Math.min(4, val) } });
    } else if (activeDesign.type === 'bed') {
      const base = activeDesign.bedConfig || {
        bedSize: 'king' as const,
        headboardHeightInches: 48,
        hasHydraulicStorage: true,
        hasDrawersStorage: false,
        drawersCount: 2,
        hasCushionedHeadboard: true,
        sideTablesCount: 2,
      };
      if (field === 'shelves') onUpdateCurrentDesign({ bedConfig: { ...base, shelvesCount: Math.min(4, val) } });
      if (field === 'drawers') onUpdateCurrentDesign({ bedConfig: { ...base, drawersCount: Math.min(6, val), hasDrawersStorage: val > 0 } });
      if (field === 'doors') onUpdateCurrentDesign({ bedConfig: { ...base, sideTablesCount: Math.min(2, val) } });
      if (field === 'partitions') onUpdateCurrentDesign({ bedConfig: { ...base, partitionsCount: Math.max(1, Math.min(5, val)) } });
    } else if (activeDesign.type === 'tv_unit') {
      const base = activeDesign.tvUnitConfig || {
        backPanelWidthInches: activeDesign.widthInches,
        backPanelHeightInches: activeDesign.heightInches,
        baseConsoleWidthInches: Math.round(activeDesign.widthInches * 0.85),
        baseConsoleHeightInches: 12,
        baseConsoleDepthInches: 14,
        hasSlatPanels: true,
        slatWidthInches: 1.5,
        openLedgesCount: 2,
        ledProfileGrooves: true,
        tvSizeInches: 55,
      };
      if (field === 'shelves') onUpdateCurrentDesign({ tvUnitConfig: { ...base, openLedgesCount: Math.min(6, val) } });
      if (field === 'drawers') onUpdateCurrentDesign({ tvUnitConfig: { ...base, drawersCount: Math.min(6, val) } });
      if (field === 'doors') onUpdateCurrentDesign({ tvUnitConfig: { ...base, doorsCount: Math.min(6, val) } });
      if (field === 'partitions') onUpdateCurrentDesign({ tvUnitConfig: { ...base, partitionsCount: Math.min(6, val) } });
    } else if (activeDesign.type === 'bookshelf') {
      const base = activeDesign.bookshelfConfig || {
        columnsCount: 3,
        shelvesCount: 6,
        hasBottomCabinet: true,
        bottomCabinetHeightInches: 24,
        hasGlassDoors: false,
        hasAsymmetricLayout: false,
      };
      if (field === 'shelves') onUpdateCurrentDesign({ bookshelfConfig: { ...base, shelvesCount: Math.min(18, val) } });
      if (field === 'doors') onUpdateCurrentDesign({ bookshelfConfig: { ...base, hasBottomCabinet: val > 0 } });
      if (field === 'partitions') onUpdateCurrentDesign({ bookshelfConfig: { ...base, columnsCount: Math.max(1, Math.min(5, val + 1)) } });
    } else {
      const base = activeDesign.cabinetConfig || {
        columnsCount: 2,
        rowsCount: 4,
        doorsCoverage: 'bottom_closed' as const,
        adjustableShelves: true,
        skirtingHeightInches: 3.0,
      };
      if (field === 'shelves') onUpdateCurrentDesign({ cabinetConfig: { ...base, shelvesCount: Math.min(16, val) } });
      if (field === 'drawers') onUpdateCurrentDesign({ cabinetConfig: { ...base, drawersCount: Math.min(8, val) } });
      if (field === 'doors') {
        onUpdateCurrentDesign({
          cabinetConfig: {
            ...base,
            doorsCount: Math.min(6, val),
            doorsCoverage: val === 0 ? 'fully_open' : base.doorsCoverage === 'fully_open' ? 'bottom_closed' : base.doorsCoverage,
          },
        });
      }
      if (field === 'partitions') onUpdateCurrentDesign({ cabinetConfig: { ...base, columnsCount: Math.max(1, Math.min(5, val + 1)) } });
    }
  };

  return (
    <div className="space-y-4">
      {/* Unit Switcher & Quick Type Creator */}
      <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full lg:w-auto pb-1 lg:pb-0 text-xs">
          <span className="text-slate-400 text-xs font-semibold mr-1 shrink-0">Units:</span>
          {activeProject.designs.map((d, index) => (
            <button
              key={d.id || index}
              onClick={() => onSelectDesignIndex(index)}
              className={`px-3 py-1.5 rounded-xl font-medium transition flex items-center gap-1.5 shrink-0 ${
                activeDesignIndex === index
                  ? 'bg-sky-600 text-white font-semibold shadow-sm'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <span className="truncate max-w-[140px]">{d.name}</span>
              <span className="text-[10px] opacity-75">
                ({d.widthInches}&quot;×{d.heightInches}&quot;)
              </span>
            </button>
          ))}
        </div>

        {/* Create New 3D Furniture Buttons */}
        <div className="flex items-center gap-1.5 w-full lg:w-auto justify-between sm:justify-end overflow-x-auto">
          <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs shrink-0">
            <span className="text-slate-400 px-1.5 font-medium flex items-center gap-1">
              <Plus className="w-3 h-3" /> New:
            </span>
            {(
              [
                { id: 'wardrobe', label: 'Wardrobe' },
                { id: 'bed', label: 'Bed' },
                { id: 'table', label: 'Table' },
                { id: 'tv_unit', label: 'TV Unit' },
                { id: 'cabinet', label: 'Cabinet' },
                { id: 'bookshelf', label: 'Shelf' },
              ] as { id: FurnitureType; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => onAddNewDesign(item.id)}
                className="px-2 py-1 rounded bg-slate-700 hover:bg-sky-600 text-slate-200 hover:text-white transition"
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={onDuplicateCurrentDesign}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700 transition"
              title="Duplicate Unit"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onDeleteCurrentDesign}
              className="p-2 bg-slate-800 hover:bg-red-950 text-slate-400 hover:text-red-400 rounded-xl border border-slate-700 transition"
              title="Delete Unit"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Screen: Live 3D Preview + Interactive Configurator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Live 3D / 2D Preview */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
              <button
                onClick={() => setViewMode2D3D('3d')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  viewMode2D3D === '3d' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Live 3D Preview
              </button>
              <button
                onClick={() => setViewMode2D3D('2d')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  viewMode2D3D === '2d' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                2D Elevation (Inches)
              </button>
            </div>

            <div className="text-xs text-slate-400 font-mono">
              {Math.round(activeDesign.widthInches * 25.4)} × {Math.round(activeDesign.heightInches * 25.4)} × {Math.round(activeDesign.depthInches * 25.4)} mm
            </div>
          </div>

          {viewMode2D3D === '3d' ? (
            <Visualizer3D
              design={activeDesign}
              onUpdateDesign={(upd) => onUpdateCurrentDesign(upd)}
            />
          ) : (
            <Visualizer2D design={activeDesign} />
          )}

          {/* Specs Status Bar */}
          <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl text-xs flex flex-wrap items-center justify-between gap-2 text-slate-300">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
              <span>Carcass &amp; Shutters: <strong>{activeDesign.carcassBoardThickness || 18}mm</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-400" />
              <span>Back Panel: <strong>{activeDesign.backBoardThickness}mm</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span>PVC Edge Band: <strong>{activeDesign.edgeBandingThickness}mm</strong></span>
            </div>
          </div>

          {onSaveImage && onDeleteImage && (
            <DesignImagesStrip
              projectId={activeProject.id}
              designId={activeDesign.id}
              designName={activeDesign.name}
              images={images}
              onSaveImage={onSaveImage}
              onDeleteImage={onDeleteImage}
            />
          )}
        </div>

        {/* Right: 3D Furniture Parameter Controls */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                <Box className="w-4 h-4 text-sky-400" />
                3D Furniture Configurator
              </h3>
              <p className="text-[11px] text-slate-400">Custom dimensions in inches, board thickness &amp; components</p>
            </div>
            <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-sky-950 text-sky-400 border border-sky-800 font-mono">
              {activeDesign.type.replace('_', ' ')}
            </span>
          </div>

          {/* Unit Name & Type Switcher */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Furniture Name</label>
              <input
                type="text"
                value={activeDesign.name}
                onChange={(e) => onUpdateCurrentDesign({ name: e.target.value })}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-medium">Furniture Type</label>
              <select
                value={activeDesign.type}
                onChange={(e) => {
                  const newType = e.target.value as FurnitureType;
                  onUpdateCurrentDesign({
                    type: newType,
                    ...(newType === 'table' && !activeDesign.tableConfig
                      ? {
                          tableConfig: {
                            tableStyle: 'study',
                            partitionsCount: 1,
                            drawersCount: 2,
                            doorsCount: 1,
                            shelvesCount: 1,
                            hasLowerShelf: true,
                            legStyle: 'panel',
                          },
                        }
                      : {}),
                  });
                }}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100"
              >
                <option value="wardrobe">Wardrobe</option>
                <option value="bed">Bed</option>
                <option value="table">Table</option>
                <option value="tv_unit">TV Unit</option>
                <option value="cabinet">Cabinet</option>
                <option value="cabinet_shelf">Cabinet &amp; Shelf</option>
                <option value="bookshelf">Bookshelf</option>
                <option value="kitchen">Modular Kitchen</option>
              </select>
            </div>
          </div>

          {/* Width, Height, Depth in Inches */}
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1 font-medium">Width (in)</label>
              <input
                type="number"
                min="12"
                max="240"
                step="0.5"
                value={activeDesign.widthInches}
                onChange={(e) => onUpdateCurrentDesign({ widthInches: Math.max(12, Number(e.target.value)) })}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-sky-300 focus:outline-none focus:border-sky-500"
              />
              <span className="text-[10px] text-slate-500 font-mono">{Math.round(activeDesign.widthInches * 25.4)}mm</span>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1 font-medium">Height (in)</label>
              <input
                type="number"
                min="12"
                max="144"
                step="0.5"
                value={activeDesign.heightInches}
                onChange={(e) => onUpdateCurrentDesign({ heightInches: Math.max(12, Number(e.target.value)) })}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-sky-300 focus:outline-none focus:border-sky-500"
              />
              <span className="text-[10px] text-slate-500 font-mono">{Math.round(activeDesign.heightInches * 25.4)}mm</span>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1 font-medium">Depth (in)</label>
              <input
                type="number"
                min="8"
                max="96"
                step="0.5"
                value={activeDesign.depthInches}
                onChange={(e) => onUpdateCurrentDesign({ depthInches: Math.max(8, Number(e.target.value)) })}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-sky-300 focus:outline-none focus:border-sky-500"
              />
              <span className="text-[10px] text-slate-500 font-mono">{Math.round(activeDesign.depthInches * 25.4)}mm</span>
            </div>
          </div>

          {/* 18mm / 12mm Board Thickness Selector */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-sky-400" />
                Board Thickness
              </span>
              <div className="flex items-center gap-1.5">
                {([18, 12] as const).map((mm) => (
                  <button
                    key={mm}
                    type="button"
                    onClick={() => onUpdateCurrentDesign({ carcassBoardThickness: mm })}
                    className={`px-3 py-1 rounded-lg font-bold font-mono transition border ${
                      (activeDesign.carcassBoardThickness || 18) === mm
                        ? 'bg-sky-600 text-white border-sky-400 shadow'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    {mm}mm
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Back Panel Board</label>
                <select
                  value={activeDesign.backBoardThickness || 12}
                  onChange={(e) => onUpdateCurrentDesign({ backBoardThickness: Number(e.target.value) as 12 | 6 })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-slate-200"
                >
                  <option value="12">12mm Core Ply</option>
                  <option value="6">6mm Standard Back</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">PVC Edge Banding</label>
                <select
                  value={activeDesign.edgeBandingThickness || 2.0}
                  onChange={(e) => onUpdateCurrentDesign({ edgeBandingThickness: Number(e.target.value) as EdgeBandingThickness })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-slate-200"
                >
                  <option value="2.0">2.0mm High Impact</option>
                  <option value="1.0">1.0mm Standard</option>
                  <option value="0.8">0.8mm Internal</option>
                </select>
              </div>
            </div>
          </div>

          {/* Add Shelves, Drawers, Doors & Partitions */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 space-y-2.5 text-xs">
            <div className="font-semibold text-sky-400 uppercase tracking-wider text-[11px]">
              Shelves, Drawers, Doors &amp; Partitions
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { key: 'shelves', label: 'Shelves', value: counts.shelves },
                  { key: 'drawers', label: 'Drawers', value: counts.drawers },
                  { key: 'doors', label: activeDesign.type === 'bed' ? 'Side Tables' : 'Doors / Shutters', value: counts.doors },
                  { key: 'partitions', label: 'Partitions', value: counts.partitions },
                ] as const
              ).map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5"
                >
                  <span className="text-slate-300 font-medium">{item.label}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateComponentCount(item.key, item.value - 1)}
                      className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center border border-slate-700"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-5 text-center font-mono font-bold text-sky-300">{item.value}</span>
                    <button
                      type="button"
                      onClick={() => updateComponentCount(item.key, item.value + 1)}
                      className="w-6 h-6 rounded bg-slate-800 hover:bg-sky-600 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Colors & Materials */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-amber-400" />
                Color &amp; Material Finish
              </span>
              <input
                type="color"
                value={activeDesign.colorCode || '#4a332a'}
                onChange={(e) => onUpdateCurrentDesign({ colorCode: e.target.value })}
                className="w-7 h-6 rounded bg-transparent border border-slate-700 cursor-pointer"
                title="Custom Color Picker"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {COLOR_PRESETS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => onUpdateCurrentDesign({ colorCode: c.hex })}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] transition ${
                    (activeDesign.colorCode || '').toLowerCase() === c.hex.toLowerCase()
                      ? 'border-sky-400 bg-sky-950/60 text-white font-semibold'
                      : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full border border-slate-600" style={{ backgroundColor: c.hex }} />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Core Material</label>
                <select
                  value={activeDesign.materialType}
                  onChange={(e) =>
                    onUpdateCurrentDesign({
                      materialType: e.target.value as FurnitureDesign['materialType'],
                    })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-slate-200"
                >
                  <option value="bwr_marine_ply">BWR Marine Ply</option>
                  <option value="commercial_ply">Commercial MR Ply</option>
                  <option value="hdhmr">HDHMR Board</option>
                  <option value="mdf">MDF Board</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Surface Finish</label>
                <select
                  value={activeDesign.externalFinish}
                  onChange={(e) =>
                    onUpdateCurrentDesign({
                      externalFinish: e.target.value as FurnitureDesign['externalFinish'],
                    })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-slate-200"
                >
                  <option value="matt_laminate">Matt Laminate</option>
                  <option value="gloss_laminate">Gloss Laminate</option>
                  <option value="acrylic">Acrylic Finish</option>
                  <option value="veneer">Wood Veneer</option>
                  <option value="paint">PU Lacquer Paint</option>
                </select>
              </div>
            </div>
          </div>

          {/* Type-Specific Extra Options */}
          {activeDesign.type === 'table' && (
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Table Style</label>
                <select
                  value={activeDesign.tableConfig?.tableStyle || 'study'}
                  onChange={(e) =>
                    onUpdateCurrentDesign({
                      tableConfig: {
                        ...(activeDesign.tableConfig || {
                          tableStyle: 'study',
                          partitionsCount: 1,
                          drawersCount: 2,
                          doorsCount: 1,
                          shelvesCount: 1,
                          hasLowerShelf: true,
                          legStyle: 'panel',
                        }),
                        tableStyle: e.target.value as any,
                      },
                    })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200"
                >
                  <option value="study">Study / Computer Desk</option>
                  <option value="office">Executive Office Desk</option>
                  <option value="dining">Dining Table</option>
                  <option value="coffee">Center / Coffee Table</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Leg Architecture</label>
                <select
                  value={activeDesign.tableConfig?.legStyle || 'panel'}
                  onChange={(e) =>
                    onUpdateCurrentDesign({
                      tableConfig: {
                        ...(activeDesign.tableConfig || {
                          tableStyle: 'study',
                          partitionsCount: 1,
                          drawersCount: 2,
                          doorsCount: 1,
                          shelvesCount: 1,
                          hasLowerShelf: true,
                          legStyle: 'panel',
                        }),
                        legStyle: e.target.value as any,
                      },
                    })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200"
                >
                  <option value="panel">Side Panel Legs</option>
                  <option value="four_leg">Four Corner Pillar Legs</option>
                  <option value="pedestal">Box Pedestal Base</option>
                </select>
              </div>
            </div>
          )}

          {activeDesign.type === 'bed' && (
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Bed Size Standard</label>
                <select
                  value={activeDesign.bedConfig?.bedSize || 'king'}
                  onChange={(e) => {
                    const size = e.target.value as 'king' | 'queen' | 'single';
                    const dims =
                      size === 'king'
                        ? { widthInches: 76, depthInches: 82 }
                        : size === 'queen'
                        ? { widthInches: 60, depthInches: 80 }
                        : { widthInches: 38, depthInches: 76 };
                    onUpdateCurrentDesign({
                      ...dims,
                      bedConfig: {
                        ...(activeDesign.bedConfig || {
                          bedSize: 'king',
                          headboardHeightInches: 48,
                          hasHydraulicStorage: true,
                          hasDrawersStorage: false,
                          drawersCount: 2,
                          hasCushionedHeadboard: true,
                          sideTablesCount: 2,
                        }),
                        bedSize: size,
                      },
                    });
                  }}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200"
                >
                  <option value="king">King (76&quot; × 82&quot;)</option>
                  <option value="queen">Queen (60&quot; × 80&quot;)</option>
                  <option value="single">Single (38&quot; × 76&quot;)</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Headboard Height (in)</label>
                <input
                  type="number"
                  min="30"
                  max="72"
                  value={activeDesign.bedConfig?.headboardHeightInches || 48}
                  onChange={(e) =>
                    onUpdateCurrentDesign({
                      bedConfig: {
                        ...(activeDesign.bedConfig || {
                          bedSize: 'king',
                          headboardHeightInches: 48,
                          hasHydraulicStorage: true,
                          hasDrawersStorage: false,
                          drawersCount: 2,
                          hasCushionedHeadboard: true,
                          sideTablesCount: 2,
                        }),
                        headboardHeightInches: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 font-mono"
                />
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex flex-wrap items-center gap-2">
            <button
              onClick={handleSaveFeedback}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2 px-3 rounded-xl text-xs flex items-center gap-1.5 shadow transition"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{savedToast ? 'Saved Offline!' : 'Save Design'}</span>
            </button>

            <button
              onClick={() => onNavigateTab('cutting_list')}
              className="flex-1 bg-sky-600 hover:bg-sky-500 text-white font-semibold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow transition"
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>Cutting List ({activeDesign.cuttingList?.length || 0})</span>
            </button>

            <button
              onClick={() => onNavigateTab('quotation')}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2 px-3 rounded-xl text-xs flex items-center gap-1 border border-slate-700 transition"
            >
              <FileText className="w-3.5 h-3.5 text-sky-400" />
              <span>Quote</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
