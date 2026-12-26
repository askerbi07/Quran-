const DB = "quran-cache";
const STORE = "files";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }).finally(() => db.close());
}

/** Байты файла: из IndexedDB, иначе из сети с сохранением в кэш. */
export async function cachedBytes(url: string): Promise<Uint8Array> {
  try {
    const hit = await run<ArrayBuffer | undefined>("readonly", (s) => s.get(url));
    if (hit) return new Uint8Array(hit);
  } catch {
    // приватный режим: работаем без кэша
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
  const buf = await res.arrayBuffer();
  run("readwrite", (s) => s.put(buf, url)).catch(() => {});
  return new Uint8Array(buf);
}

export const cachedKeys = () => run<IDBValidKey[]>("readonly", (s) => s.getAllKeys()).catch(() => [] as IDBValidKey[]);
export const clearCache = () => run("readwrite", (s) => s.clear());
