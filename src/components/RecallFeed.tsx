import { useId, useMemo } from 'react'
import {
  ArrowRight,
  ArrowUpDown,
  CalendarDays,
  ChevronDown,
  Clock,
  CloudOff,
  RefreshCw,
  SearchX,
} from 'lucide-react'
import type { RecallSearchState } from '../hooks/useRecallSearch'
import type { OpenFdaErrorKind } from '../lib/openfda'
import {
  CATEGORY_META,
  formatCheckedTime,
  formatRecallDate,
  getSortOption,
  SORT_OPTIONS,
  sortRecalls,
  type RecallSort,
} from '../lib/recalls'
import type { Recall, RecallCategory } from '../types/recall'
import { RecallCard } from './RecallCard'

interface RecallFeedProps {
  state: RecallSearchState
  sort: RecallSort
  onSortChange: (sort: RecallSort) => void
  onSelectRecall: (recall: Recall, trigger: HTMLButtonElement) => void
  onRetry: () => void
  onRefresh: () => void
  onBrowseLatest: (category?: RecallCategory) => void
}

const ERROR_TITLES: Record<OpenFdaErrorKind, string> = {
  'rate-limit': 'Too many requests right now',
  network: "We couldn't reach openFDA",
  server: 'openFDA is having trouble responding',
  client: "That search couldn't be completed",
  'invalid-response': "We couldn't read the recall data",
}

const PRIMARY_BUTTON_CLASSES =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2'

interface FeedHeaderProps {
  state: RecallSearchState
  sort: RecallSort
  onRefresh: () => void
}

