const DB_NAME = 'vastraloom_erp_db';
const DB_VERSION = 1;
const STORE_NAME = 'erp_snapshots';
const LS_FALLBACK_KEY = 'vastraloom_erp_state_v1';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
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

export async function loadPersistedState<T>(key = 'main'): Promise<{ data: T | null; engine: 'IndexedDB' | 'localStorage' | 'seed' }> {
  try {
    const db = await openDatabase();
    const result = await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => reject(req.error);
    });
    if (result) {
      return { data: result, engine: 'IndexedDB' };
    }
  } catch {
    // Fallback to localStorage below
  }

  try {
    const raw = localStorage.getItem(`${LS_FALLBACK_KEY}_${key}`);
    if (raw) {
      return { data: JSON.parse(raw) as T, engine: 'localStorage' };
    }
  } catch {
    // Ignore parse errors
  }

  return { data: null, engine: 'seed' };
}

export async function savePersistedState<T>(data: T, key = 'main'): Promise<'IndexedDB' | 'localStorage'> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    try {
      localStorage.setItem(`${LS_FALLBACK_KEY}_${key}`, JSON.stringify(data));
    } catch {
      // Ignore quota exceeded on backup
    }
    return 'IndexedDB';
  } catch {
    localStorage.setItem(`${LS_FALLBACK_KEY}_${key}`, JSON.stringify(data));
    return 'localStorage';
  }
}

export async function clearPersistedState(key = 'main'): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(`${LS_FALLBACK_KEY}_${key}`);
  } catch {
    // ignore
  }
}
