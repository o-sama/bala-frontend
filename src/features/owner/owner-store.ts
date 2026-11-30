/** Minimal key-value persistence behind the local owner API. Values are cloned so callers never share references. */
export interface OwnerStore {
  get<T>(key: string): Promise<T | undefined>
  put<T>(key: string, value: T): Promise<void>
  delete(key: string): Promise<void>
  keys(prefix: string): Promise<string[]>
}

export function memoryStore(): OwnerStore {
  const data = new Map<string, unknown>()
  return {
    async get<T>(key: string) { return data.has(key) ? structuredClone(data.get(key)) as T : undefined },
    async put<T>(key: string, value: T) { data.set(key, structuredClone(value)) },
    async delete(key: string) { data.delete(key) },
    async keys(prefix: string) { return [...data.keys()].filter((key) => key.startsWith(prefix)) },
  }
}

const STORE_NAME = "kv"

function request<T>(run: (store: IDBObjectStore) => IDBRequest<T>, open: () => Promise<IDBDatabase>, mode: IDBTransactionMode): Promise<T> {
  return open().then((database) => new Promise<T>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, mode)
    const req = run(transaction.objectStore(STORE_NAME))
    transaction.oncomplete = () => { database.close(); resolve(req.result) }
    transaction.onabort = () => { database.close(); reject(transaction.error ?? new Error("Owner storage transaction failed")) }
  }))
}

export function indexedDbStore(name = "bala-owner"): OwnerStore {
  const open = () => new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(name, 1)
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE_NAME) }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error("Owner storage could not be opened"))
  })
  return {
    get: <T>(key: string) => request((store) => store.get(key) as IDBRequest<T | undefined>, open, "readonly"),
    put: async <T>(key: string, value: T) => { await request((store) => store.put(value, key), open, "readwrite") },
    delete: async (key: string) => { await request((store) => store.delete(key), open, "readwrite") },
    keys: async (prefix: string) => {
      const keys = await request((store) => store.getAllKeys(IDBKeyRange.bound(prefix, `${prefix}￿`)), open, "readonly")
      return keys.map(String)
    },
  }
}
