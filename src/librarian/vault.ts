import type { NordGrandPatchFile } from './serializer';

const DB_NAME = 'nord-grand-explorer-vault';
const DB_VERSION = 1;
const STORE_NAME = 'patches';

/**
 * Local patch vault backed by IndexedDB in the browser, with an automatic
 * in-memory fallback when IndexedDB is unavailable (e.g. jsdom / tests).
 */
export class PatchVault {
  private memoryFallback = new Map<string, NordGrandPatchFile>();

  private get hasIndexedDb(): boolean {
    return typeof indexedDB !== 'undefined';
  }

  private openDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async list(): Promise<NordGrandPatchFile[]> {
    if (!this.hasIndexedDb) {
      return Array.from(this.memoryFallback.values()).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      );
    }
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const rows = (req.result as NordGrandPatchFile[]) ?? [];
        rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async save(patch: NordGrandPatchFile): Promise<void> {
    if (!this.hasIndexedDb) {
      this.memoryFallback.set(patch.id, patch);
      return;
    }
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(patch);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async remove(id: string): Promise<void> {
    if (!this.hasIndexedDb) {
      this.memoryFallback.delete(id);
      return;
    }
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
}

export const patchVault = new PatchVault();
