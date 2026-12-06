import { Customer, DesignImageAsset, Estimate, FurnitureDesign, Project } from '../types/furniture';
import {
  getCustomers,
  getEstimates,
  getProjects,
  normalizeDesign,
  saveCustomers,
  saveEstimates,
  saveProjects,
} from './storage';

const DB_NAME = 'ModernFurnitureOfflineDB';
const DB_VERSION = 1;

const STORE_PROJECTS = 'projects';
const STORE_CUSTOMERS = 'customers';
const STORE_ESTIMATES = 'estimates';
const STORE_IMAGES = 'images';
const STORE_META = 'meta';

export interface SyncMetaState {
  syncKey: string;
  cloudSyncEnabled: boolean;
  lastSyncedAt: string | null;
  lastLocalSavedAt: string | null;
  pendingChangesCount: number;
}

const DEFAULT_SYNC_META: SyncMetaState = {
  syncKey: 'my-studio-workspace',
  cloudSyncEnabled: false,
  lastSyncedAt: null,
  lastLocalSavedAt: null,
  pendingChangesCount: 0,
};

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
          db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_CUSTOMERS)) {
          db.createObjectStore(STORE_CUSTOMERS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_ESTIMATES)) {
          db.createObjectStore(STORE_ESTIMATES, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_IMAGES)) {
          db.createObjectStore(STORE_IMAGES, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readAllFromStore<T>(storeName: string): Promise<T[]> {
  const db = await openOfflineDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) || []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

async function replaceAllInStore<T>(storeName: string, items: T[]): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function putOneInStore<T>(storeName: string, item: T): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function deleteOneFromStore(storeName: string, id: string): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadOfflineSnapshot(): Promise<{
  projects: Project[];
  customers: Customer[];
  estimates: Estimate[];
  images: DesignImageAsset[];
  meta: SyncMetaState;
}> {
  const [idbProjects, idbCustomers, idbEstimates, idbImages, idbMeta] = await Promise.all([
    readAllFromStore<Project>(STORE_PROJECTS),
    readAllFromStore<Customer>(STORE_CUSTOMERS),
    readAllFromStore<Estimate>(STORE_ESTIMATES),
    readAllFromStore<DesignImageAsset>(STORE_IMAGES),
    readAllFromStore<SyncMetaState & { id: string }>(STORE_META),
  ]);

  // Seed / preserve backward compatibility with localStorage
  const lsProjects = getProjects();
  const projects = (idbProjects.length > 0 ? idbProjects : lsProjects).map((p) => ({
    ...p,
    designs: Array.isArray(p.designs) && p.designs.length > 0 ? p.designs.map(normalizeDesign) : lsProjects[0].designs,
  }));
  if (idbProjects.length === 0) {
    await replaceAllInStore(STORE_PROJECTS, projects);
  }

  const lsCustomers = getCustomers();
  const customers = idbCustomers.length > 0 ? idbCustomers : lsCustomers;
  if (idbCustomers.length === 0) {
    await replaceAllInStore(STORE_CUSTOMERS, customers);
  }

  const lsEstimates = getEstimates();
  const estimates = idbEstimates.length > 0 ? idbEstimates : lsEstimates;
  if (idbEstimates.length === 0 && estimates.length > 0) {
    await replaceAllInStore(STORE_ESTIMATES, estimates);
  }

  const storedMeta = idbMeta.find((m) => m.id === 'sync_meta');
  const meta: SyncMetaState = storedMeta
    ? {
        syncKey: storedMeta.syncKey || DEFAULT_SYNC_META.syncKey,
        cloudSyncEnabled: Boolean(storedMeta.cloudSyncEnabled),
        lastSyncedAt: storedMeta.lastSyncedAt || null,
        lastLocalSavedAt: storedMeta.lastLocalSavedAt || null,
        pendingChangesCount: Number(storedMeta.pendingChangesCount || 0),
      }
    : DEFAULT_SYNC_META;

  return {
    projects,
    customers,
    estimates,
    images: idbImages.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
    meta,
  };
}

export async function persistProjectsLocally(projects: Project[]): Promise<string> {
  const now = new Date().toISOString();
  saveProjects(projects);
  await replaceAllInStore(STORE_PROJECTS, projects);
  return now;
}

export async function persistCustomersLocally(customers: Customer[]): Promise<string> {
  const now = new Date().toISOString();
  saveCustomers(customers);
  await replaceAllInStore(STORE_CUSTOMERS, customers);
  return now;
}

export async function persistEstimatesLocally(estimates: Estimate[]): Promise<string> {
  const now = new Date().toISOString();
  saveEstimates(estimates);
  await replaceAllInStore(STORE_ESTIMATES, estimates);
  return now;
}

export async function saveDesignImageLocally(asset: DesignImageAsset): Promise<void> {
  await putOneInStore(STORE_IMAGES, asset);
}

export async function deleteDesignImageLocally(id: string): Promise<void> {
  await deleteOneFromStore(STORE_IMAGES, id);
}

export async function persistSyncMeta(meta: SyncMetaState): Promise<void> {
  await putOneInStore(STORE_META, { id: 'sync_meta', ...meta });
}

function parseTimestamp(iso?: string): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Non-destructive additive/newest-wins merge.
 * CRITICAL RULE: Local items are NEVER deleted even if absent from remote.
 */
export function mergeDesignsNonDestructive(
  localDesigns: FurnitureDesign[],
  remoteDesigns: FurnitureDesign[]
): FurnitureDesign[] {
  const byId = new Map<string, FurnitureDesign>();
  for (const d of localDesigns) {
    byId.set(d.id, normalizeDesign(d));
  }
  for (const rd of remoteDesigns) {
    const existing = byId.get(rd.id);
    if (!existing) {
      byId.set(rd.id, normalizeDesign(rd));
    } else if (parseTimestamp(rd.updatedAt) > parseTimestamp(existing.updatedAt)) {
      byId.set(rd.id, normalizeDesign(rd));
    }
  }
  return Array.from(byId.values());
}

export function mergeProjectsNonDestructive(
  localProjects: Project[],
  remoteProjects: Project[]
): Project[] {
  const byId = new Map<string, Project>();
  for (const lp of localProjects) {
    byId.set(lp.id, lp);
  }
  for (const rp of remoteProjects) {
    const existing = byId.get(rp.id);
    if (!existing) {
      byId.set(rp.id, {
        ...rp,
        designs: Array.isArray(rp.designs) ? rp.designs.map(normalizeDesign) : [],
      });
    } else {
      const mergedDesigns = mergeDesignsNonDestructive(
        existing.designs || [],
        Array.isArray(rp.designs) ? rp.designs : []
      );
      const useRemoteMeta = parseTimestamp(rp.updatedAt) > parseTimestamp(existing.updatedAt);
      byId.set(rp.id, {
        ...(useRemoteMeta ? rp : existing),
        designs: mergedDesigns,
        updatedAt: useRemoteMeta ? rp.updatedAt : existing.updatedAt,
      });
    }
  }
  return Array.from(byId.values());
}

export function mergeRecordsNonDestructive<
  T extends { id: string; updatedAt?: string; createdAt?: string; date?: string }
>(localList: T[], remoteList: T[]): T[] {
  const byId = new Map<string, T>();
  for (const item of localList) {
    byId.set(item.id, item);
  }
  for (const remoteItem of remoteList) {
    const existing = byId.get(remoteItem.id);
    if (!existing) {
      byId.set(remoteItem.id, remoteItem);
    } else {
      const localTs = parseTimestamp(existing.updatedAt || existing.createdAt || existing.date);
      const remoteTs = parseTimestamp(remoteItem.updatedAt || remoteItem.createdAt || remoteItem.date);
      if (remoteTs > localTs) {
        byId.set(remoteItem.id, remoteItem);
      }
    }
  }
  return Array.from(byId.values());
}
