import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  buildEndpointUrl,
  buildSearchExpression,
  escapeQueryTerm,
  fetchRecalls,
  normalizeQuery,
  OPENFDA_BASE_URL,
  OpenFdaError,
} from './openfda'
import {
  makeApiResponse,
  make404Response,
  makeDeviceRecall,
  makeFoodClassOne,
  makeFoodClassTwo,
  mockJsonResponse,
} from '../test/fixtures'

function mockFetchResponse(response: Response | Error) {
  const fetchMock = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) =>
    response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('query building', () => {
  it('builds a blank food request with the default feed ordering', () => {
    expect(buildEndpointUrl({ category: 'food', query: '', limit: 15 })).toBe(
      `${OPENFDA_BASE_URL}/food/enforcement.json?limit=15&sort=report_date:desc`,
    )
  })

  it('builds the three-field OR search for each category', () => {
    for (const category of ['food', 'drug', 'device'] as const) {
      expect(buildEndpointUrl({ category, query: 'listeria', limit: 20 })).toBe(
        `${OPENFDA_BASE_URL}/${category}/enforcement.json?search=(product_description:%22listeria%22+OR+recalling_firm:%22listeria%22+OR+reason_for_recall:%22listeria%22)&limit=20&sort=report_date:desc`,
      )
    }
  })

  it('treats multi-word searches as an encoded phrase in all three fields', () => {
    const expression = buildSearchExpression('  Ice   Cream  ')
    expect(expression).toBe(
      '(product_description:%22Ice%20Cream%22+OR+recalling_firm:%22Ice%20Cream%22+OR+reason_for_recall:%22Ice%20Cream%22)',
    )
    expect(buildEndpointUrl({ category: 'food', query: '   ', limit: 20 })).not.toContain(
      'search=',
    )
  })

  it('escapes quotes and backslashes so user input cannot break the query syntax', () => {
    expect(escapeQueryTerm('12" "pizza\\box')).toBe('12\\" \\"pizza\\\\box')
    expect(buildSearchExpression('a"b')).toContain('a%5C%22b')
    expect(buildSearchExpression('a&b=c')).toContain('a%26b%3Dc')
  })

  it('strips control characters and collapses whitespace', () => {
    expect(normalizeQuery('  listeria\u0000\n  outbreak\u0007 ')).toBe('listeria outbreak')
  })
})

describe('fetchRecalls', () => {
  it('uses the requested endpoint and maps a successful response', async () => {
    const fetchMock = mockFetchResponse(
      mockJsonResponse(
        makeApiResponse([makeFoodClassOne(), makeFoodClassTwo()], {
          total: 1204,
          lastUpdated: '2026-12-16',
        }),
      ),
    )

    const result = await fetchRecalls({ category: 'food', query: '', limit: 15 })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      'https://api.fda.gov/food/enforcement.json?limit=15&sort=report_date:desc',
    )
    expect(result.totalMatches).toBe(1204)
    expect(result.lastUpdated).toBe('2026-12-16')
    expect(result.recalls).toHaveLength(2)
    expect(result.recalls[0]).toMatchObject({
      category: 'food',
      classification: 'Class I',
      recallingFirm: 'FRESHPOINT CENTRAL FLORIDA, INC.',
    })
    expect(result.recalls[1]?.classification).toBe('Class II')
  })

  it('uses the device endpoint and normalizes device records', async () => {
    const fetchMock = mockFetchResponse(mockJsonResponse(makeApiResponse([makeDeviceRecall()])))

    const result = await fetchRecalls({ category: 'device', query: 'pump', limit: 20 })

    expect(fetchMock.mock.calls[0]?.[0]).toContain('/device/enforcement.json?search=')
    expect(result.recalls[0]).toMatchObject({
      category: 'device',
      recallNumber: 'Z-0635-2027',
      status: 'Terminated',
    })
  })

  it('treats HTTP 404 from openFDA as an empty result rather than an error', async () => {
    mockFetchResponse(mockJsonResponse(make404Response(), 404))

    await expect(
      fetchRecalls({ category: 'food', query: 'zzzz-no-match', limit: 20 }),
    ).resolves.toEqual({
      recalls: [],
      totalMatches: 0,
      lastUpdated: null,
    })
  })

  it('returns an empty list for a 200 response with no results array entries', async () => {
    mockFetchResponse(mockJsonResponse(makeApiResponse([])))

    await expect(fetchRecalls({ category: 'drug', query: 'x', limit: 20 })).resolves.toEqual({
      recalls: [],
      totalMatches: 0,
      lastUpdated: '2026-12-16',
    })
  })

  it('surfaces rate limits as a friendly, typed error', async () => {
    mockFetchResponse(mockJsonResponse({ error: { code: 'OVER_RATE_LIMIT' } }, 429))

    await expect(fetchRecalls({ category: 'food', query: '', limit: 15 })).rejects.toMatchObject({
      name: 'OpenFdaError',
      kind: 'rate-limit',
      status: 429,
    })
  })

  it('distinguishes server errors from client errors', async () => {
    mockFetchResponse(mockJsonResponse({}, 503))
    await expect(fetchRecalls({ category: 'food', query: '', limit: 15 })).rejects.toMatchObject({
      kind: 'server',
      status: 503,
    })

    mockFetchResponse(mockJsonResponse({}, 400))
    await expect(fetchRecalls({ category: 'food', query: '', limit: 15 })).rejects.toMatchObject({
      kind: 'client',
      status: 400,
    })
  })

  it('turns network failures into a friendly error', async () => {
    mockFetchResponse(new TypeError('Failed to fetch'))

    const error = await fetchRecalls({ category: 'food', query: '', limit: 15 }).catch(
      (caught: unknown) => caught,
    )
    expect(error).toBeInstanceOf(OpenFdaError)
    expect((error as OpenFdaError).kind).toBe('network')
    expect((error as OpenFdaError).message).toContain('could not reach')
  })

  it('rethrows aborted requests so stale responses can be ignored', async () => {
    const abortError = new Error('The operation was aborted')
    abortError.name = 'AbortError'
    mockFetchResponse(abortError)

    await expect(
      fetchRecalls({ category: 'food', query: '', limit: 15 }),
    ).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('rejects unreadable or unexpected successful responses', async () => {
    mockFetchResponse({
      ok: true,
      status: 200,
      json: () => Promise.reject(new SyntaxError('Unexpected token')),
    } as unknown as Response)
    await expect(fetchRecalls({ category: 'food', query: '', limit: 15 })).rejects.toMatchObject({
      kind: 'invalid-response',
    })

    mockFetchResponse(mockJsonResponse({ meta: {} }, 200))
    await expect(fetchRecalls({ category: 'food', query: '', limit: 15 })).rejects.toMatchObject({
      kind: 'invalid-response',
    })
  })
})
