const DB_NAME = "cvsabila_offline_db";
const DB_VERSION = 1;
const STORE_NAME = "kv";
const MIGRATION_KEY = "__migrated_from_localstorage_v1__";

export const OFFLINE_STORAGE_KEYS = [
  "cvsabila_settings",
  "cvsabila_invoices",
  "cvsabila_templates",
  "cvsabila_purchase_orders",
  "cv_sabila_product_catalog_v1",
] as const;

const memoryCache = new Map<string, unknown>();
let dbInstance: IDBDatabase | null = null;
let initialized = false;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function readAllFromDb(db: IDBDatabase): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (cursor) {
        memoryCache.set(String(cursor.key), cursor.value);
        cursor.continue();
      } else {
        resolve();
      }
    };
    req.onerror = () => reject(req.error);
  });
}

function writeToDb(db: IDBDatabase, key: string, value: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function migrateFromLocalStorage(
  persistFn?: (key: string, value: unknown) => Promise<void>
): Promise<number> {
  if (typeof localStorage === "undefined") return 0;
  if (memoryCache.has(MIGRATION_KEY)) return 0;

  let migratedCount = 0;
  for (const key of OFFLINE_STORAGE_KEYS) {
    if (!memoryCache.has(key)) {
      const raw = localStorage.getItem(key);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          memoryCache.set(key, parsed);
          if (persistFn) await persistFn(key, parsed);
          migratedCount++;
        } catch {
          // Ignore malformed legacy entry
        }
      }
    }
  }

  memoryCache.set(MIGRATION_KEY, true);
  if (persistFn) await persistFn(MIGRATION_KEY, true);
  return migratedCount;
}

export async function initOfflineStorage(): Promise<void> {
  if (initialized) return;

  if (typeof indexedDB === "undefined") {
    await migrateFromLocalStorage();
    initialized = true;
    return;
  }

  try {
    dbInstance = await openDatabase();
    await readAllFromDb(dbInstance);
    await migrateFromLocalStorage((key, value) =>
      dbInstance ? writeToDb(dbInstance, key, value) : Promise.resolve()
    );
    initialized = true;
  } catch (err) {
    console.error("IndexedDB init failed, falling back to memory/localStorage:", err);
    await migrateFromLocalStorage();
    initialized = true;
  }
}

export function getOfflineItem<T>(key: string): T | null {
  if (memoryCache.has(key)) {
    return memoryCache.get(key) as T;
  }
  if (typeof localStorage !== "undefined") {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as T;
        memoryCache.set(key, parsed);
        return parsed;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export function setOfflineItem<T>(key: string, value: T): void {
  memoryCache.set(key, value);

  if (dbInstance) {
    writeToDb(dbInstance, key, value).catch((err) =>
      console.error(`Failed to persist ${key} to IndexedDB:`, err)
    );
    return;
  }

  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.error(`Failed to persist ${key} to localStorage:`, err);
    }
  }
}

export async function setOfflineItemAsync<T>(key: string, value: T): Promise<void> {
  memoryCache.set(key, value);
  if (dbInstance) {
    await writeToDb(dbInstance, key, value);
    return;
  }
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(key, JSON.stringify(value));
  }
}

export function clearOfflineMemoryCacheForTests(): void {
  memoryCache.clear();
  initialized = false;
  dbInstance = null;
}
