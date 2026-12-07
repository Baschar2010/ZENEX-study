/**
 * Small promise-based IndexedDB layer.
 * IndexedDB persists inside the Android WebView and in every modern browser,
 * which keeps the app fully functional offline without a native SQL plugin.
 */
export const DB_NAME = 'zenex-study';
export const DB_VERSION = 1;

const STORES = [
  'documents',
  'decks',
  'cards',
  'quizzes',
  'attempts',
  'generated',
  'plans',
  'corrections',
  'sessions',
  'chats',
  'secrets',
  'kv',
] as const;

export type StoreName = (typeof STORES)[number];

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const name of STORES) {
        if (!db.objectStoreNames.contains(name)) {
          const store = db.createObjectStore(name, { keyPath: 'id' });
          if (name === 'cards') store.createIndex('deckId', 'deckId');
          if (name === 'attempts') store.createIndex('subject', 'subject');
          if (name === 'plans') store.createIndex('dueDate', 'dueDate');
          if (name === 'documents') store.createIndex('subject', 'subject');
        }
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () => reject(request.error ?? new Error('IndexedDB konnte nicht geöffnet werden.'));
    request.onblocked = () => reject(new Error('Die Datenbank ist von einem anderen Tab blockiert.'));
  });
  return dbPromise;
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Datenbankfehler'));
    tx.onabort = () => reject(tx.error ?? new Error('Transaktion abgebrochen'));
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Datenbankanfrage fehlgeschlagen'));
  });
}

export async function dbPut<T extends { id: string }>(store: StoreName, value: T): Promise<T> {
  const db = await openDb();
  const tx = db.transaction(store, 'readwrite');
  tx.objectStore(store).put(value);
  await txDone(tx);
  return value;
}

export async function dbBulkPut<T extends { id: string }>(store: StoreName, values: T[]): Promise<void> {
  if (!values.length) return;
  const db = await openDb();
  const tx = db.transaction(store, 'readwrite');
  const os = tx.objectStore(store);
  for (const value of values) os.put(value);
  await txDone(tx);
}

export async function dbGet<T>(store: StoreName, id: string): Promise<T | undefined> {
  const db = await openDb();
  const tx = db.transaction(store, 'readonly');
  return requestResult(tx.objectStore(store).get(id) as IDBRequest<T | undefined>);
}

export async function dbGetAll<T>(store: StoreName): Promise<T[]> {
  const db = await openDb();
  const tx = db.transaction(store, 'readonly');
  return requestResult(tx.objectStore(store).getAll() as IDBRequest<T[]>);
}

export async function dbDelete(store: StoreName, id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(store, 'readwrite');
  tx.objectStore(store).delete(id);
  await txDone(tx);
}

export async function dbClear(store: StoreName): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(store, 'readwrite');
  tx.objectStore(store).clear();
  await txDone(tx);
}

export async function dbClearAll(): Promise<void> {
  for (const store of STORES) await dbClear(store);
}

export async function dbByIndex<T>(store: StoreName, index: string, value: IDBValidKey): Promise<T[]> {
  const db = await openDb();
  const tx = db.transaction(store, 'readonly');
  return requestResult(tx.objectStore(store).index(index).getAll(value) as IDBRequest<T[]>);
}

export async function dbCount(store: StoreName): Promise<number> {
  const db = await openDb();
  const tx = db.transaction(store, 'readonly');
  return requestResult(tx.objectStore(store).count());
}

/** Only used by tests / "reset app" action. */
export async function closeDb(): Promise<void> {
  if (!dbPromise) return;
  try {
    const db = await dbPromise;
    db.close();
  } finally {
    dbPromise = null;
  }
}
