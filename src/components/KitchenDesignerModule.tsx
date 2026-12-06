import React, { useState } from 'react';
import {
  DesignImageAsset,
  FurnitureDesign,
  KitchenConfig,
  Project,
} from '../types/furniture';
import { Visualizer3D } from './Visualizer3D';
import { Visualizer2D } from './Visualizer2D';
import { DesignImagesStrip } from './DesignImagesStrip';
import { getKitchenLinearRunInches } from '../utils/cuttingListEngine';
import {
  ChefHat,
  Plus,
  Copy,
  Trash2,
  Check,
  Scissors,
  FileText,
  Minus,
  Layers,
  Palette,
} from 'lucide-react';

interface KitchenDesignerModuleProps {
  activeProject: Project;
  activeDesign: FurnitureDesign;
  activeDesignIndex: number;
  images?: DesignImageAsset[];
  onSaveImage?: (asset: DesignImageAsset) => void;
  onDeleteImage?: (id: string) => void;
  onSelectDesignIndex: (index: number) => void;
  onUpdateCurrentDesign: (updated: Partial<FurnitureDesign>) => void;
  onAddNewKitchen: (layoutType: 'straight' | 'l_shaped' | 'u_shaped') => void;
  onDuplicateCurrentDesign: () => void;
  onDeleteCurrentDesign: () => void;
  onNavigateTab: (tab: 'cutting_list' | 'quotation' | 'materials') => void;
}

const KITCHEN_COLORS = [
  { name: 'Nordic Blue', hex: '#0284c7' },
  { name: 'Sage Matte', hex: '#4d7c6f' },
  { name: 'Charcoal Slate', hex: '#334155' },
  { name: 'Pure White', hex: '#f8fafc' },
  { name: 'Warm Cream', hex: '#e7e0d3' },
  { name: 'Warm Walnut', hex: '#4a332a' },
  { name: 'Natural Oak', hex: '#b08968' },
];

