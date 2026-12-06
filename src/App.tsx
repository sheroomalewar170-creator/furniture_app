import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  FurnitureDesign,
  FurnitureType,
  Project,
  Customer,
  CutPiece,
  Estimate,
  DesignImageAsset,
} from './types/furniture';
import {
  getProjects,
  getCustomers,
  getEstimates,
  getActiveProjectId,
  setActiveProjectId,
  INITIAL_PROJECTS,
} from './utils/storage';
import {
  loadOfflineSnapshot,
  persistProjectsLocally,
  persistCustomersLocally,
  persistEstimatesLocally,
  saveDesignImageLocally,
  deleteDesignImageLocally,
  persistSyncMeta,
  mergeProjectsNonDestructive,
  mergeRecordsNonDestructive,
  SyncMetaState,
} from './utils/offlineDb';
import { generateCuttingList } from './utils/cuttingListEngine';
import {
  generateCuttingListPdf,
  generateMaterialEstimatePdf,
  generateProjectDesignReportPdf,
  exportProjectCsv,
} from './utils/pdfGenerator';
import { useOnlineStatus } from './hooks/useOfflineSync';
import { HomeScreen } from './components/HomeScreen';
import { FurnitureDesignerModule } from './components/FurnitureDesignerModule';
import { KitchenDesignerModule } from './components/KitchenDesignerModule';
import { CuttingListViewer } from './components/CuttingListViewer';
import { MaterialCalculatorView } from './components/MaterialCalculatorView';
import { QuotationView } from './components/QuotationView';
import { CustomerManager } from './components/CustomerManager';
import { AndroidProjectHub } from './components/AndroidProjectHub';
import { AiStudioModal } from './components/AiStudioModal';
import { CloudSyncModal } from './components/CloudSyncModal';
import {
  Home,
  Box,
  ChefHat,
  Scissors,
  Calculator,
  FileText,
  Users,
  Smartphone,
  Sparkles,
  Plus,
  ChevronDown,
  Check,
  Download,
  Upload,
  FileSpreadsheet,
  Wifi,
  WifiOff,
  Trash2,
} from 'lucide-react';

type ActiveTab =
  | 'home'
  | 'designer'
  | 'kitchen_designer'
  | 'cutting_list'
  | 'materials'
  | 'quotation'
  | 'customers'
  | 'android_apk';

