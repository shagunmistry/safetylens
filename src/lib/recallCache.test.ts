import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RecallSearchResponse } from './openfda'
import { normalizeRecall } from './recalls'
import {
  CACHE_MAX_ENTRIES,
  CACHE_MAX_STALE_MS,
  CACHE_TTL_MS,
  clearRecallCache,
  clearRecallMemoryCache,
  readRecallCache,
  RECALL_CACHE_STORAGE_PREFIX,
  writeRecallCache,
} from './recallCache'
import { makeFoodClassOne } from '../test/fixtures'

const URL_A = 'https://api.fda.gov/food/enforcement.json?limit=15&sort=report_date:desc'
const URL_B = 'https://api.fda.gov/drug/enforcement.json?limit=20&sort=report_date:desc'
const BASE_TIME = 1_700_000_000_000

function makeResponse(): RecallSearchResponse {
  const recall = normalizeRecall(makeFoodClassOne(), 'food', 0)
  if (!recall) throw new Error('fixture did not normalize')
  return { recalls: [recall], totalMatches: 1, lastUpdated: '2026-12-16' }
}

afterEach(() => {
  clearRecallCache()
  vi.restoreAllMocks()
})

describe('recallCache', () => {
  it('returns null when nothing is cached', () => {
    expect(readRecallCache(URL_A, BASE_TIME)).toBeNull()
  })

  it('stores and reads a fresh entry', () => {
    const response = makeResponse()
    writeRecallCache(URL_A, response, BASE_TIME)

    expect(readRecallCache(URL_A, BASE_TIME + 1000)).toEqual({
      response,
      fetchedAt: BASE_TIME,
      stale: false,
    })
  })

  it('keeps request URLs isolated from each other', () => {
    writeRecallCache(URL_A, makeResponse(), BASE_TIME)

    expect(readRecallCache(URL_B, BASE_TIME)).toBeNull()
  })

  it('marks entries stale once the fresh TTL has passed', () => {
    writeRecallCache(URL_A, makeResponse(), BASE_TIME)

    expect(readRecallCache(URL_A, BASE_TIME + CACHE_TTL_MS - 1)?.stale).toBe(false)
    expect(readRecallCache(URL_A, BASE_TIME + CACHE_TTL_MS)?.stale).toBe(true)
  })

  it('discards entries older than the maximum stale age from both layers', () => {
    writeRecallCache(URL_A, makeResponse(), BASE_TIME)

    expect(readRecallCache(URL_A, BASE_TIME + CACHE_MAX_STALE_MS + 1)).toBeNull()
    expect(
      sessionStorage.getItem(`${RECALL_CACHE_STORAGE_PREFIX}${URL_A}`),
    ).toBeNull()
    expect(readRecallCache(URL_A, BASE_TIME)).toBeNull()
  })

  it('rehydrates from sessionStorage after the in-memory layer is cleared', () => {
    const response = makeResponse()
    writeRecallCache(URL_A, response, BASE_TIME)
    clearRecallMemoryCache()

    expect(readRecallCache(URL_A, BASE_TIME + 5000)).toEqual({
      response,
      fetchedAt: BASE_TIME,
      stale: false,
    })
  })

  it('ignores and removes corrupt or outdated stored entries', () => {
    const key = `${RECALL_CACHE_STORAGE_PREFIX}${URL_A}`

    sessionStorage.setItem(key, 'not json')
    expect(readRecallCache(URL_A, BASE_TIME)).toBeNull()
    expect(sessionStorage.getItem(key)).toBeNull()

    clearRecallMemoryCache()
    sessionStorage.setItem(
      key,
      JSON.stringify({ version: 1, fetchedAt: BASE_TIME, response: { recalls: 'nope' } }),
    )
    expect(readRecallCache(URL_A, BASE_TIME)).toBeNull()
    expect(sessionStorage.getItem(key)).toBeNull()

    clearRecallMemoryCache()
    sessionStorage.setItem(
      key,
      JSON.stringify({ version: 2, fetchedAt: BASE_TIME, response: makeResponse() }),
    )
    expect(readRecallCache(URL_A, BASE_TIME)).toBeNull()
  })

  it('evicts the oldest entries past the maximum count', () => {
    for (let index = 0; index < CACHE_MAX_ENTRIES + 5; index += 1) {
      writeRecallCache(`${URL_A}&page=${index}`, makeResponse(), BASE_TIME + index * 1000)
    }

    expect(readRecallCache(`${URL_A}&page=0`, BASE_TIME + 10_000)).toBeNull()
    expect(readRecallCache(`${URL_A}&page=4`, BASE_TIME + 10_000)).toBeNull()
    expect(readRecallCache(`${URL_A}&page=5`, BASE_TIME + 10_000)).not.toBeNull()
    expect(
      readRecallCache(`${URL_A}&page=${CACHE_MAX_ENTRIES + 4}`, BASE_TIME + 10_000),
    ).not.toBeNull()

    const storedKeys: string[] = []
    for (let index = 0; index < sessionStorage.length; index += 1) {
      const key = sessionStorage.key(index)
      if (key?.startsWith(RECALL_CACHE_STORAGE_PREFIX)) storedKeys.push(key)
    }
    expect(storedKeys).toHaveLength(CACHE_MAX_ENTRIES)
  })

  it('falls back to memory when sessionStorage writes fail', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    })

    const response = makeResponse()
    expect(() => writeRecallCache(URL_A, response, BASE_TIME)).not.toThrow()
    expect(readRecallCache(URL_A, BASE_TIME)).toEqual({
      response,
      fetchedAt: BASE_TIME,
      stale: false,
    })
  })

  it('falls back to memory when sessionStorage is unavailable', () => {
    clearRecallCache()
    const descriptor = Object.getOwnPropertyDescriptor(window, 'sessionStorage')
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      get() {
        throw new Error('Storage disabled')
      },
    })

    try {
      const response = makeResponse()
      expect(() => writeRecallCache(URL_A, response, BASE_TIME)).not.toThrow()
      expect(readRecallCache(URL_A, BASE_TIME)?.response).toEqual(response)
    } finally {
      if (descriptor) Object.defineProperty(window, 'sessionStorage', descriptor)
    }
  })
})