export const KitchenDesignerModule: React.FC<KitchenDesignerModuleProps> = ({
  activeProject,
  activeDesign,
  activeDesignIndex,
  images = [],
  onSaveImage,
  onDeleteImage,
  onSelectDesignIndex,
  onUpdateCurrentDesign,
  onAddNewKitchen,
  onDuplicateCurrentDesign,
  onDeleteCurrentDesign,
  onNavigateTab,
}) => {
  const [viewMode2D3D, setViewMode2D3D] = useState<'3d' | '2d'>('3d');
  const [savedToast, setSavedToast] = useState(false);

  const kitchenUnits = activeProject.designs
    .map((d, idx) => ({ design: d, idx }))
    .filter((item) => item.design.type === 'kitchen');

  const kCfg: KitchenConfig = activeDesign.kitchenConfig || {
    layoutType: 'l_shaped',
    wingLeftLengthInches: 72,
    wingRightLengthInches: 72,
    countertopHeightInches: 34,
    hasLowerCabinets: true,
    lowerShuttersCount: 6,
    lowerShelvesCount: 4,
    hasWallCabinets: true,
    wallCabinetHeightInches: 28,
    wallCabinetDepthInches: 13,
    upperShuttersCount: 6,
    upperShelvesCount: 4,
    tandemDrawersCount: 3,
    sinkUnitWidthInches: 32,
    cooktopUnitWidthInches: 36,
    shutterFinish: 'acrylic',
    upperColorCode: '#f8fafc',
    countertopFinish: 'black_galaxy',
  };

  const updateKitchenConfig = (patch: Partial<KitchenConfig>) => {
    onUpdateCurrentDesign({
      kitchenConfig: {
        ...kCfg,
        ...patch,
      },
    });
  };

  const handleSaveKitchen = () => {
    onUpdateCurrentDesign({ updatedAt: new Date().toISOString() });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  if (activeDesign.type !== 'kitchen') {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto">
          <ChefHat className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-white">Modular Kitchen Designer</h2>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Create a new L-shaped, U-shaped, or Straight modular kitchen with custom inches dimensions, upper &amp; lower cabinets, and live 3D preview—or pick an existing kitchen design below.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            onClick={() => onAddNewKitchen('l_shaped')}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow"
          >
            + Create L-Shaped Kitchen
          </button>
          <button
            onClick={() => onAddNewKitchen('u_shaped')}
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow"
          >
            + Create U-Shaped Kitchen
          </button>
          <button
            onClick={() => onAddNewKitchen('straight')}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700"
          >
            + Create Straight Kitchen
          </button>
        </div>

        {kitchenUnits.length > 0 && (
          <div className="pt-4 border-t border-slate-800 max-w-md mx-auto space-y-2">
            <p className="text-xs font-semibold text-slate-300">Open Saved Kitchen Design:</p>
            <div className="flex flex-wrap justify-center gap-2">
              {kitchenUnits.map(({ design, idx }) => (
                <button
                  key={design.id}
                  onClick={() => onSelectDesignIndex(idx)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600 text-slate-200 hover:text-white text-xs font-medium transition border border-slate-700"
                >
                  {design.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const totalRunInches = getKitchenLinearRunInches(activeDesign);

  return (
    <div className="space-y-4">
      {/* Saved Kitchen Designs Switcher & Quick Creator */}
      <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full lg:w-auto pb-1 lg:pb-0 text-xs">
          <span className="text-emerald-400 text-xs font-bold mr-1 shrink-0 flex items-center gap-1">
            <ChefHat className="w-3.5 h-3.5" /> Kitchens:
          </span>
          {kitchenUnits.map(({ design, idx }) => (
            <button
              key={design.id || idx}
              onClick={() => onSelectDesignIndex(idx)}
              className={`px-3 py-1.5 rounded-xl font-medium transition flex items-center gap-1.5 shrink-0 ${
                activeDesignIndex === idx
                  ? 'bg-emerald-600 text-white font-semibold shadow-sm'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <span className="truncate max-w-[150px]">{design.name}</span>
              <span className="text-[10px] opacity-80 uppercase">
                {(design.kitchenConfig?.layoutType || 'l_shaped').replace('_', '-')}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 w-full lg:w-auto justify-between sm:justify-end overflow-x-auto">
          <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs shrink-0">
            <span className="text-slate-400 px-1.5 font-medium flex items-center gap-1">
              <Plus className="w-3 h-3" /> New:
            </span>
            <button
              onClick={() => onAddNewKitchen('l_shaped')}
              className="px-2 py-1 rounded bg-slate-700 hover:bg-emerald-600 text-slate-200 hover:text-white transition"
            >
              L-Shaped
            </button>
            <button
              onClick={() => onAddNewKitchen('u_shaped')}
              className="px-2 py-1 rounded bg-slate-700 hover:bg-emerald-600 text-slate-200 hover:text-white transition"
            >
              U-Shaped
            </button>
            <button
              onClick={() => onAddNewKitchen('straight')}
              className="px-2 py-1 rounded bg-slate-700 hover:bg-emerald-600 text-slate-200 hover:text-white transition"
            >
              Straight
            </button>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={onDuplicateCurrentDesign}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700 transition"
              title="Duplicate Kitchen Design"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onDeleteCurrentDesign}
              className="p-2 bg-slate-800 hover:bg-red-950 text-slate-400 hover:text-red-400 rounded-xl border border-slate-700 transition"
              title="Delete Kitchen Design"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Screen: Live 3D Kitchen Preview + Kitchen Configurator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Live 3D Preview */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
              <button
                onClick={() => setViewMode2D3D('3d')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  viewMode2D3D === '3d' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Live 3D Kitchen Preview
              </button>
              <button
                onClick={() => setViewMode2D3D('2d')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  viewMode2D3D === '2d' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                2D Kitchen Elevation
              </button>
            </div>

            <div className="text-xs text-emerald-400 font-mono font-bold">
              Total Run: {totalRunInches}&quot; ({Math.round((totalRunInches / 12) * 10) / 10} ft)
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

          <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl text-xs flex flex-wrap items-center justify-between gap-2 text-slate-300">
            <span>Layout: <strong className="text-emerald-400 uppercase">{kCfg.layoutType.replace('_', '-')}</strong></span>
            <span>Lower: <strong>{kCfg.hasLowerCabinets !== false ? `${kCfg.lowerShuttersCount ?? 6} Shutters, ${kCfg.tandemDrawersCount ?? 3} Drawers` : 'Off'}</strong></span>
            <span>Upper: <strong>{kCfg.hasWallCabinets ? `${kCfg.upperShuttersCount ?? 6} Shutters, ${kCfg.upperShelvesCount ?? 4} Shelves` : 'Off'}</strong></span>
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

        {/* Right: Kitchen Designer Controls */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                <ChefHat className="w-4 h-4 text-emerald-400" />
                Modular Kitchen Configurator
              </h3>
              <p className="text-[11px] text-slate-400">L-shaped, U-shaped &amp; Straight layouts in inches</p>
            </div>
            <button
              onClick={handleSaveKitchen}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 shadow transition"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{savedToast ? 'Saved!' : 'Save Kitchen'}</span>
            </button>
          </div>

          {/* Kitchen Name */}
          <div className="text-xs">
            <label className="block text-slate-400 mb-1 font-medium">Kitchen Design Name</label>
            <input
              type="text"
              value={activeDesign.name}
              onChange={(e) => onUpdateCurrentDesign({ name: e.target.value })}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Layout Selector Buttons */}
          <div className="space-y-1.5 text-xs">
            <label className="block text-slate-400 font-medium">Kitchen Layout Shape</label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'straight', label: 'Straight (I)' },
                  { id: 'l_shaped', label: 'L-Shaped' },
                  { id: 'u_shaped', label: 'U-Shaped' },
                ] as const
              ).map((lay) => (
                <button
                  key={lay.id}
                  type="button"
                  onClick={() => updateKitchenConfig({ layoutType: lay.id })}
                  className={`py-2 px-2 rounded-xl font-bold border transition ${
                    kCfg.layoutType === lay.id
                      ? 'bg-emerald-600 text-white border-emerald-400 shadow'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  {lay.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dimensions in Inches */}
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Main Wall (in)</label>
              <input
                type="number"
                min="36"
                max="240"
                step="1"
                value={activeDesign.widthInches}
                onChange={(e) => onUpdateCurrentDesign({ widthInches: Math.max(36, Number(e.target.value)) })}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 font-mono font-bold text-emerald-300"
              />
            </div>

            {(kCfg.layoutType === 'l_shaped' || kCfg.layoutType === 'u_shaped' || kCfg.layoutType === 'parallel') && (
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Left Wing (in)</label>
                <input
                  type="number"
                  min="36"
                  max="180"
                  step="1"
                  value={kCfg.wingLeftLengthInches ?? 72}
                  onChange={(e) => updateKitchenConfig({ wingLeftLengthInches: Math.max(36, Number(e.target.value)) })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 font-mono font-bold text-emerald-300"
                />
              </div>
            )}

            {kCfg.layoutType === 'u_shaped' && (
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Right Wing (in)</label>
                <input
                  type="number"
                  min="36"
                  max="180"
                  step="1"
                  value={kCfg.wingRightLengthInches ?? 72}
                  onChange={(e) => updateKitchenConfig({ wingRightLengthInches: Math.max(36, Number(e.target.value)) })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 font-mono font-bold text-emerald-300"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Counter H (in)</label>
              <input
                type="number"
                min="28"
                max="40"
                step="0.5"
                value={kCfg.countertopHeightInches || activeDesign.heightInches}
                onChange={(e) => {
                  const val = Math.max(28, Number(e.target.value));
                  onUpdateCurrentDesign({
                    heightInches: val,
                    kitchenConfig: { ...kCfg, countertopHeightInches: val },
                  });
                }}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 font-mono font-bold text-sky-300"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Base Depth (in)</label>
              <input
                type="number"
                min="18"
                max="30"
                step="0.5"
                value={activeDesign.depthInches}
                onChange={(e) => onUpdateCurrentDesign({ depthInches: Math.max(18, Number(e.target.value)) })}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 font-mono font-bold text-sky-300"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Upper H (in)</label>
              <input
                type="number"
                min="18"
                max="42"
                step="1"
                value={kCfg.wallCabinetHeightInches || 28}
                onChange={(e) => updateKitchenConfig({ wallCabinetHeightInches: Math.max(18, Number(e.target.value)) })}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 font-mono font-bold text-sky-300"
              />
            </div>
          </div>

          {/* Lower & Upper Cabinets + Drawers, Shelves & Shutters */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-400 uppercase tracking-wider text-[11px]">
                Lower &amp; Upper Cabinets
              </span>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={kCfg.hasLowerCabinets !== false}
                    onChange={(e) => updateKitchenConfig({ hasLowerCabinets: e.target.checked })}
                    className="accent-emerald-500"
                  />
                  Lower
                </label>
                <label className="flex items-center gap-1 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={kCfg.hasWallCabinets !== false}
                    onChange={(e) => updateKitchenConfig({ hasWallCabinets: e.target.checked })}
                    className="accent-sky-500"
                  />
                  Upper
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {
                    label: 'Lower Shutters',
                    val: kCfg.lowerShuttersCount ?? 6,
                    onChange: (v: number) => updateKitchenConfig({ lowerShuttersCount: Math.max(0, Math.min(16, v)) }),
                  },
                  {
                    label: 'Tandem Drawers',
                    val: kCfg.tandemDrawersCount ?? 3,
                    onChange: (v: number) => updateKitchenConfig({ tandemDrawersCount: Math.max(0, Math.min(8, v)) }),
                  },
                  {
                    label: 'Lower Shelves',
                    val: kCfg.lowerShelvesCount ?? 4,
                    onChange: (v: number) => updateKitchenConfig({ lowerShelvesCount: Math.max(0, Math.min(14, v)) }),
                  },
                  {
                    label: 'Upper Shutters',
                    val: kCfg.upperShuttersCount ?? 6,
                    onChange: (v: number) => updateKitchenConfig({ upperShuttersCount: Math.max(0, Math.min(16, v)) }),
                  },
                  {
                    label: 'Upper Shelves',
                    val: kCfg.upperShelvesCount ?? 4,
                    onChange: (v: number) => updateKitchenConfig({ upperShelvesCount: Math.max(0, Math.min(14, v)) }),
                  },
                ] as const
              ).map((ctrl) => (
                <div
                  key={ctrl.label}
                  className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5"
                >
                  <span className="text-slate-300 text-[11px]">{ctrl.label}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => ctrl.onChange(ctrl.val - 1)}
                      className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center border border-slate-700"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-5 text-center font-mono font-bold text-emerald-300">{ctrl.val}</span>
                    <button
                      type="button"
                      onClick={() => ctrl.onChange(ctrl.val + 1)}
                      className="w-5 h-5 rounded bg-slate-800 hover:bg-emerald-600 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Board Thickness & Dual-Tone Colors */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                Carcass Board
              </span>
              <div className="flex items-center gap-1.5">
                {([18, 12] as const).map((mm) => (
                  <button
                    key={mm}
                    type="button"
                    onClick={() => onUpdateCurrentDesign({ carcassBoardThickness: mm })}
                    className={`px-2.5 py-1 rounded-lg font-bold font-mono transition border ${
                      (activeDesign.carcassBoardThickness || 18) === mm
                        ? 'bg-emerald-600 text-white border-emerald-400'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    {mm}mm
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-400 mb-1 flex items-center gap-1">
                  <Palette className="w-3 h-3 text-emerald-400" /> Lower Color
                </label>
                <div className="flex flex-wrap gap-1">
                  {KITCHEN_COLORS.map((c) => (
                    <button
                      key={`l-${c.hex}`}
                      type="button"
                      onClick={() => onUpdateCurrentDesign({ colorCode: c.hex })}
                      className={`w-5 h-5 rounded-full border-2 ${
                        (activeDesign.colorCode || '').toLowerCase() === c.hex.toLowerCase()
                          ? 'border-emerald-400 scale-110'
                          : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 mb-1 flex items-center gap-1">
                  <Palette className="w-3 h-3 text-sky-400" /> Upper Color
                </label>
                <div className="flex flex-wrap gap-1">
                  {KITCHEN_COLORS.map((c) => (
                    <button
                      key={`u-${c.hex}`}
                      type="button"
                      onClick={() => updateKitchenConfig({ upperColorCode: c.hex })}
                      className={`w-5 h-5 rounded-full border-2 ${
                        (kCfg.upperColorCode || '#f8fafc').toLowerCase() === c.hex.toLowerCase()
                          ? 'border-sky-400 scale-110'
                          : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Shutter Finish</label>
                <select
                  value={kCfg.shutterFinish || 'acrylic'}
                  onChange={(e) => {
                    const sf = e.target.value as KitchenConfig['shutterFinish'];
                    onUpdateCurrentDesign({
                      externalFinish: sf === 'laminate' ? 'gloss_laminate' : sf === 'pu_lacquer' ? 'paint' : 'acrylic',
                      kitchenConfig: { ...kCfg, shutterFinish: sf },
                    });
                  }}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-slate-200"
                >
                  <option value="acrylic">High-Gloss Acrylic</option>
                  <option value="laminate">BWR Laminate</option>
                  <option value="pu_lacquer">PU Lacquer</option>
                  <option value="glass">Fluted Glass Profile</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Countertop Stone</label>
                <select
                  value={kCfg.countertopFinish || 'black_galaxy'}
                  onChange={(e) => updateKitchenConfig({ countertopFinish: e.target.value as any })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-slate-200"
                >
                  <option value="black_galaxy">Black Galaxy Granite</option>
                  <option value="carrara_white">Carrara White Quartz</option>
                  <option value="quartz_grey">Graphite Grey Quartz</option>
                  <option value="warm_beige">Beige Nano Stone</option>
                </select>
              </div>
            </div>
          </div>

          {/* Instant Actions */}
          <div className="pt-1 flex items-center gap-2">
            <button
              onClick={() => onNavigateTab('cutting_list')}
              className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow transition"
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>Kitchen Cutting List ({activeDesign.cuttingList?.length || 0})</span>
            </button>
            <button
              onClick={() => onNavigateTab('quotation')}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2 px-3 rounded-xl text-xs flex items-center gap-1 border border-slate-700 transition"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-400" />
              <span>Quote</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