export default function App() {
  const [projects, setProjects] = useState<Project[]>(getProjects);
  const [customers, setCustomers] = useState<Customer[]>(getCustomers);
  const [estimates, setEstimates] = useState<Estimate[]>(getEstimates);
  const [images, setImages] = useState<DesignImageAsset[]>([]);
  const [syncMeta, setSyncMeta] = useState<SyncMetaState>({
    syncKey: 'my-studio-workspace',
    cloudSyncEnabled: false,
    lastSyncedAt: null,
    lastLocalSavedAt: null,
    pendingChangesCount: 0,
  });

  const [activeProjectId, setActiveId] = useState<string>(getActiveProjectId);
  const [activeDesignIndex, setActiveDesignIndex] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isProjectDropdownOpen, setIsProjectDropdownOpen] = useState(false);
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [showNewProjectInput, setShowNewProjectInput] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [reportsDropdownOpen, setReportsDropdownOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const { isOnline, checkConnectivity } = useOnlineStatus();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hydratedRef = useRef(false);

  // Hydrate full offline state from IndexedDB (projects, customers, estimates, local images, sync meta)
  useEffect(() => {
    let mounted = true;
    loadOfflineSnapshot().then((snap) => {
      if (!mounted) return;
      setProjects(snap.projects);
      setCustomers(snap.customers);
      setEstimates(snap.estimates);
      setImages(snap.images);
      setSyncMeta(snap.meta);
      hydratedRef.current = true;
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Capture Android PWA install event
  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const triggerInstall = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
    } else {
      setActiveTab('android_apk');
    }
  };

  // Active Project & Design resolution
  const activeProject =
    projects.find((p) => p.id === activeProjectId) || projects[0] || INITIAL_PROJECTS[0];
  const activeDesign: FurnitureDesign =
    activeProject.designs[activeDesignIndex] || activeProject.designs[0];

  // Automatic local persistence to localStorage + IndexedDB on every state update
  useEffect(() => {
    if (!hydratedRef.current) return;
    void persistProjectsLocally(projects).then((savedAt) => {
      setSyncMeta((prev) => {
        const next = { ...prev, lastLocalSavedAt: savedAt };
        void persistSyncMeta(next);
        return next;
      });
    });
  }, [projects]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    void persistCustomersLocally(customers).then((savedAt) => {
      setSyncMeta((prev) => {
        const next = { ...prev, lastLocalSavedAt: savedAt };
        void persistSyncMeta(next);
        return next;
      });
    });
  }, [customers]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    void persistEstimatesLocally(estimates).then((savedAt) => {
      setSyncMeta((prev) => {
        const next = { ...prev, lastLocalSavedAt: savedAt };
        void persistSyncMeta(next);
        return next;
      });
    });
  }, [estimates]);

  const handleUpdateSyncMeta = useCallback((patch: Partial<SyncMetaState>) => {
    setSyncMeta((prev) => {
      const next = { ...prev, ...patch };
      void persistSyncMeta(next);
      return next;
    });
  }, []);

  // Optional non-destructive cloud synchronization (NEVER deletes local records)
  const triggerCloudSync = useCallback(async () => {
    if (!isOnline || syncing) return;
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await fetch('/api/sync/exchange', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          syncKey: syncMeta.syncKey,
          projects,
          customers,
          estimates,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Sync failed');
      }

      // Non-destructive merge: keeps ALL local data and merges newer/additional remote records
      const mergedProjects = mergeProjectsNonDestructive(
        projects,
        Array.isArray(data.projects) ? data.projects : []
      );
      const mergedCustomers = mergeRecordsNonDestructive(
        customers,
        Array.isArray(data.customers) ? data.customers : []
      );
      const mergedEstimates = mergeRecordsNonDestructive(
        estimates,
        Array.isArray(data.estimates) ? data.estimates : []
      );

      setProjects(mergedProjects);
      setCustomers(mergedCustomers);
      setEstimates(mergedEstimates);

      const syncedAt = data.syncedAt || new Date().toISOString();
      handleUpdateSyncMeta({ lastSyncedAt: syncedAt, pendingChangesCount: 0 });
      setSyncMessage('Synced non-destructively. All local designs & customer data preserved.');
    } catch (err: any) {
      setSyncMessage(err?.message || 'Unable to reach cloud sync right now. Local data stays safe.');
    } finally {
      setSyncing(false);
    }
  }, [isOnline, syncing, syncMeta.syncKey, projects, customers, estimates, handleUpdateSyncMeta]);

  // Optional automatic sync when online & enabled
  useEffect(() => {
    if (hydratedRef.current && isOnline && syncMeta.cloudSyncEnabled && !syncing) {
      void triggerCloudSync();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline, syncMeta.cloudSyncEnabled]);

  const handleSaveLocalImage = useCallback((asset: DesignImageAsset) => {
    setImages((prev) => [asset, ...prev]);
    void saveDesignImageLocally(asset);
  }, []);

  const handleDeleteLocalImage = useCallback((id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
    void deleteDesignImageLocally(id);
  }, []);

  const handleSaveEstimate = useCallback((est: Estimate) => {
    setEstimates((prev) => {
      const idx = prev.findIndex((e) => e.id === est.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...est, updatedAt: new Date().toISOString() };
        return next;
      }
      return [{ ...est, updatedAt: new Date().toISOString() }, ...prev];
    });
  }, []);

  const handleDeleteEstimate = useCallback((id: string) => {
    setEstimates((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const updateCurrentDesign = (updated: Partial<FurnitureDesign>) => {
    const newDesigns = [...activeProject.designs];
    const target = { ...activeDesign, ...updated, updatedAt: new Date().toISOString() };
    if (!updated.cuttingList) {
      target.cuttingList = generateCuttingList(target);
    }
    newDesigns[activeDesignIndex] = target;

    const newProjects = projects.map((p) =>
      p.id === activeProject.id
        ? { ...p, designs: newDesigns, updatedAt: new Date().toISOString() }
        : p
    );
    setProjects(newProjects);
  };

  const handleUpdateCuttingList = (newList: CutPiece[]) => {
    updateCurrentDesign({ cuttingList: newList });
  };

  const buildNewDesignObject = (
    type: FurnitureType,
    kitchenLayout: 'straight' | 'l_shaped' | 'u_shaped' = 'l_shaped'
  ): FurnitureDesign => {
    const defaultDimensions: Record<string, { w: number; h: number; d: number }> = {
      wardrobe: { w: 72, h: 84, d: 24 },
      kitchen: { w: 96, h: 34, d: 24 },
      tv_unit: { w: 84, h: 72, d: 14 },
      cabinet: { w: 48, h: 78, d: 16 },
      cabinet_shelf: { w: 48, h: 78, d: 16 },
      bed: { w: 76, h: 16, d: 82 },
      bookshelf: { w: 48, h: 78, d: 14 },
      table: { w: 54, h: 30, d: 28 },
    };

    const dims = defaultDimensions[type] || { w: 60, h: 72, d: 20 };
    const kitchenTitle =
      kitchenLayout === 'u_shaped'
        ? 'U-Shaped Modular Kitchen'
        : kitchenLayout === 'straight'
        ? 'Straight Modular Kitchen'
        : 'L-Shaped Modular Kitchen';

    const newDesign: FurnitureDesign = {
      id: 'des-' + Date.now(),
      projectId: activeProject.id,
      name:
        type === 'kitchen'
          ? kitchenTitle
          : `New ${type.replace('_', ' ').toUpperCase()} Unit`,
      type,
      widthInches: dims.w,
      heightInches: dims.h,
      depthInches: dims.d,
      carcassBoardThickness: 18,
      backBoardThickness: 12,
      edgeBandingThickness: 2.0,
      materialType: 'bwr_marine_ply',
      externalFinish: type === 'kitchen' ? 'acrylic' : 'matt_laminate',
      colorCode: type === 'kitchen' ? '#0284c7' : '#4a332a',
      wardrobeConfig:
        type === 'wardrobe'
          ? {
              sections: 3,
              doorsType: 'hinged',
              hasLoft: false,
              loftHeightInches: 18,
              drawersCount: 2,
              hangingRodsCount: 2,
              shelvesCount: 6,
            }
          : undefined,
      kitchenConfig:
        type === 'kitchen'
          ? {
              layoutType: kitchenLayout,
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
            }
          : undefined,
      tvUnitConfig:
        type === 'tv_unit'
          ? {
              backPanelWidthInches: 84,
              backPanelHeightInches: 72,
              baseConsoleWidthInches: 72,
              baseConsoleHeightInches: 12,
              baseConsoleDepthInches: 14,
              hasSlatPanels: true,
              slatWidthInches: 1.5,
              openLedgesCount: 2,
              ledProfileGrooves: true,
              tvSizeInches: 55,
              drawersCount: 2,
              doorsCount: 2,
              partitionsCount: 2,
            }
          : undefined,
      bedConfig:
        type === 'bed'
          ? {
              bedSize: 'king',
              headboardHeightInches: 48,
              hasHydraulicStorage: true,
              hasDrawersStorage: false,
              drawersCount: 2,
              hasCushionedHeadboard: true,
              sideTablesCount: 2,
              shelvesCount: 0,
              partitionsCount: 2,
            }
          : undefined,
      bookshelfConfig:
        type === 'bookshelf'
          ? {
              columnsCount: 3,
              shelvesCount: 6,
              hasBottomCabinet: true,
              bottomCabinetHeightInches: 24,
              hasGlassDoors: false,
              hasAsymmetricLayout: false,
            }
          : undefined,
      cabinetConfig:
        type === 'cabinet' || type === 'cabinet_shelf'
          ? {
              columnsCount: 2,
              rowsCount: 4,
              doorsCoverage: 'bottom_closed',
              adjustableShelves: true,
              skirtingHeightInches: 3.0,
              drawersCount: 2,
              shelvesCount: 6,
              doorsCount: 2,
            }
          : undefined,
      tableConfig:
        type === 'table'
          ? {
              tableStyle: 'study',
              partitionsCount: 1,
              drawersCount: 2,
              doorsCount: 1,
              shelvesCount: 1,
              hasLowerShelf: true,
              legStyle: 'panel',
            }
          : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    newDesign.cuttingList = generateCuttingList(newDesign);
    return newDesign;
  };

  const handleAddNewDesign = (
    type: FurnitureType,
    kitchenLayout: 'straight' | 'l_shaped' | 'u_shaped' = 'l_shaped'
  ) => {
    const newDesign = buildNewDesignObject(type, kitchenLayout);
    const updatedDesigns = [...activeProject.designs, newDesign];
    const newProjects = projects.map((p) =>
      p.id === activeProject.id ? { ...p, designs: updatedDesigns, updatedAt: new Date().toISOString() } : p
    );
    setProjects(newProjects);
    setActiveDesignIndex(updatedDesigns.length - 1);
  };

  const handleDuplicateCurrentDesign = () => {
    const copy: FurnitureDesign = {
      ...activeDesign,
      id: 'des-' + Date.now(),
      name: `${activeDesign.name} (Copy)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    copy.cuttingList = generateCuttingList(copy);
    const updatedDesigns = [...activeProject.designs, copy];
    setProjects(
      projects.map((p) =>
        p.id === activeProject.id
          ? { ...p, designs: updatedDesigns, updatedAt: new Date().toISOString() }
          : p
      )
    );
    setActiveDesignIndex(updatedDesigns.length - 1);
  };

  const handleDeleteCurrentDesign = () => {
    if (activeProject.designs.length <= 1) {
      return;
    }
    const updatedDesigns = activeProject.designs.filter((_, idx) => idx !== activeDesignIndex);
    setProjects(
      projects.map((p) =>
        p.id === activeProject.id
          ? { ...p, designs: updatedDesigns, updatedAt: new Date().toISOString() }
          : p
      )
    );
    setActiveDesignIndex(0);
  };

  const handleOpenFurnitureDesigner = (presetType?: FurnitureType, designIndex?: number) => {
    if (typeof designIndex === 'number') {
      setActiveDesignIndex(designIndex);
    } else if (presetType) {
      handleAddNewDesign(presetType);
    } else if (activeDesign.type === 'kitchen') {
      const nonKitchenIdx = activeProject.designs.findIndex((d) => d.type !== 'kitchen');
      if (nonKitchenIdx >= 0) {
        setActiveDesignIndex(nonKitchenIdx);
      }
    }
    setActiveTab('designer');
  };

  const handleOpenKitchenDesigner = (
    layoutType?: 'straight' | 'l_shaped' | 'u_shaped',
    designIndex?: number
  ) => {
    if (typeof designIndex === 'number') {
      setActiveDesignIndex(designIndex);
    } else if (layoutType) {
      handleAddNewDesign('kitchen', layoutType);
    } else if (activeDesign.type !== 'kitchen') {
      const existingKitchenIdx = activeProject.designs.findIndex((d) => d.type === 'kitchen');
      if (existingKitchenIdx >= 0) {
        setActiveDesignIndex(existingKitchenIdx);
      }
    }
    setActiveTab('kitchen_designer');
  };

  const handleCreateNewProject = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const name = newProjectTitle.trim() || `Project #${projects.length + 1}`;
    const projId = 'proj-' + Date.now();
    const initialWardrobe = buildNewDesignObject('wardrobe');
    initialWardrobe.projectId = projId;
    initialWardrobe.name = 'Master Bed Wardrobe';
    initialWardrobe.cuttingList = generateCuttingList(initialWardrobe);

    const newProj: Project = {
      id: projId,
      name,
      description: 'Custom modular woodwork and interior fit-out',
      designs: [initialWardrobe],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const next = [...projects, newProj];
    setProjects(next);
    setActiveId(newProj.id);
    setActiveProjectId(newProj.id);
    setActiveDesignIndex(0);
    setNewProjectTitle('');
    setShowNewProjectInput(false);
    setIsProjectDropdownOpen(false);
  };

  const handleDeleteProject = (projId: string) => {
    if (projects.length <= 1) return;
    const next = projects.filter((p) => p.id !== projId);
    setProjects(next);
    if (activeProject.id === projId && next[0]) {
      setActiveId(next[0].id);
      setActiveProjectId(next[0].id);
      setActiveDesignIndex(0);
    }
  };

  // Export JSON backup for offline storage safety
  const handleExportJsonBackup = () => {
    const data = JSON.stringify({ projects, customers, estimates, version: '3.0.0' }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ModernFurnitureDesigner_Backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Restore JSON backup (non-destructive merge)
  const handleImportJsonBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.projects && Array.isArray(parsed.projects)) {
          setProjects((prev) => mergeProjectsNonDestructive(prev, parsed.projects));
        }
        if (parsed.customers && Array.isArray(parsed.customers)) {
          setCustomers((prev) => mergeRecordsNonDestructive(prev, parsed.customers));
        }
        if (parsed.estimates && Array.isArray(parsed.estimates)) {
          setEstimates((prev) => mergeRecordsNonDestructive(prev, parsed.estimates));
        }
        setSyncMessage('Local backup imported and merged non-destructively.');
      } catch (err) {
        console.error('Failed to parse backup JSON file.', err);
      }
    };
    reader.readAsText(file);
  };

  const totalDesignCount = projects.reduce((acc, p) => acc + (p.designs?.length || 0), 0);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-sky-500 selection:text-white">
      {/* Top Application Bar (Material 3 Header) */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 sm:gap-3 shadow-md">
        {/* Brand & Project Selector */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            onClick={() => setActiveTab('home')}
            className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center shadow-md shadow-sky-500/20 shrink-0 hover:scale-105 transition"
            title="Go to Home Screen"
          >
            <Box className="w-5 h-5 text-white" />
          </button>

          <div className="relative min-w-0">
            <button
              onClick={() => setIsProjectDropdownOpen(!isProjectDropdownOpen)}
              className="flex items-center gap-1.5 text-left group"
            >
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 block">
                  Modern Furniture Designer
                </span>
                <span className="text-xs sm:text-sm font-bold text-slate-100 flex items-center gap-1 group-hover:text-sky-300 transition">
                  <span className="max-w-[120px] sm:max-w-[220px] truncate">{activeProject.name}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-300 shrink-0" />
                </span>
              </div>
            </button>

            {isProjectDropdownOpen && (
              <div className="absolute left-0 top-full mt-2 w-80 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl py-2 z-50 text-xs">
                <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800 flex items-center justify-between">
                  <span>Saved Local Projects ({projects.length})</span>
                  <span className="text-[10px] text-emerald-400 font-normal">Offline Ready</span>
                </div>
                <div className="max-h-52 overflow-y-auto divide-y divide-slate-800/60">
                  {projects.map((proj) => (
                    <div
                      key={proj.id}
                      className={`w-full px-3 py-2 flex items-center justify-between gap-2 hover:bg-slate-800 transition ${
                        proj.id === activeProject.id ? 'bg-sky-950/50 text-sky-400 font-semibold' : 'text-slate-300'
                      }`}
                    >
                      <button
                        onClick={() => {
                          setActiveId(proj.id);
                          setActiveProjectId(proj.id);
                          setActiveDesignIndex(0);
                          setIsProjectDropdownOpen(false);
                        }}
                        className="flex-1 text-left flex items-center justify-between min-w-0 gap-1.5"
                      >
                        <span className="truncate">{proj.name}</span>
                        {proj.id === activeProject.id && <Check className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                      </button>
                      {projects.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteProject(proj.id)}
                          className="p-1 text-slate-500 hover:text-red-400 rounded shrink-0"
                          title="Delete Project"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="p-2 border-t border-slate-800 flex flex-col gap-1.5">
                  {showNewProjectInput ? (
                    <form onSubmit={handleCreateNewProject} className="flex gap-1.5">
                      <input
                        type="text"
                        autoFocus
                        value={newProjectTitle}
                        onChange={(e) => setNewProjectTitle(e.target.value)}
                        placeholder="e.g. Skyline Flat 402"
                        className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-slate-100 text-xs"
                      />
                      <button
                        type="submit"
                        className="bg-sky-600 hover:bg-sky-500 text-white px-2.5 py-1 rounded-lg font-semibold"
                      >
                        Add
                      </button>
                    </form>
                  ) : (
                    <button
                      onClick={() => setShowNewProjectInput(true)}
                      className="flex items-center gap-1.5 w-full bg-sky-600 hover:bg-sky-500 text-white font-medium px-3 py-1.5 rounded-lg text-xs transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Create New Project</span>
                    </button>
                  )}
                  <button
                    onClick={handleExportJsonBackup}
                    className="flex items-center gap-1.5 w-full text-slate-300 hover:text-white px-3 py-1 text-[11px] transition"
                  >
                    <Download className="w-3.5 h-3.5 text-sky-400" />
                    <span>Backup All Projects (JSON)</span>
                  </button>
                  <label className="flex items-center gap-1.5 w-full text-slate-300 hover:text-white px-3 py-1 text-[11px] transition cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Restore Projects (JSON)</span>
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept=".json"
                      onChange={handleImportJsonBackup}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Top Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Online / Offline Status & Optional Sync Trigger */}
          <button
            onClick={() => setIsSyncModalOpen(true)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
              isOnline
                ? 'bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-300 border-emerald-700/50'
                : 'bg-amber-950/70 hover:bg-amber-900/70 text-amber-300 border-amber-700/60'
            }`}
            title="Offline Storage & Optional Cloud Sync"
          >
            {isOnline ? (
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span>{isOnline ? 'Online' : 'Offline'}</span>
          </button>

          <div className="relative">
            <button
              onClick={() => setReportsDropdownOpen(!reportsDropdownOpen)}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold px-2.5 sm:px-3 py-1.5 rounded-xl transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden sm:inline">Reports</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {reportsDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl py-1.5 z-50 text-xs divide-y divide-slate-800">
                <button
                  onClick={() => {
                    setReportsDropdownOpen(false);
                    generateCuttingListPdf(activeDesign);
                  }}
                  className="w-full text-left px-3 py-2 text-slate-300 hover:bg-slate-800 transition flex items-center gap-2"
                >
                  <Scissors className="w-3.5 h-3.5 text-sky-400" />
                  <span>Cutting List PDF</span>
                </button>
                <button
                  onClick={() => {
                    setReportsDropdownOpen(false);
                    generateMaterialEstimatePdf(activeDesign);
                  }}
                  className="w-full text-left px-3 py-2 text-slate-300 hover:bg-slate-800 transition flex items-center gap-2"
                >
                  <Calculator className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Material BOM PDF</span>
                </button>
                <button
                  onClick={() => {
                    setReportsDropdownOpen(false);
                    const cust = customers.find((c) => c.id === activeProject.customerId);
                    generateProjectDesignReportPdf(activeDesign, cust);
                  }}
                  className="w-full text-left px-3 py-2 text-slate-300 hover:bg-slate-800 transition flex items-center gap-2"
                >
                  <Box className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Furniture Design Report PDF</span>
                </button>
                <button
                  onClick={() => {
                    setReportsDropdownOpen(false);
                    exportProjectCsv(activeDesign);
                  }}
                  className="w-full text-left px-3 py-2 text-slate-300 hover:bg-slate-800 transition flex items-center gap-2"
                >
                  <FileText className="w-3.5 h-3.5 text-amber-400" />
                  <span>Export CSV Data</span>
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => setIsAiModalOpen(true)}
            className="flex items-center gap-1.5 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white text-xs font-semibold px-2.5 sm:px-3 py-1.5 rounded-xl shadow-md shadow-sky-900/30 transition transform hover:scale-105"
            title="AI Photo Room Analyzer & 3D Concept Generator"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden sm:inline">AI Studio</span>
          </button>

          <button
            onClick={triggerInstall}
            className="flex items-center gap-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold px-2.5 sm:px-3 py-1.5 rounded-xl transition"
            title="Install directly to your Android device"
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">Install Android App</span>
            <span className="md:hidden">APK</span>
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-slate-900/80 border-b border-slate-800/80 px-3 sm:px-6 overflow-x-auto text-xs font-medium scrollbar-none">
        <div className="flex items-center gap-1 sm:gap-2 min-w-max py-2">
          <button
            onClick={() => setActiveTab('home')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              activeTab === 'home'
                ? 'bg-sky-600 text-white font-semibold shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Home className="w-4 h-4" />
            <span>Home</span>
          </button>

          <button
            onClick={() => handleOpenFurnitureDesigner()}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              activeTab === 'designer'
                ? 'bg-sky-600 text-white font-semibold shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Box className="w-4 h-4" />
            <span>3D Furniture Designer</span>
          </button>

          <button
            onClick={() => handleOpenKitchenDesigner()}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              activeTab === 'kitchen_designer'
                ? 'bg-emerald-600 text-white font-semibold shadow-sm'
                : 'text-emerald-400 hover:text-emerald-300 hover:bg-slate-800'
            }`}
          >
            <ChefHat className="w-4 h-4" />
            <span>Modular Kitchen Designer</span>
          </button>

          <button
            onClick={() => setActiveTab('cutting_list')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              activeTab === 'cutting_list'
                ? 'bg-sky-600 text-white font-semibold shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Scissors className="w-4 h-4" />
            <span>Cutting List &amp; 8×4 Sheets</span>
            <span className="bg-sky-950 text-sky-400 border border-sky-800 text-[10px] px-1.5 py-0.2 rounded font-mono font-bold">
              {activeDesign.cuttingList?.length || 0}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('materials')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              activeTab === 'materials'
                ? 'bg-sky-600 text-white font-semibold shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>Material Estimator</span>
          </button>

          <button
            onClick={() => setActiveTab('quotation')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              activeTab === 'quotation'
                ? 'bg-sky-600 text-white font-semibold shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Quotation &amp; Invoice</span>
          </button>

          <button
            onClick={() => setActiveTab('customers')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              activeTab === 'customers'
                ? 'bg-sky-600 text-white font-semibold shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Customer CRM</span>
            <span className="bg-slate-800 text-slate-300 text-[10px] px-1.5 py-0.2 rounded font-mono">
              {customers.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('android_apk')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              activeTab === 'android_apk'
                ? 'bg-emerald-600 text-white font-semibold shadow-sm'
                : 'text-emerald-400 hover:text-emerald-300 hover:bg-slate-800'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>Android APK &amp; Gradle</span>
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto space-y-5">
        {activeTab === 'home' && (
          <HomeScreen
            activeProject={activeProject}
            customers={customers}
            onOpenFurnitureDesigner={handleOpenFurnitureDesigner}
            onOpenKitchenDesigner={handleOpenKitchenDesigner}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onOpenAiStudio={() => setIsAiModalOpen(true)}
          />
        )}

        {activeTab === 'designer' && (
          <FurnitureDesignerModule
            activeProject={activeProject}
            activeDesign={activeDesign}
            activeDesignIndex={activeDesignIndex}
            images={images}
            onSaveImage={handleSaveLocalImage}
            onDeleteImage={handleDeleteLocalImage}
            onSelectDesignIndex={setActiveDesignIndex}
            onUpdateCurrentDesign={updateCurrentDesign}
            onAddNewDesign={(t) => handleAddNewDesign(t)}
            onDuplicateCurrentDesign={handleDuplicateCurrentDesign}
            onDeleteCurrentDesign={handleDeleteCurrentDesign}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'kitchen_designer' && (
          <KitchenDesignerModule
            activeProject={activeProject}
            activeDesign={activeDesign}
            activeDesignIndex={activeDesignIndex}
            images={images}
            onSaveImage={handleSaveLocalImage}
            onDeleteImage={handleDeleteLocalImage}
            onSelectDesignIndex={setActiveDesignIndex}
            onUpdateCurrentDesign={updateCurrentDesign}
            onAddNewKitchen={(layout) => handleAddNewDesign('kitchen', layout)}
            onDuplicateCurrentDesign={handleDuplicateCurrentDesign}
            onDeleteCurrentDesign={handleDeleteCurrentDesign}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'cutting_list' && (
          <CuttingListViewer
            cuttingList={activeDesign.cuttingList || []}
            furnitureDesign={activeDesign}
            onUpdateCuttingList={handleUpdateCuttingList}
          />
        )}

        {activeTab === 'materials' && <MaterialCalculatorView design={activeDesign} />}

        {activeTab === 'quotation' && (
          <QuotationView
            design={activeDesign}
            customers={customers}
            selectedCustomerId={activeProject.customerId}
            savedEstimates={estimates}
            onSaveEstimate={handleSaveEstimate}
            onDeleteEstimate={handleDeleteEstimate}
          />
        )}

        {activeTab === 'customers' && (
          <CustomerManager
            customers={customers}
            onSaveCustomer={(c) => {
              const stamped = { ...c, updatedAt: new Date().toISOString() };
              const exists = customers.some((x) => x.id === stamped.id);
              if (exists) {
                setCustomers(customers.map((x) => (x.id === stamped.id ? stamped : x)));
              } else {
                setCustomers([stamped, ...customers]);
              }
            }}
            onDeleteCustomer={(id) => {
              setCustomers(customers.filter((x) => x.id !== id));
            }}
            onSelectCustomerForProject={(cust) => {
              setProjects(
                projects.map((p) =>
                  p.id === activeProject.id
                    ? { ...p, customerId: cust.id, updatedAt: new Date().toISOString() }
                    : p
                )
              );
              setActiveTab('quotation');
            }}
          />
        )}

        {activeTab === 'android_apk' && <AndroidProjectHub />}
      </main>

      {/* Non-intrusive Offline Banner when disconnected */}
      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-xl bg-amber-600/95 border border-amber-400/50 px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
          <WifiOff className="w-3.5 h-3.5" />
          <span>Offline Mode — Saving locally to device</span>
        </div>
      )}

      {/* Gemini AI Studio Modal */}
      <AiStudioModal
        isOpen={isAiModalOpen}
        isOnline={isOnline}
        activeProjectId={activeProject.id}
        activeDesignId={activeDesign.id}
        onSaveLocalImage={handleSaveLocalImage}
        onClose={() => setIsAiModalOpen(false)}
        onApplyAiDesign={(extracted) => {
          updateCurrentDesign(extracted);
          setActiveTab(extracted.type === 'kitchen' ? 'kitchen_designer' : 'designer');
        }}
      />

      {/* Offline Storage & Optional Cloud Sync Modal */}
      <CloudSyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        isOnline={isOnline}
        syncMeta={syncMeta}
        syncing={syncing}
        syncMessage={syncMessage}
        counts={{
          projects: projects.length,
          designs: totalDesignCount,
          customers: customers.length,
          estimates: estimates.length,
          images: images.length,
        }}
        onUpdateSyncMeta={handleUpdateSyncMeta}
        onTriggerSync={triggerCloudSync}
        onCheckOnline={checkConnectivity}
        onExportBackup={handleExportJsonBackup}
        onImportBackup={handleImportJsonBackup}
      />
    </div>
  );
}
