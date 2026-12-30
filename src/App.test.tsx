import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import type { RecallSearchResponse } from './lib/openfda'
import {
  clearRecallMemoryCache,
  readRecallCache,
  writeRecallCache,
} from './lib/recallCache'
import { formatCheckedTime, normalizeRecall } from './lib/recalls'
import {
  make404Response,
  makeApiResponse,
  makeDeviceRecall,
  makeDrugRecall,
  makeFoodClassOne,
  makeFoodClassThree,
  makeFoodClassTwo,
  mockJsonResponse,
} from './test/fixtures'

type FetchHandler = (url: string) => Response | Promise<Response>

function stubFetch(handler: FetchHandler) {
  const fetchMock = vi.fn((input: RequestInfo | URL) =>
    Promise.resolve(handler(String(input))),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function isMockResponse(value: unknown): value is Response {
  return (
    typeof value === 'object' &&
    value !== null &&
    'json' in value &&
    'status' in value &&
    'ok' in value
  )
}

function jsonHandler(handler: (url: string) => unknown | Promise<unknown>): FetchHandler {
  return async (url) => {
    const result = await handler(url)
    return isMockResponse(result) ? result : mockJsonResponse(result)
  }
}

const FOOD_INITIAL_URL =
  'https://api.fda.gov/food/enforcement.json?limit=15&sort=report_date:desc'
const FOOD_LATEST_URL =
  'https://api.fda.gov/food/enforcement.json?limit=20&sort=report_date:desc'
const DRUG_LATEST_URL =
  'https://api.fda.gov/drug/enforcement.json?limit=20&sort=report_date:desc'
const DRUG_IBUPROFEN_URL =
  'https://api.fda.gov/drug/enforcement.json?search=(product_description:%22Ibuprofen%22+OR+recalling_firm:%22Ibuprofen%22+OR+reason_for_recall:%22Ibuprofen%22)&limit=20&sort=report_date:desc'
const FOOD_LISTERIA_URL =
  'https://api.fda.gov/food/enforcement.json?search=(product_description:%22Listeria%22+OR+recalling_firm:%22Listeria%22+OR+reason_for_recall:%22Listeria%22)&limit=20&sort=report_date:desc'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('SafetyLens app', () => {
  it('loads the 15 most recent food recalls on first render and shows summary counts', async () => {
    const fetchMock = stubFetch(
      jsonHandler((url) => {
        expect(url).toBe(FOOD_INITIAL_URL)
        return makeApiResponse(
          [makeFoodClassOne(), makeFoodClassTwo(), makeFoodClassThree()],
          { total: 1204, lastUpdated: '2026-12-16' },
        )
      }),
    )

    render(<App />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Search FDA recalls' }),
    ).toBeInTheDocument()
    const banner = screen.getByRole('banner')
    expect(within(banner).getByText('SafetyLens')).toBeInTheDocument()

    expect(
      await screen.findByRole('heading', { level: 3, name: 'FRESHPOINT CENTRAL FLORIDA, INC.' }),
    ).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]?.[0]).toBe(FOOD_INITIAL_URL)

    expect(await screen.findByText('Data updated Dec 16, 2026')).toBeInTheDocument()
    expect(screen.getByText('Fairview Creamery')).toBeInTheDocument()
    expect(screen.getByText('Green Valley Snacks')).toBeInTheDocument()

    // Severity badges and their plain-English subtitles.
    expect(screen.getByText('High Risk (Class I)')).toBeInTheDocument()
    expect(
      screen.getByText('Serious health risk or potentially life-threatening'),
    ).toBeInTheDocument()
    expect(screen.getByText('Moderate Risk (Class II)')).toBeInTheDocument()
    expect(screen.getByText('May cause temporary or reversible health problems')).toBeInTheDocument()
    expect(screen.getByText('Low Risk (Class III)')).toBeInTheDocument()
    expect(screen.getByText('Unlikely to cause adverse health consequences')).toBeInTheDocument()

    expect(screen.getAllByText('Ongoing')).toHaveLength(2)
    expect(screen.getByText('Completed')).toBeInTheDocument()

    const shown = screen.getByRole('group', { name: 'Total Results Shown' })
    expect(within(shown).getByText('3')).toBeInTheDocument()
    expect(within(shown).getByText('of 1,204 total matches')).toBeInTheDocument()

    const highRisk = screen.getByRole('group', { name: 'High-Risk (Class I)' })
    expect(within(highRisk).getByText('1')).toBeInTheDocument()

    const ongoing = screen.getByRole('group', { name: 'Ongoing Status' })
    expect(within(ongoing).getByText('2')).toBeInTheDocument()
  })

  it('sorts the current results without refetching and keeps the choice across categories', async () => {
    const user = userEvent.setup()
    const fetchMock = stubFetch(
      jsonHandler((url) => {
        if (url === FOOD_INITIAL_URL) {
          return makeApiResponse([makeFoodClassThree(), makeFoodClassOne(), makeFoodClassTwo()])
        }
        if (url === DRUG_LATEST_URL) return makeApiResponse([makeDrugRecall()])
        throw new Error(`Unexpected URL: ${url}`)
      }),
    )

    render(<App />)
    await screen.findByRole('heading', { level: 3, name: 'Green Valley Snacks' })

    const list = screen.getByRole('list', { name: 'Recall results' })
    const firms = () =>
      within(list)
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent)
    const sortSelect = screen.getByRole('combobox', { name: 'Sort by' })

    expect(firms()).toEqual([
      'FRESHPOINT CENTRAL FLORIDA, INC.',
      'Fairview Creamery',
      'Green Valley Snacks',
    ])
    expect(sortSelect).toHaveValue('newest')

    await user.selectOptions(sortSelect, 'oldest')
    expect(firms()).toEqual([
      'Green Valley Snacks',
      'Fairview Creamery',
      'FRESHPOINT CENTRAL FLORIDA, INC.',
    ])

    await user.selectOptions(sortSelect, 'risk-low')
    expect(firms()).toEqual([
      'Green Valley Snacks',
      'Fairview Creamery',
      'FRESHPOINT CENTRAL FLORIDA, INC.',
    ])

    await user.selectOptions(sortSelect, 'risk-high')
    expect(firms()).toEqual([
      'FRESHPOINT CENTRAL FLORIDA, INC.',
      'Fairview Creamery',
      'Green Valley Snacks',
    ])
    expect(
      within(screen.getByRole('region', { name: 'Latest food recalls' })).getByText(
        /sorted by highest risk first/,
      ),
    ).toBeInTheDocument()

    await user.selectOptions(sortSelect, 'firm')
    expect(firms()).toEqual([
      'Fairview Creamery',
      'FRESHPOINT CENTRAL FLORIDA, INC.',
      'Green Valley Snacks',
    ])
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'Drug Recalls' }))
    expect(await screen.findByText('Kenvue Brands LLC')).toBeInTheDocument()
    expect(sortSelect).toHaveValue('firm')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('opens a slide-over drawer with full recall details and plain-English guidance', async () => {
    const user = userEvent.setup()
    stubFetch(
      jsonHandler((url) => {
        if (url === FOOD_INITIAL_URL) {
          return makeApiResponse([makeFoodClassOne(), makeFoodClassTwo()])
        }
        return makeApiResponse([makeDeviceRecall()])
      }),
    )

    render(<App />)

    const trigger = await screen.findByRole('button', {
      name: 'View recall details for FRESHPOINT CENTRAL FLORIDA, INC.: High Risk (Class I)',
    })
    await user.click(trigger)

    const dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getByRole('heading', { level: 2, name: 'FRESHPOINT CENTRAL FLORIDA, INC.' }),
    ).toBeInTheDocument()

    // Full, unclamped product description and the reason box.
    const product = within(dialog).getByText(/Item # 010851/)
    expect(product).toHaveTextContent('Best by Date 03/25')
    expect(within(dialog).getByText(/Breakfast Sandwiches were produced using recalled/)).toBeInTheDocument()

    // Distribution, lot/code info, recall number, and enforcement details.
    expect(within(dialog).getByText('Florida, Tennessee and Georgia')).toBeInTheDocument()
    expect(within(dialog).getByText('Best by 3/25')).toBeInTheDocument()
    expect(within(dialog).getAllByText('H-0273-2027').length).toBeGreaterThan(0)
    expect(within(dialog).getByText('319 units total')).toBeInTheDocument()
    expect(within(dialog).getByText('Voluntary: Firm initiated')).toBeInTheDocument()
    expect(within(dialog).getByText('Orlando, FL, United States')).toBeInTheDocument()
    expect(within(dialog).getByText('Dec 1, 2026')).toBeInTheDocument()

    // The Class I explainer card.
    expect(
      within(dialog).getByText(
        'This recall is high risk. The product could cause serious health problems or death.',
      ),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText('This is general information, not medical advice.'),
    ).toBeInTheDocument()

    await user.keyboard('{Escape}')
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(trigger).toHaveFocus()
    })
  })

  it('re-queries when switching categories and when using example chips', async () => {
    const user = userEvent.setup()
    const fetchMock = stubFetch(
      jsonHandler((url) => {
        if (url === FOOD_INITIAL_URL) return makeApiResponse([makeFoodClassOne()])
        if (url === DRUG_LATEST_URL) {
          return makeApiResponse([makeDrugRecall(), makeDrugRecall({ recall_number: 'D-0226-2027' })])
        }
        if (url === DRUG_IBUPROFEN_URL) return makeApiResponse([makeDrugRecall()])
        if (url === FOOD_LISTERIA_URL) return makeApiResponse([makeFoodClassOne()])
        throw new Error(`Unexpected URL: ${url}`)
      }),
    )

    render(<App />)
    await screen.findByRole('heading', { level: 3, name: 'FRESHPOINT CENTRAL FLORIDA, INC.' })

    const drugPill = screen.getByRole('button', { name: 'Drug Recalls' })
    await user.click(drugPill)

    expect((await screen.findAllByText('Kenvue Brands LLC')).length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { level: 2, name: 'Latest drug recalls' })).toBeInTheDocument()
    expect(drugPill).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Food Recalls' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(fetchMock.mock.calls[1]?.[0]).toBe(DRUG_LATEST_URL)

    await user.click(screen.getByRole('button', { name: 'Try searching for Ibuprofen in Drug Recalls' }))
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Results for "Ibuprofen"' }),
    ).toBeInTheDocument()
    expect(fetchMock.mock.calls[2]?.[0]).toBe(DRUG_IBUPROFEN_URL)
    expect(screen.getByRole('searchbox', { name: /Search recalls/ })).toHaveValue('Ibuprofen')

    await user.click(screen.getByRole('button', { name: 'Try searching for Listeria in Food Recalls' }))
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Results for "Listeria"' }),
    ).toBeInTheDocument()
    expect(fetchMock.mock.calls[3]?.[0]).toBe(FOOD_LISTERIA_URL)
    expect(screen.getByRole('button', { name: 'Food Recalls' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(
      await screen.findByRole('heading', { level: 3, name: 'FRESHPOINT CENTRAL FLORIDA, INC.' }),
    ).toBeInTheDocument()
  })

  it('submits a typed search, handles a 404 as an empty state, and can return to latest recalls', async () => {
    const user = userEvent.setup()
    const emptySearchUrl =
      'https://api.fda.gov/food/enforcement.json?search=(product_description:%22zzz%22+OR+recalling_firm:%22zzz%22+OR+reason_for_recall:%22zzz%22)&limit=20&sort=report_date:desc'
    const latestFoodUrl =
      'https://api.fda.gov/food/enforcement.json?limit=20&sort=report_date:desc'

    const fetchMock = stubFetch(
      jsonHandler((url) => {
        if (url === FOOD_INITIAL_URL) return makeApiResponse([makeFoodClassOne()])
        if (url === emptySearchUrl) return mockJsonResponse(make404Response(), 404)
        if (url === latestFoodUrl) return makeApiResponse([makeFoodClassTwo()])
        throw new Error(`Unexpected URL: ${url}`)
      }),
    )

    render(<App />)
    await screen.findByRole('heading', { level: 3, name: 'FRESHPOINT CENTRAL FLORIDA, INC.' })

    const searchbox = screen.getByRole('searchbox', { name: /Search recalls/ })
    await user.type(searchbox, 'zzz')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(await screen.findByText('No matching recalls found')).toBeInTheDocument()
    expect(screen.getByText(/We couldn't find any food recalls matching/)).toBeInTheDocument()
    expect(fetchMock.mock.calls[1]?.[0]).toBe(emptySearchUrl)

    const shown = screen.getByRole('group', { name: 'Total Results Shown' })
    expect(within(shown).getByText('0')).toBeInTheDocument()
    const highRisk = screen.getByRole('group', { name: 'High-Risk (Class I)' })
    expect(within(highRisk).getByText('0')).toBeInTheDocument()
    const ongoing = screen.getByRole('group', { name: 'Ongoing Status' })
    expect(within(ongoing).getByText('0')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'View latest food recalls' }))

    expect(await screen.findByText('Fairview Creamery')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Latest food recalls' })).toBeInTheDocument()
    expect(searchbox).toHaveValue('')
    expect(fetchMock.mock.calls[2]?.[0]).toBe(latestFoodUrl)
  })

  it('clears unsubmitted text without refetching, and resets an active search from the clear button', async () => {
    const user = userEvent.setup()
    const emptySearchUrl =
      'https://api.fda.gov/food/enforcement.json?search=(product_description:%22zzz%22+OR+recalling_firm:%22zzz%22+OR+reason_for_recall:%22zzz%22)&limit=20&sort=report_date:desc'
    const latestFoodUrl =
      'https://api.fda.gov/food/enforcement.json?limit=20&sort=report_date:desc'

    const fetchMock = stubFetch(
      jsonHandler((url) => {
        if (url === FOOD_INITIAL_URL) return makeApiResponse([makeFoodClassOne()])
        if (url === emptySearchUrl) return mockJsonResponse(make404Response(), 404)
        if (url === latestFoodUrl) return makeApiResponse([makeFoodClassTwo()])
        throw new Error(`Unexpected URL: ${url}`)
      }),
    )

    render(<App />)
    await screen.findByRole('heading', { level: 3, name: 'FRESHPOINT CENTRAL FLORIDA, INC.' })

    const searchbox = screen.getByRole('searchbox', { name: /Search recalls/ })
    await user.type(searchbox, 'abc')
    await user.click(screen.getByRole('button', { name: 'Clear search' }))

    expect(searchbox).toHaveValue('')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(
      screen.getByRole('heading', { level: 3, name: 'FRESHPOINT CENTRAL FLORIDA, INC.' }),
    ).toBeInTheDocument()

    await user.type(searchbox, 'zzz')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(await screen.findByText('No matching recalls found')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear search' }))
    expect(await screen.findByText('Fairview Creamery')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Latest food recalls' })).toBeInTheDocument()
    expect(searchbox).toHaveValue('')
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(fetchMock.mock.calls[2]?.[0]).toBe(latestFoodUrl)
  })

  it('shows a friendly error for failed requests and recovers when retrying', async () => {
    const user = userEvent.setup()
    let listeriaAttempts = 0
    const fetchMock = stubFetch(
      jsonHandler((url) => {
        if (url === FOOD_INITIAL_URL) return makeApiResponse([makeFoodClassOne()])
        if (url === FOOD_LISTERIA_URL) {
          listeriaAttempts += 1
          if (listeriaAttempts === 1) {
            return mockJsonResponse({ error: { code: 'SERVER_ERROR' } }, 503)
          }
          return makeApiResponse([makeFoodClassTwo()], { total: 1 })
        }
        throw new Error(`Unexpected URL: ${url}`)
      }),
    )

    render(<App />)
    await screen.findByRole('heading', { level: 3, name: 'FRESHPOINT CENTRAL FLORIDA, INC.' })

    await user.click(screen.getByRole('button', { name: 'Try searching for Listeria in Food Recalls' }))

    const alert = await screen.findByRole('alert')
    expect(within(alert).getByText('openFDA is having trouble responding')).toBeInTheDocument()
    expect(within(alert).getByText(/Please try again shortly/)).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(readRecallCache(FOOD_LISTERIA_URL)).toBeNull()

    await user.click(within(alert).getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('Fairview Creamery')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(fetchMock.mock.calls[2]?.[0]).toBe(FOOD_LISTERIA_URL)
  })

  it('serves a fresh cached response without fetching, including after a reload', async () => {
    const recall = normalizeRecall(makeFoodClassTwo(), 'food', 0)
    if (!recall) throw new Error('fixture did not normalize')
    const cached: RecallSearchResponse = {
      recalls: [recall],
      totalMatches: 1,
      lastUpdated: '2026-12-16',
    }
    const checkedAt = Date.now() - 5 * 60 * 1000
    writeRecallCache(FOOD_INITIAL_URL, cached, checkedAt)
    // Drop the memory layer so this behaves like a page reload reading storage.
    clearRecallMemoryCache()

    const fetchMock = stubFetch(() => {
      throw new Error('fetch should not be called for a fresh cache hit')
    })

    render(<App />)

    expect(await screen.findByText('Fairview Creamery')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(screen.getByText(`Checked ${formatCheckedTime(checkedAt)}`)).toBeInTheDocument()
    expect(screen.getByText('Data updated Dec 16, 2026')).toBeInTheDocument()
    expect(screen.queryByText('Refreshing...')).not.toBeInTheDocument()
  })

  it('reuses cached results when toggling back to a previously viewed category', async () => {
    const user = userEvent.setup()
    const fetchMock = stubFetch(
      jsonHandler((url) => {
        if (url === FOOD_INITIAL_URL) return makeApiResponse([makeFoodClassOne()])
        if (url === DRUG_LATEST_URL) return makeApiResponse([makeDrugRecall()])
        if (url === FOOD_LATEST_URL) return makeApiResponse([makeFoodClassTwo()])
        throw new Error(`Unexpected URL: ${url}`)
      }),
    )

    render(<App />)
    await screen.findByRole('heading', { level: 3, name: 'FRESHPOINT CENTRAL FLORIDA, INC.' })

    await user.click(screen.getByRole('button', { name: 'Drug Recalls' }))
    expect(await screen.findByText('Kenvue Brands LLC')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Food Recalls' }))
    expect(await screen.findByText('Fairview Creamery')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Drug Recalls' }))
    expect(await screen.findByText('Kenvue Brands LLC')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('shows stale cached results immediately and swaps in fresh results after revalidating', async () => {
    const recall = normalizeRecall(makeFoodClassOne(), 'food', 0)
    if (!recall) throw new Error('fixture did not normalize')
    const staleAt = Date.now() - 15 * 60 * 1000
    writeRecallCache(
      FOOD_INITIAL_URL,
      { recalls: [recall], totalMatches: 1, lastUpdated: '2026-12-16' },
      staleAt,
    )
    clearRecallMemoryCache()

    let resolveFetch: (response: Response) => void = () => {}
    const fetchMock = vi.fn(
      (_input: RequestInfo | URL, _init?: RequestInit) =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve
        }),
    )
    vi.stubGlobal('fetch', fetchMock)

    render(<App />)

    // Stale data is on screen right away while the background request runs.
    expect(
      screen.getByRole('heading', { level: 3, name: 'FRESHPOINT CENTRAL FLORIDA, INC.' }),
    ).toBeInTheDocument()
    expect(screen.getByText(`Checked ${formatCheckedTime(staleAt)}`)).toBeInTheDocument()
    expect(screen.getByText('Refreshing...')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]?.[0]).toBe(FOOD_INITIAL_URL)

    resolveFetch(mockJsonResponse(makeApiResponse([makeFoodClassTwo()])))

    expect(await screen.findByText('Fairview Creamery')).toBeInTheDocument()
    await waitFor(() => {
      expect(
        screen.queryByRole('heading', { level: 3, name: 'FRESHPOINT CENTRAL FLORIDA, INC.' }),
      ).not.toBeInTheDocument()
    })
    expect(screen.queryByText('Refreshing...')).not.toBeInTheDocument()
    expect(screen.queryByText(/^Checked /)).not.toBeInTheDocument()
  })

  it('keeps stale cached results when revalidation fails and recovers via retry', async () => {
    const user = userEvent.setup()
    const recall = normalizeRecall(makeFoodClassOne(), 'food', 0)
    if (!recall) throw new Error('fixture did not normalize')
    const staleAt = Date.now() - 15 * 60 * 1000
    writeRecallCache(
      FOOD_INITIAL_URL,
      { recalls: [recall], totalMatches: 1, lastUpdated: '2026-12-16' },
      staleAt,
    )
    clearRecallMemoryCache()

    let attempts = 0
    const fetchMock = stubFetch(
      jsonHandler((url) => {
        expect(url).toBe(FOOD_INITIAL_URL)
        attempts += 1
        if (attempts === 1) return mockJsonResponse({ error: { code: 'SERVER_ERROR' } }, 503)
        return makeApiResponse([makeFoodClassTwo()])
      }),
    )

    render(<App />)

    expect(await screen.findByText(/Couldn't refresh from openFDA/)).toBeInTheDocument()
    expect(screen.getByText(`Checked ${formatCheckedTime(staleAt)}`)).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 3, name: 'FRESHPOINT CENTRAL FLORIDA, INC.' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('Fairview Creamery')).toBeInTheDocument()
    expect(screen.queryByText(/Couldn't refresh from openFDA/)).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('forces a network refresh from the Refresh control', async () => {
    const user = userEvent.setup()
    let response = makeApiResponse([makeFoodClassOne()])
    const fetchMock = stubFetch(
      jsonHandler((url) => {
        expect(url).toBe(FOOD_INITIAL_URL)
        return response
      }),
    )

    render(<App />)
    await screen.findByRole('heading', { level: 3, name: 'FRESHPOINT CENTRAL FLORIDA, INC.' })
    expect(fetchMock).toHaveBeenCalledTimes(1)

    response = makeApiResponse([makeFoodClassTwo()])
    await user.click(screen.getByRole('button', { name: 'Refresh recall data' }))

    expect(await screen.findByText('Fairview Creamery')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[1]?.[0]).toBe(FOOD_INITIAL_URL)
  })

  it('caches empty 404 results so repeating the same search does not refetch', async () => {
    const user = userEvent.setup()
    const emptySearchUrl =
      'https://api.fda.gov/food/enforcement.json?search=(product_description:%22zzz%22+OR+recalling_firm:%22zzz%22+OR+reason_for_recall:%22zzz%22)&limit=20&sort=report_date:desc'

    const fetchMock = stubFetch(
      jsonHandler((url) => {
        if (url === FOOD_INITIAL_URL) return makeApiResponse([makeFoodClassOne()])
        if (url === emptySearchUrl) return mockJsonResponse(make404Response(), 404)
        throw new Error(`Unexpected URL: ${url}`)
      }),
    )

    render(<App />)
    await screen.findByRole('heading', { level: 3, name: 'FRESHPOINT CENTRAL FLORIDA, INC.' })

    const searchbox = screen.getByRole('searchbox', { name: /Search recalls/ })
    await user.type(searchbox, 'zzz')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(await screen.findByText('No matching recalls found')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)

    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(screen.getByText('No matching recalls found')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('tracks custom analytics events without sending typed search text', async () => {
    const user = userEvent.setup()
    const va = vi.fn()
    vi.stubGlobal('va', va)
    stubFetch(
      jsonHandler((url) => {
        if (url === FOOD_INITIAL_URL) return makeApiResponse([makeFoodClassOne()])
        if (url.startsWith('https://api.fda.gov/food/enforcement.json?search=')) {
          return makeApiResponse([makeFoodClassOne()])
        }
        if (url === DRUG_LATEST_URL) return makeApiResponse([makeDrugRecall()])
        if (url.startsWith('https://api.fda.gov/drug/enforcement.json?search=')) {
          return makeApiResponse([makeDrugRecall()])
        }
        throw new Error(`Unexpected URL: ${url}`)
      }),
    )

    render(<App />)
    await screen.findByRole('heading', { level: 3, name: 'FRESHPOINT CENTRAL FLORIDA, INC.' })

    const events = () =>
      va.mock.calls
        .filter(([type]) => type === 'event')
        .map(([, payload]) => {
          const { name, data } = payload as { name: string; data?: Record<string, unknown> }
          return { name, data }
        })

    const searchbox = screen.getByRole('searchbox', { name: /Search recalls/ })
    await user.type(searchbox, 'private symptom term')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await waitFor(() =>
      expect(events()).toContainEqual({
        name: 'search_submitted',
        data: { category: 'food', has_query: true },
      }),
    )
    expect(JSON.stringify(va.mock.calls)).not.toContain('private symptom term')

    await user.click(screen.getByRole('button', { name: 'Drug Recalls' }))
    await waitFor(() =>
      expect(events()).toContainEqual({
        name: 'category_selected',
        data: { category: 'drug' },
      }),
    )

    await user.click(
      screen.getByRole('button', { name: 'Try searching for Ibuprofen in Drug Recalls' }),
    )
    await waitFor(() =>
      expect(events()).toContainEqual({
        name: 'example_selected',
        data: { example: 'Ibuprofen', category: 'drug' },
      }),
    )
    await screen.findByRole('heading', { level: 2, name: 'Results for "Ibuprofen"' })

    await user.selectOptions(screen.getByRole('combobox', { name: 'Sort by' }), 'oldest')
    expect(events()).toContainEqual({ name: 'sort_changed', data: { sort: 'oldest' } })

    await user.click(
      screen.getByRole('button', {
        name: 'View recall details for Kenvue Brands LLC: Moderate Risk (Class II)',
      }),
    )
    await screen.findByRole('dialog')
    expect(events()).toContainEqual({
      name: 'recall_opened',
      data: { category: 'drug', classification: 'Class II', status: 'Ongoing' },
    })

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: 'Refresh recall data' }))
    expect(events()).toContainEqual({
      name: 'recalls_refreshed',
      data: { trigger: 'refresh', category: 'drug' },
    })
  })
})
