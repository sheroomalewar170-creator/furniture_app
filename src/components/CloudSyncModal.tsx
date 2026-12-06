import React, { useState } from 'react';
import { SyncMetaState } from '../utils/offlineDb';
import {
  Wifi,
  WifiOff,
  Cloud,
  RefreshCw,
  HardDrive,
  ShieldCheck,
  CheckCircle2,
  Download,
  Upload,
  X,
} from 'lucide-react';

interface CloudSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  isOnline: boolean;
  syncMeta: SyncMetaState;
  syncing: boolean;
  syncMessage: string | null;
  counts: {
    projects: number;
    designs: number;
    customers: number;
    estimates: number;
    images: number;
  };
  onUpdateSyncMeta: (patch: Partial<SyncMetaState>) => void;
  onTriggerSync: () => Promise<void>;
  onCheckOnline: () => Promise<boolean>;
  onExportBackup: () => void;
  onImportBackup: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({
  isOpen,
  onClose,
  isOnline,
  syncMeta,
  syncing,
  syncMessage,
  counts,
  onUpdateSyncMeta,
  onTriggerSync,
  onCheckOnline,
  onExportBackup,
  onImportBackup,
}) => {
  const [workspaceInput, setWorkspaceInput] = useState(syncMeta.syncKey);

  if (!isOpen) return null;

  const formatTime = (iso: string | null) => {
    if (!iso) return 'Not yet synced';
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden text-xs">
        <div className="bg-slate-800/90 px-5 py-3.5 border-b border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isOnline ? (
              <Wifi className="w-4 h-4 text-emerald-400" />
            ) : (
              <WifiOff className="w-4 h-4 text-amber-400" />
            )}
            <h2 className="text-sm font-bold text-slate-100">
              Offline Storage &amp; Optional Cloud Sync
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 p-1 rounded-lg"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* Status Banner */}
          <div
            className={`rounded-xl p-3.5 border flex items-center justify-between gap-3 ${
              isOnline
                ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-200'
                : 'bg-amber-950/40 border-amber-800/60 text-amber-200'
            }`}
          >
            <div className="space-y-0.5">
              <div className="font-bold flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`}
                />
                {isOnline ? 'Status: Online' : 'Status: Offline Mode Active'}
              </div>
              <p className="text-[11px] opacity-90">
                {isOnline
                  ? 'All changes auto-save locally on your device. Optional cloud backup is ready.'
                  : 'Working 100% offline. 3D Designer, Kitchens, Cutting Lists, Estimates, Customers & PDFs work normally.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void onCheckOnline()}
              className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-slate-700 text-[11px] font-semibold text-slate-200 hover:bg-slate-800 shrink-0"
            >
              Recheck
            </button>
          </div>

          {/* Local IndexedDB + LocalStorage Summary */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <HardDrive className="w-4 h-4 text-sky-400" />
                Local Device Storage (IndexedDB + Offline Cache)
              </span>
              <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Auto-Save On
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2 text-center">
              {[
                { label: 'Projects', val: counts.projects },
                { label: 'Designs', val: counts.designs },
                { label: 'Clients', val: counts.customers },
                { label: 'Quotes', val: counts.estimates },
                { label: 'Images', val: counts.images },
              ].map((stat) => (
                <div key={stat.label} className="bg-slate-900 border border-slate-800 rounded-lg py-2 px-1">
                  <div className="text-sm font-bold text-sky-400 font-mono">{stat.val}</div>
                  <div className="text-[10px] text-slate-400">{stat.label}</div>
                </div>
              ))}
            </div>

            <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1">
              <span>Last Auto-Saved Locally:</span>
              <span className="text-slate-300 font-mono">{formatTime(syncMeta.lastLocalSavedAt)}</span>
            </div>
          </div>

          {/* Optional Cloud Sync Controls */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-slate-200">
                <Cloud className="w-4 h-4 text-sky-400" />
                <span>Optional Cloud Sync (No Login Required)</span>
              </div>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncMeta.cloudSyncEnabled}
                  onChange={(e) => onUpdateSyncMeta({ cloudSyncEnabled: e.target.checked })}
                  className="accent-sky-500"
                />
                <span className="text-[11px] text-slate-300 font-semibold">Auto-Sync Online</span>
              </label>
            </div>

            <div className="flex items-start gap-2 bg-sky-950/30 border border-sky-900/50 rounded-lg p-2.5 text-[11px] text-sky-200">
              <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <span>
                <strong>Non-Destructive Guarantee:</strong> Synchronization merges newer designs and adds missing remote records—your local data is <strong>never deleted</strong> during sync.
              </span>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] text-slate-400 font-medium">
                Optional Workspace Sync Code (share across devices):
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={workspaceInput}
                  onChange={(e) => setWorkspaceInput(e.target.value)}
                  onBlur={() =>
                    onUpdateSyncMeta({
                      syncKey: workspaceInput.trim() || 'my-studio-workspace',
                    })
                  }
                  placeholder="my-studio-workspace"
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 font-mono"
                />
                <button
                  type="button"
                  disabled={!isOnline || syncing}
                  onClick={() => {
                    onUpdateSyncMeta({
                      syncKey: workspaceInput.trim() || 'my-studio-workspace',
                    });
                    void onTriggerSync();
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-400 text-white font-semibold flex items-center gap-1.5 transition shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                  <span>{syncing ? 'Syncing...' : 'Sync Now'}</span>
                </button>
              </div>
            </div>

            <div className="text-[11px] text-slate-400 flex items-center justify-between">
              <span>Last Cloud Sync:</span>
              <span className="text-slate-300 font-mono">{formatTime(syncMeta.lastSyncedAt)}</span>
            </div>

            {syncMessage && (
              <div className="text-[11px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-sky-300">
                {syncMessage}
              </div>
            )}
          </div>

          {/* Local Project Files Export / Import */}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onExportBackup}
              className="flex-1 flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 py-2 rounded-xl font-semibold transition"
            >
              <Download className="w-3.5 h-3.5 text-sky-400" />
              <span>Export Local Backup (.json)</span>
            </button>
            <label className="flex-1 flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 py-2 rounded-xl font-semibold transition cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              <span>Import Backup (.json)</span>
              <input type="file" accept=".json" onChange={onImportBackup} className="hidden" />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
