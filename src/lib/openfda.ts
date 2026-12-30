import type { Recall, RecallCategory } from '../types/recall'
import { normalizeRecall } from './recalls'

export const OPENFDA_BASE_URL = 'https://api.fda.gov'
export const INITIAL_RESULT_LIMIT = 15
export const SEARCH_RESULT_LIMIT = 20

export interface RecallSearchParams {
  category: RecallCategory
  query: string
  limit: number
}

export interface RecallSearchResponse {
  recalls: Recall[]
  /** Total matching records reported by openFDA, when available. */
  totalMatches: number | null
  /** Dataset update date from openFDA meta.last_updated (YYYY-MM-DD), when available. */
  lastUpdated: string | null
}

export type OpenFdaErrorKind =
  | 'network'
  | 'rate-limit'
  | 'server'
  | 'client'
  | 'invalid-response'

export class OpenFdaError extends Error {
  readonly kind: OpenFdaErrorKind
  readonly status: number | undefined

  constructor(kind: OpenFdaErrorKind, message: string, status?: number) {
    super(message)
    this.name = 'OpenFdaError'
    this.kind = kind
    this.status = status
  }
}

export function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  )
}

/** Collapses whitespace and replaces control characters in user-entered text. */
export function normalizeQuery(value: string): string {
  let printable = ''
  for (const character of value) {
    const codePoint = character.codePointAt(0) ?? 0
    printable += codePoint < 32 || codePoint === 127 ? ' ' : character
  }
  return printable.replace(/\s+/g, ' ').trim()
}

/** Escapes Lucene special characters that would break out of a quoted phrase. */
export function escapeQueryTerm(value: string): string {
  return normalizeQuery(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

/**
 * Builds the openFDA search expression. The three fields are OR-ed together and
 * separators use "+" just as in openFDA's documented query syntax.
 */
export function buildSearchExpression(query: string): string {
  const term = encodeURIComponent(escapeQueryTerm(query))
  return `(product_description:%22${term}%22+OR+recalling_firm:%22${term}%22+OR+reason_for_recall:%22${term}%22)`
}

export function buildEndpointUrl({ category, query, limit }: RecallSearchParams): string {
  const parts: string[] = []
  const normalizedQuery = normalizeQuery(query)

  if (normalizedQuery) {
    parts.push(`search=${buildSearchExpression(normalizedQuery)}`)
  }
  parts.push(`limit=${limit}`)
  parts.push('sort=report_date:desc')

  return `${OPENFDA_BASE_URL}/${category}/enforcement.json?${parts.join('&')}`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export async function fetchRecalls({
  category,
  query,
  limit,
  signal,
}: RecallSearchParams & { signal?: AbortSignal }): Promise<RecallSearchResponse> {
  const url = buildEndpointUrl({ category, query, limit })

  let response: Response
  try {
    response = await fetch(url, {
      signal,
      headers: { Accept: 'application/json' },
    })
  } catch (error) {
    if (isAbortError(error)) throw error
    throw new OpenFdaError(
      'network',
      'We could not reach the openFDA service. Check your connection and try again.',
    )
  }

  // openFDA returns 404 when a search has zero matches. That is an empty result,
  // not an application error.
  if (response.status === 404) {
    return { recalls: [], totalMatches: 0, lastUpdated: null }
  }

  if (response.status === 429) {
    throw new OpenFdaError(
      'rate-limit',
      'openFDA is receiving too many requests right now. Please wait a moment and try again.',
      429,
    )
  }

  if (!response.ok) {
    const kind: OpenFdaErrorKind = response.status >= 500 ? 'server' : 'client'
    throw new OpenFdaError(
      kind,
      kind === 'server'
        ? 'openFDA is having trouble responding right now. Please try again shortly.'
        : 'openFDA could not process that search. Try different keywords or check the spelling.',
      response.status,
    )
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new OpenFdaError(
      'invalid-response',
      'openFDA returned a response we could not read. Please try again.',
    )
  }

  if (!isRecord(payload) || !Array.isArray(payload.results)) {
    throw new OpenFdaError(
      'invalid-response',
      'openFDA returned a response we could not read. Please try again.',
    )
  }

  const recalls = payload.results
    .map((record, index) => normalizeRecall(record, category, index))
    .filter((recall): recall is Recall => recall !== null)

  const meta = isRecord(payload.meta) ? payload.meta : {}
  const resultsMeta = isRecord(meta.results) ? meta.results : {}
  const totalMatches =
    typeof resultsMeta.total === 'number' && Number.isFinite(resultsMeta.total)
      ? resultsMeta.total
      : null
  const lastUpdated =
    typeof meta.last_updated === 'string' && meta.last_updated.trim()
      ? meta.last_updated.trim()
      : null

  return { recalls, totalMatches, lastUpdated }
}