function FeedHeader({ state, sort, onRefresh }: FeedHeaderProps) {
  const { category, query, limit } = state.params
  const categoryMeta = CATEGORY_META[category]
  const success = state.status === 'success' ? state : null
  const lastUpdated =
    success && success.data.lastUpdated ? formatRecallDate(success.data.lastUpdated) : null
  const checkedAt = success?.meta.fromCache ? formatCheckedTime(success.meta.fetchedAt) : null
  const refreshing = success?.meta.refreshing ?? false
  const sortSummary = getSortOption(sort).summary

  const title = query ? (
    <>
      Results for <span className="break-words">"{query}"</span>
    </>
  ) : (
    <>Latest {categoryMeta.lowerLabel} recalls</>
  )

  const subtitle = query
    ? sort === 'newest'
      ? `Up to ${limit} recent ${categoryMeta.lowerLabel} recalls matching your search, newest first.`
      : `Up to ${limit} recent ${categoryMeta.lowerLabel} recalls matching your search, sorted by ${sortSummary}.`
    : sort === 'newest'
      ? `The ${limit} most recent ${categoryMeta.lowerLabel} recall reports from openFDA, newest first.`
      : `The ${limit} most recent ${categoryMeta.lowerLabel} recall reports from openFDA, sorted by ${sortSummary}.`

  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 border-b border-brand-line pb-4">
      <div className="min-w-0">
        <h2
          id="recall-feed-heading"
          className="break-words font-serif text-[26px] font-normal leading-tight tracking-[-0.015em] text-brand-navy sm:text-[32px]"
        >
          {title}
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-brand-muted">{subtitle}</p>
      </div>

      <div className="flex shrink-0 flex-col gap-1.5 pb-0.5 sm:items-end">
        {lastUpdated ? (
          <span className="inline-flex items-center gap-1.5 text-xs text-brand-muted">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Data updated {lastUpdated}
          </span>
        ) : null}

        {success ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-brand-muted">
            {checkedAt ? <span>Checked {checkedAt}</span> : null}
            {refreshing ? (
              <span className="inline-flex items-center gap-1.5">
                <RefreshCw
                  className="h-3.5 w-3.5 motion-safe:animate-spin"
                  aria-hidden="true"
                />
                Refreshing...
              </span>
            ) : null}
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              aria-label="Refresh recall data"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-sm px-1 -mx-1 text-xs font-semibold text-brand-blue underline decoration-brand-blue/35 underline-offset-[3px] transition-colors hover:text-brand-blue-dark hover:decoration-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-0 sm:px-0"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}

interface SortToolbarProps {
  sort: RecallSort
  resultCount: number
  onSortChange: (sort: RecallSort) => void
}

function SortToolbar({ sort, resultCount, onSortChange }: SortToolbarProps) {
  const selectId = useId()
  const hintId = useId()

  return (
    <div className="mb-4 flex flex-col gap-2 rounded-lg border border-brand-line bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="flex min-w-0 flex-1 items-center gap-3 sm:flex-none">
        <label
          htmlFor={selectId}
          className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-muted"
        >
          <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
          Sort by
        </label>
        <div className="relative min-w-0 flex-1 sm:flex-none">
          <select
            id={selectId}
            value={sort}
            onChange={(event) => onSortChange(event.target.value as RecallSort)}
            aria-describedby={hintId}
            className="h-11 w-full min-w-0 appearance-none rounded-md border border-brand-line bg-white pl-3 pr-9 text-sm font-medium text-brand-navy outline-none transition-[border-color,box-shadow] focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 sm:w-64"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted"
            aria-hidden="true"
          />
        </div>
      </div>
      <p id={hintId} className="text-xs text-brand-muted">
        Applies to the {resultCount} results shown.
      </p>
    </div>
  )
}

function FeedSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="rounded-lg border border-l-4 border-brand-line border-l-brand-line bg-white p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center gap-2">
            <div className="h-6 w-36 animate-pulse rounded-md bg-brand-line" />
            <div className="h-6 w-20 animate-pulse rounded-full bg-brand-line-soft" />
            <div className="ml-auto h-4 w-24 animate-pulse rounded bg-brand-line-soft" />
          </div>
          <div className="mt-3 h-3 w-56 max-w-full animate-pulse rounded bg-brand-line-soft" />
          <div className="mt-5 h-3 w-24 animate-pulse rounded bg-brand-line-soft" />
          <div className="mt-2.5 h-5 w-2/3 animate-pulse rounded bg-brand-line" />
          <div className="mt-3.5 space-y-2">
            <div className="h-3.5 w-full animate-pulse rounded bg-brand-line-soft" />
            <div className="h-3.5 w-4/5 animate-pulse rounded bg-brand-line-soft" />
          </div>
          <div className="mt-5 rounded-r-md border-y border-r border-l-4 border-brand-gold-line border-l-brand-gold-line bg-brand-gold/60 p-4">
            <div className="h-3 w-28 animate-pulse rounded bg-brand-gold-line" />
            <div className="mt-3 space-y-2">
              <div className="h-3.5 w-full animate-pulse rounded bg-brand-gold-line/70" />
              <div className="h-3.5 w-3/4 animate-pulse rounded bg-brand-gold-line/70" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

interface EmptyStateProps {
  query: string
  category: RecallCategory
  onBrowseLatest: (category?: RecallCategory) => void
}

function EmptyState({ query, category, onBrowseLatest }: EmptyStateProps) {
  const meta = CATEGORY_META[category]
  return (
    <div className="rounded-lg border border-brand-line bg-white px-6 py-12 text-center sm:py-16">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg bg-brand-sky text-brand-blue">
        <SearchX className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-5 font-serif text-2xl font-semibold tracking-[-0.01em] text-brand-navy">
        {query ? 'No matching recalls found' : 'No recalls to show right now'}
      </h3>
      <p className="mx-auto mt-2 max-w-md text-pretty text-sm leading-6 text-brand-muted">
        {query ? (
          <>
            We couldn't find any {meta.lowerLabel} recalls matching{' '}
            <span className="font-medium text-brand-ink">"{query}"</span>. Try a shorter or more
            general term, check the spelling, or browse the latest recalls.
          </>
        ) : (
          <>
            openFDA has no {meta.lowerLabel} recall records to show right now. Please check back
            soon.
          </>
        )}
      </p>
      <button
        type="button"
        onClick={() => onBrowseLatest(category)}
        className={`mt-6 ${PRIMARY_BUTTON_CLASSES}`}
      >
        <CalendarDays className="h-4 w-4" aria-hidden="true" />
        View latest {meta.lowerLabel} recalls
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  )
}

interface ErrorStateProps {
  errorKind: OpenFdaErrorKind
  message: string
  onRetry: () => void
}

function ErrorState({ errorKind, message, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-brand-line bg-white px-6 py-12 text-center sm:py-16"
    >
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg bg-brand-sky text-brand-blue">
        <CloudOff className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-5 font-serif text-2xl font-semibold tracking-[-0.01em] text-brand-navy">
        {ERROR_TITLES[errorKind]}
      </h3>
      <p className="mx-auto mt-2 max-w-md text-pretty text-sm leading-6 text-brand-muted">
        {message}
      </p>
      <button type="button" onClick={onRetry} className={`mt-6 ${PRIMARY_BUTTON_CLASSES}`}>
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        Try again
      </button>
    </div>
  )
}

export function RecallFeed({
  state,
  sort,
  onSortChange,
  onSelectRecall,
  onRetry,
  onRefresh,
  onBrowseLatest,
}: RecallFeedProps) {
  const refreshFailed =
    state.status === 'success' && state.meta.refreshError !== null
      ? {
          checkedAt: formatCheckedTime(state.meta.fetchedAt),
        }
      : null

  const recalls = useMemo(
    () => (state.status === 'success' ? sortRecalls(state.data.recalls, sort) : []),
    [state, sort],
  )

  return (
    <div className="mt-8">
      <FeedHeader state={state} sort={sort} onRefresh={onRefresh} />

      {refreshFailed ? (
        <div
          role="status"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-brand-gold-line bg-brand-gold/60 px-4 py-3 text-sm text-brand-ink"
        >
          <p>
            Couldn't refresh from openFDA. Showing saved results checked{' '}
            {refreshFailed.checkedAt}.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-sm px-1 -mx-1 text-sm font-semibold text-brand-blue underline decoration-brand-blue/35 underline-offset-[3px] transition-colors hover:text-brand-blue-dark hover:decoration-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 sm:min-h-0 sm:px-0"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Try again
          </button>
        </div>
      ) : null}

      {state.status === 'success' && state.data.recalls.length > 0 ? (
        <SortToolbar sort={sort} resultCount={recalls.length} onSortChange={onSortChange} />
      ) : null}

      <div aria-busy={state.status === 'loading'}>
        {state.status === 'loading' ? <FeedSkeleton /> : null}

        {state.status === 'error' ? (
          <ErrorState
            errorKind={state.error.kind}
            message={state.error.message}
            onRetry={onRetry}
          />
        ) : null}

        {state.status === 'success' && recalls.length === 0 ? (
          <EmptyState
            query={state.params.query}
            category={state.params.category}
            onBrowseLatest={onBrowseLatest}
          />
        ) : null}

        {state.status === 'success' && recalls.length > 0 ? (
          <ol className="space-y-4" aria-label="Recall results">
            {recalls.map((recall) => (
              <li key={recall.id}>
                <RecallCard recall={recall} onSelect={onSelectRecall} />
              </li>
            ))}
          </ol>
        ) : null}
      </div>
    </div>
  )
}
