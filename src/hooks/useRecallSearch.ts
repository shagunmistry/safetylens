import { useCallback, useEffect, useState } from 'react'
import type { ExampleSearch } from '../lib/recalls'
import {
  buildEndpointUrl,
  fetchRecalls,
  INITIAL_RESULT_LIMIT,
  isAbortError,
  normalizeQuery,
  OpenFdaError,
  SEARCH_RESULT_LIMIT,
  type RecallSearchParams,
  type RecallSearchResponse,
} from '../lib/openfda'
import { readRecallCache, writeRecallCache } from '../lib/recallCache'
import type { RecallCategory } from '../types/recall'

export interface RecallSearchMeta {
  /** Epoch milliseconds when this data was fetched from openFDA. */
  fetchedAt: number
  /** True when the displayed data came from the session cache. */
  fromCache: boolean
  /** True when cached data is past the fresh TTL and may be outdated. */
  stale: boolean
  /** True while a background revalidation or manual refresh is in flight. */
  refreshing: boolean
  /** Set when a refresh failed while cached data remains on screen. */
  refreshError: OpenFdaError | null
}

export type RecallSearchState =
  | { status: 'loading'; params: RecallSearchParams }
  | {
      status: 'success'
      params: RecallSearchParams
      data: RecallSearchResponse
      meta: RecallSearchMeta
    }
  | { status: 'error'; params: RecallSearchParams; error: OpenFdaError }

const INITIAL_PARAMS: RecallSearchParams = {
  category: 'food',
  query: '',
  limit: INITIAL_RESULT_LIMIT,
}

interface SearchRequest {
  params: RecallSearchParams
  /** True when cache must be skipped (retry or manual refresh). */
  forceNetwork: boolean
}

function createInitialState(params: RecallSearchParams): RecallSearchState {
  const cached = readRecallCache(buildEndpointUrl(params))
  if (!cached) return { status: 'loading', params }

  return {
    status: 'success',
    params,
    data: cached.response,
    meta: {
      fetchedAt: cached.fetchedAt,
      fromCache: true,
      stale: cached.stale,
      refreshing: cached.stale,
      refreshError: null,
    },
  }
}

export interface UseRecallSearchResult {
  inputValue: string
  setInputValue: (value: string) => void
  state: RecallSearchState
  submitSearch: () => void
  selectCategory: (category: RecallCategory) => void
  selectExample: (example: ExampleSearch) => void
  clearSearch: () => void
  browseLatest: (category?: RecallCategory) => void
  retry: () => void
  refresh: () => void
}

export function useRecallSearch(): UseRecallSearchResult {
  const [inputValue, setInputValue] = useState('')
  const [request, setRequest] = useState<SearchRequest>({
    params: INITIAL_PARAMS,
    forceNetwork: false,
  })
  const [state, setState] = useState<RecallSearchState>(() =>
    createInitialState(INITIAL_PARAMS),
  )
  const { params } = request

  useEffect(() => {
    const requestParams = request.params
    const url = buildEndpointUrl(requestParams)
    const cached = readRecallCache(url)

    // Fresh cache hits are already on screen; no network request is needed.
    if (!request.forceNetwork && cached && !cached.stale) return

    let active = true
    const controller = new AbortController()

    fetchRecalls({
      category: requestParams.category,
      query: requestParams.query,
      limit: requestParams.limit,
      signal: controller.signal,
    })
      .then((data) => {
        if (!active) return
        const fetchedAt = Date.now()
        writeRecallCache(url, data, fetchedAt)
        setState({
          status: 'success',
          params: requestParams,
          data,
          meta: {
            fetchedAt,
            fromCache: false,
            stale: false,
            refreshing: false,
            refreshError: null,
          },
        })
      })
      .catch((error: unknown) => {
        if (!active || isAbortError(error)) return
        const normalizedError =
          error instanceof OpenFdaError
            ? error
            : new OpenFdaError(
                'network',
                'Something went wrong while loading recalls. Please try again.',
              )

        // Keep usable cached results on screen instead of replacing them with
        // an error state when a background or manual refresh fails.
        const fallback = readRecallCache(url)
        if (fallback) {
          setState({
            status: 'success',
            params: requestParams,
            data: fallback.response,
            meta: {
              fetchedAt: fallback.fetchedAt,
              fromCache: true,
              stale: fallback.stale,
              refreshing: false,
              refreshError: normalizedError,
            },
          })
        } else {
          setState({ status: 'error', params: requestParams, error: normalizedError })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [request])

  const startRequest = useCallback((next: RecallSearchParams) => {
    setState(createInitialState(next))
    setRequest({ params: next, forceNetwork: false })
  }, [])

  const submitSearch = useCallback(() => {
    const query = normalizeQuery(inputValue)
    startRequest({ category: params.category, query, limit: SEARCH_RESULT_LIMIT })
  }, [inputValue, params.category, startRequest])

  const selectCategory = useCallback(
    (category: RecallCategory) => {
      if (category === params.category) return
      startRequest({
        category,
        query: normalizeQuery(inputValue),
        limit: SEARCH_RESULT_LIMIT,
      })
    },
    [inputValue, params.category, startRequest],
  )

  const selectExample = useCallback(
    (example: ExampleSearch) => {
      const term = normalizeQuery(example.term)
      setInputValue(example.term)
      startRequest({ category: example.category, query: term, limit: SEARCH_RESULT_LIMIT })
    },
    [startRequest],
  )

  const clearSearch = useCallback(() => {
    setInputValue('')
    // Clearing unsubmitted text should not refetch the feed.
    if (params.query) {
      startRequest({ category: params.category, query: '', limit: SEARCH_RESULT_LIMIT })
    }
  }, [params.category, params.query, startRequest])

  const browseLatest = useCallback(
    (category: RecallCategory = params.category) => {
      setInputValue('')
      startRequest({ category, query: '', limit: SEARCH_RESULT_LIMIT })
    },
    [params.category, startRequest],
  )

  const forceRefresh = useCallback(() => {
    setState((current) =>
      current.status === 'success'
        ? {
            ...current,
            meta: { ...current.meta, refreshing: true, refreshError: null },
          }
        : { status: 'loading', params: current.params },
    )
    setRequest((current) => ({ params: current.params, forceNetwork: true }))
  }, [])

  return {
    inputValue,
    setInputValue,
    state,
    submitSearch,
    selectCategory,
    selectExample,
    clearSearch,
    browseLatest,
    retry: forceRefresh,
    refresh: forceRefresh,
  }
}
