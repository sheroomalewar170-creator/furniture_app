import React from 'react';
import { Customer, FurnitureDesign, FurnitureType, Project } from '../types/furniture';
import {
  Box,
  ChefHat,
  Scissors,
  Calculator,
  FileText,
  Users,
  Smartphone,
  Sparkles,
  ArrowRight,
  Layers,
  Bed,
  Tv,
  Archive,
  Table2,
  BookOpen,
} from 'lucide-react';

interface HomeScreenProps {
  activeProject: Project;
  customers: Customer[];
  onOpenFurnitureDesigner: (presetType?: FurnitureType, designIndex?: number) => void;
  onOpenKitchenDesigner: (layoutType?: 'straight' | 'l_shaped' | 'u_shaped', designIndex?: number) => void;
  onNavigateTab: (tab: 'cutting_list' | 'materials' | 'quotation' | 'customers' | 'android_apk') => void;
  onOpenAiStudio: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  activeProject,
  customers,
  onOpenFurnitureDesigner,
  onOpenKitchenDesigner,
  onNavigateTab,
  onOpenAiStudio,
}) => {
  const kitchenDesigns = activeProject.designs
    .map((d, idx) => ({ design: d, idx }))
    .filter((item) => item.design.type === 'kitchen');

  const furnitureDesigns = activeProject.designs
    .map((d, idx) => ({ design: d, idx }))
    .filter((item) => item.design.type !== 'kitchen');

  const getIconForType = (type: FurnitureType) => {
    switch (type) {
      case 'bed':
        return <Bed className="w-4 h-4 text-sky-400" />;
      case 'table':
        return <Table2 className="w-4 h-4 text-amber-400" />;
      case 'tv_unit':
        return <Tv className="w-4 h-4 text-indigo-400" />;
      case 'bookshelf':
        return <BookOpen className="w-4 h-4 text-emerald-400" />;
      case 'kitchen':
        return <ChefHat className="w-4 h-4 text-cyan-400" />;
      default:
        return <Archive className="w-4 h-4 text-sky-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero & Two New Primary Module Buttons */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/60 border border-slate-800 rounded-2xl p-5 sm:p-7 shadow-xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-400 bg-sky-950/80 border border-sky-800/70 px-2.5 py-1 rounded-full">
              <Layers className="w-3.5 h-3.5" />
              Active Project: {activeProject.name}
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Modern Furniture Designer Studio
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
              Design custom 3D furniture and modular kitchens in inches, generate 18mm/12mm/6mm 8×4 sheet cutting lists, and export client quotations.
            </p>
          </div>

          <button
            onClick={onOpenAiStudio}
            className="self-start md:self-auto flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-semibold px-4 py-2.5 rounded-xl transition shadow"
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>AI Photo-to-Design</span>
          </button>
        </div>

        {/* TWO NEW MODULE LAUNCH BUTTONS ON HOME SCREEN */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Button 1: 3D Furniture Designer */}
          <button
            onClick={() => onOpenFurnitureDesigner()}
            className="group text-left bg-gradient-to-br from-sky-600/20 via-slate-900 to-slate-900 hover:from-sky-600/30 border-2 border-sky-500/40 hover:border-sky-400 rounded-2xl p-5 transition shadow-lg hover:shadow-sky-900/30 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-12 h-12 rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-lg shadow-sky-600/30 shrink-0 group-hover:scale-105 transition">
                <Box className="w-6 h-6" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-sky-950 text-sky-300 border border-sky-800">
                Live 3D Preview
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-white flex items-center gap-2 group-hover:text-sky-300 transition">
                <span>3D Furniture Designer</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Create 3D Wardrobe, Bed, Table, TV Unit &amp; Cabinets. Customize width, height, depth (inches), 18mm/12mm board thickness, shelves, drawers, doors, partitions &amp; finishes.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {(['wardrobe', 'bed', 'table', 'tv_unit', 'cabinet'] as const).map((t) => (
                <span
                  key={t}
                  className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800/90 text-slate-300 border border-slate-700 capitalize"
                >
                  {t.replace('_', ' ')}
                </span>
              ))}
            </div>
          </button>

          {/* Button 2: Modular Kitchen Designer */}
          <button
            onClick={() => onOpenKitchenDesigner()}
            className="group text-left bg-gradient-to-br from-emerald-600/20 via-slate-900 to-slate-900 hover:from-emerald-600/30 border-2 border-emerald-500/40 hover:border-emerald-400 rounded-2xl p-5 transition shadow-lg hover:shadow-emerald-900/30 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-600/30 shrink-0 group-hover:scale-105 transition">
                <ChefHat className="w-6 h-6" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-emerald-950 text-emerald-300 border border-emerald-800">
                Save &amp; Edit 3D
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-white flex items-center gap-2 group-hover:text-emerald-300 transition">
                <span>Modular Kitchen Designer</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Build L-shaped, U-shaped &amp; Straight modular kitchens with upper/lower cabinets, drawers, shelves, shutters, custom dimensions in inches &amp; live 3D preview.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {['L-Shaped', 'U-Shaped', 'Straight', 'Upper & Lower Cabinets'].map((tag) => (
                <span
                  key={tag}
                  className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800/90 text-slate-300 border border-slate-700"
                >
                  {tag}
                </span>
              ))}
            </div>
          </button>
        </div>
      </div>

      {/* Quick Create Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Saved Furniture Designs */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Box className="w-4 h-4 text-sky-400" />
              <span>Saved 3D Furniture Units ({furnitureDesigns.length})</span>
            </h3>
            <button
              onClick={() => onOpenFurnitureDesigner('table')}
              className="text-xs text-sky-400 hover:text-sky-300 font-semibold"
            >
              + New Table / Unit
            </button>
          </div>
          <div className="divide-y divide-slate-800/80">
            {furnitureDesigns.map(({ design, idx }) => (
              <div key={design.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                    {getIconForType(design.type)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-100 truncate">{design.name}</p>
                    <p className="text-[11px] text-slate-400 font-mono">
                      {design.widthInches}&quot;W × {design.heightInches}&quot;H × {design.depthInches}&quot;D &bull; {design.carcassBoardThickness || 18}mm
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onOpenFurnitureDesigner(undefined, idx)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-sky-600 text-slate-200 hover:text-white text-xs font-semibold transition shrink-0"
                >
                  Edit 3D
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Saved Modular Kitchens */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <ChefHat className="w-4 h-4 text-emerald-400" />
              <span>Saved Kitchen Designs ({kitchenDesigns.length})</span>
            </h3>
            <button
              onClick={() => onOpenKitchenDesigner('u_shaped')}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold"
            >
              + New U-Shape / L-Shape
            </button>
          </div>
          {kitchenDesigns.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">
              No kitchen units in this project yet. Tap &ldquo;Modular Kitchen Designer&rdquo; above to create one.
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {kitchenDesigns.map(({ design, idx }) => (
                <div key={design.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-emerald-950/60 border border-emerald-800/50 flex items-center justify-center shrink-0">
                      <ChefHat className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-100 truncate">{design.name}</p>
                      <p className="text-[11px] text-slate-400 font-mono uppercase">
                        {(design.kitchenConfig?.layoutType || 'l_shaped').replace('_', '-')} &bull; {design.widthInches}&quot; Run &bull; {design.carcassBoardThickness || 18}mm
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => onOpenKitchenDesigner(undefined, idx)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600 text-slate-200 hover:text-white text-xs font-semibold transition shrink-0"
                  >
                    Edit Kitchen
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Existing Tools Quick Navigation Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <button
          onClick={() => onNavigateTab('cutting_list')}
          className="bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl p-3.5 text-left transition space-y-1.5"
        >
          <Scissors className="w-5 h-5 text-sky-400" />
          <div className="text-xs font-bold text-slate-100">Cutting List &amp; 8×4</div>
          <div className="text-[11px] text-slate-400">18/12/6mm sheet optimizer</div>
        </button>

        <button
          onClick={() => onNavigateTab('materials')}
          className="bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl p-3.5 text-left transition space-y-1.5"
        >
          <Calculator className="w-5 h-5 text-indigo-400" />
          <div className="text-xs font-bold text-slate-100">Material Calculator</div>
          <div className="text-[11px] text-slate-400">Plywood, hinges &amp; labor</div>
        </button>

        <button
          onClick={() => onNavigateTab('quotation')}
          className="bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl p-3.5 text-left transition space-y-1.5"
        >
          <FileText className="w-5 h-5 text-amber-400" />
          <div className="text-xs font-bold text-slate-100">Quotation &amp; PDF</div>
          <div className="text-[11px] text-slate-400">GST, invoice &amp; WhatsApp</div>
        </button>

        <button
          onClick={() => onNavigateTab('customers')}
          className="bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl p-3.5 text-left transition space-y-1.5"
        >
          <Users className="w-5 h-5 text-emerald-400" />
          <div className="text-xs font-bold text-slate-100">Customers ({customers.length})</div>
          <div className="text-[11px] text-slate-400">CRM &amp; site addresses</div>
        </button>

        <button
          onClick={() => onNavigateTab('android_apk')}
          className="bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl p-3.5 text-left transition space-y-1.5 col-span-2 sm:col-span-1"
        >
          <Smartphone className="w-5 h-5 text-emerald-400" />
          <div className="text-xs font-bold text-slate-100">Android APK &amp; ZIP</div>
          <div className="text-[11px] text-slate-400">Kotlin + Compose project</div>
        </button>
      </div>
    </div>
  );
};
