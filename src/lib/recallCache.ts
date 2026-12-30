import type { RecallSearchResponse } from './openfda'

/** Cached responses younger than this are served without a network request. */
export const CACHE_TTL_MS = 10 * 60 * 1000
/** Cached responses older than this are discarded instead of shown. */
export const CACHE_MAX_STALE_MS = 24 * 60 * 60 * 1000
/** Maximum number of responses kept in memory and in sessionStorage. */
export const CACHE_MAX_ENTRIES = 30

export const RECALL_CACHE_STORAGE_PREFIX = 'safetylens:recalls:v1:'

const CACHE_VERSION = 1

export interface CachedRecallSearch {
  response: RecallSearchResponse
  /** Epoch milliseconds when the response was fetched from openFDA. */
  fetchedAt: number
  /** True when the entry is past its fresh TTL and should be revalidated. */
  stale: boolean
}

interface StoredEntry {
  version: number
  fetchedAt: number
  response: RecallSearchResponse
}

const memoryCache = new Map<string, StoredEntry>()

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isRecallSearchResponse(value: unknown): value is RecallSearchResponse {
  if (!isRecord(value)) return false
  if (!Array.isArray(value.recalls)) return false
  if (!value.recalls.every((recall) => isRecord(recall) && typeof recall.id === 'string')) {
    return false
  }
  if (value.totalMatches !== null && typeof value.totalMatches !== 'number') return false
  if (value.lastUpdated !== null && typeof value.lastUpdated !== 'string') return false
  return true
}

function parseStoredEntry(raw: string): StoredEntry | null {
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return null
  }

  if (!isRecord(value)) return null
  if (value.version !== CACHE_VERSION) return null
  if (typeof value.fetchedAt !== 'number' || !Number.isFinite(value.fetchedAt)) return null
  if (!isRecallSearchResponse(value.response)) return null

  return {
    version: CACHE_VERSION,
    fetchedAt: value.fetchedAt,
    response: value.response,
  }
}

function getStorage(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage
  } catch {
    return null
  }
}

function storageKey(url: string): string {
  return `${RECALL_CACHE_STORAGE_PREFIX}${url}`
}

function storedKeys(storage: Storage): string[] {
  const keys: string[] = []
  try {
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index)
      if (key?.startsWith(RECALL_CACHE_STORAGE_PREFIX)) keys.push(key)
    }
  } catch {
    return []
  }
  return keys
}

function readFetchedAt(storage: Storage, key: string): number {
  try {
    const raw = storage.getItem(key)
    if (!raw) return 0
    const value: unknown = JSON.parse(raw)
    return isRecord(value) && typeof value.fetchedAt === 'number' ? value.fetchedAt : 0
  } catch {
    return 0
  }
}

function readEntryFromStorage(storage: Storage, url: string): StoredEntry | null {
  const key = storageKey(url)
  let raw: string | null
  try {
    raw = storage.getItem(key)
  } catch {
    return null
  }
  if (raw === null) return null

  const entry = parseStoredEntry(raw)
  if (!entry) {
    // Corrupt or outdated entries are removed so they do not linger.
    try {
      storage.removeItem(key)
    } catch {
      /* ignore */
    }
    return null
  }
  return entry
}

function pruneMemoryCache(): void {
  if (memoryCache.size <= CACHE_MAX_ENTRIES) return
  const oldestFirst = [...memoryCache.entries()].sort(
    ([, first], [, second]) => first.fetchedAt - second.fetchedAt,
  )
  let overflow = memoryCache.size - CACHE_MAX_ENTRIES
  for (const [url] of oldestFirst) {
    if (overflow <= 0) break
    memoryCache.delete(url)
    overflow -= 1
  }
}

function pruneStorage(storage: Storage, keepKey: string): void {
  const keys = storedKeys(storage)
  if (keys.length <= CACHE_MAX_ENTRIES) return

  const oldestFirst = keys
    .filter((key) => key !== keepKey)
    .map((key) => ({ key, fetchedAt: readFetchedAt(storage, key) }))
    .sort((first, second) => first.fetchedAt - second.fetchedAt)

  let overflow = keys.length - CACHE_MAX_ENTRIES
  for (const { key } of oldestFirst) {
    if (overflow <= 0) break
    try {
      storage.removeItem(key)
      overflow -= 1
    } catch {
      /* ignore */
    }
  }
}

function writeToStorage(url: string, entry: StoredEntry): void {
  const storage = getStorage()
  if (!storage) return

  const key = storageKey(url)
  try {
    storage.setItem(key, JSON.stringify(entry))
    pruneStorage(storage, key)
    return
  } catch {
    // Quota exceeded or storage disabled: make room and retry once.
  }

  const evictable = storedKeys(storage)
    .filter((candidate) => candidate !== key)
    .map((candidate) => ({ key: candidate, fetchedAt: readFetchedAt(storage, candidate) }))
    .sort((first, second) => first.fetchedAt - second.fetchedAt)

  const removeCount = Math.max(1, Math.ceil(evictable.length / 2))
  for (const { key: candidate } of evictable.slice(0, removeCount)) {
    try {
      storage.removeItem(candidate)
    } catch {
      /* ignore */
    }
  }

  try {
    storage.setItem(key, JSON.stringify(entry))
  } catch {
    // Still unavailable; the in-memory cache continues to work.
  }
}

/**
 * Returns a cached response for the request URL, or null when there is no
 * usable entry. Entries past CACHE_MAX_STALE_MS are discarded.
 */
export function readRecallCache(url: string, now = Date.now()): CachedRecallSearch | null {
  let entry = memoryCache.get(url)
  if (!entry) {
    const storage = getStorage()
    const stored = storage ? readEntryFromStorage(storage, url) : null
    if (stored) {
      entry = stored
      memoryCache.set(url, stored)
    }
  }
  if (!entry) return null

  const age = Math.max(0, now - entry.fetchedAt)
  if (age > CACHE_MAX_STALE_MS) {
    memoryCache.delete(url)
    const storage = getStorage()
    if (storage) {
      try {
        storage.removeItem(storageKey(url))
      } catch {
        /* ignore */
      }
    }
    return null
  }

  return {
    response: entry.response,
    fetchedAt: entry.fetchedAt,
    stale: age >= CACHE_TTL_MS,
  }
}

/** Stores a successful response in memory and sessionStorage. */
export function writeRecallCache(
  url: string,
  response: RecallSearchResponse,
  now = Date.now(),
): void {
  const entry: StoredEntry = { version: CACHE_VERSION, fetchedAt: now, response }
  memoryCache.delete(url)
  memoryCache.set(url, entry)
  pruneMemoryCache()
  writeToStorage(url, entry)
}

/** Clears both the in-memory and sessionStorage caches. */
export function clearRecallCache(): void {
  memoryCache.clear()
  const storage = getStorage()
  if (!storage) return
  for (const key of storedKeys(storage)) {
    try {
      storage.removeItem(key)
    } catch {
      /* ignore */
    }
  }
}

/** Test helper: clears only the in-memory layer so storage is read again. */
export function clearRecallMemoryCache(): void {
  memoryCache.clear()
}
