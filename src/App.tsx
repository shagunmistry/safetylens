import { useEffect, useRef, useState } from 'react'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { KpiStrip } from './components/KpiStrip'
import { RecallDrawer } from './components/RecallDrawer'
import { RecallFeed } from './components/RecallFeed'
import { SearchSection } from './components/SearchSection'
import { useRecallSearch, type RecallSearchState } from './hooks/useRecallSearch'
import type { RecallSearchParams } from './lib/openfda'
import { CATEGORY_META, countKpis, getSortOption } from './lib/recalls'
import type { RecallSort } from './lib/recalls'
import type { Recall } from './types/recall'

interface DrawerSelection {
  recall: Recall
  params: RecallSearchParams
}

function getAnnouncement(state: RecallSearchState, sort: RecallSort): string {
  const meta = CATEGORY_META[state.params.category]

  if (state.status === 'loading') {
    return state.params.query
      ? `Searching ${meta.lowerLabel} recalls for ${state.params.query}.`
      : `Loading the latest ${meta.lowerLabel} recalls.`
  }

  if (state.status === 'error') {
    return `Could not load recalls. ${state.error.message}`
  }

  if (state.meta.refreshing) {
    return state.params.query
      ? `Refreshing recalls for ${state.params.query}.`
      : `Refreshing the latest ${meta.lowerLabel} recalls.`
  }

  const count = state.data.recalls.length
  if (count === 0) {
    return state.params.query
      ? `No matching ${meta.lowerLabel} recalls found for ${state.params.query}.`
      : `No ${meta.lowerLabel} recalls are available right now.`
  }

  const sortSummary = getSortOption(sort).summary
  return state.params.query
    ? `${count} ${meta.lowerLabel} recalls shown for ${state.params.query}, sorted by ${sortSummary}.`
    : `${count} of the latest ${meta.lowerLabel} recalls shown, sorted by ${sortSummary}.`
}

function App() {
  const search = useRecallSearch()
  const { state } = search
  const [sort, setSort] = useState<RecallSort>('newest')
  const [selection, setSelection] = useState<DrawerSelection | null>(null)
  const [returnFocusTo, setReturnFocusTo] = useState<HTMLButtonElement | null>(null)
  const lastRequestParamsRef = useRef<RecallSearchParams | null>(null)

  // Scroll the results into view after the first search or category change.
  // The initial page load stays at the top.
  useEffect(() => {
    const previousParams = lastRequestParamsRef.current
    lastRequestParamsRef.current = state.params
    if (previousParams === null || previousParams === state.params) return

    const resultsSection = document.getElementById('recalls')
    if (!resultsSection || typeof resultsSection.scrollIntoView !== 'function') return

    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    resultsSection.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }, [state.params])

  const loading = state.status === 'loading'
  const kpis = state.status === 'success' ? countKpis(state.data.recalls) : null
  const totalMatches = state.status === 'success' ? state.data.totalMatches : null
  const activeRecall = selection && selection.params === state.params ? selection.recall : null

  function handleSelectRecall(recall: Recall, trigger: HTMLButtonElement) {
    setReturnFocusTo(trigger)
    setSelection({ recall, params: state.params })
  }

  return (
    <div id="top" className="flex min-h-screen flex-col">
      <a
        href="#recalls"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-brand-blue focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to recall results
      </a>

      <Header />

      <main className="flex-1">
        <SearchSection
          inputValue={search.inputValue}
          onInputChange={search.setInputValue}
          onSubmit={search.submitSearch}
          category={state.params.category}
          activeQuery={state.params.query}
          isLoading={loading}
          onSelectCategory={search.selectCategory}
          onSelectExample={search.selectExample}
          onClear={search.clearSearch}
        />

        <section
          id="recalls"
          aria-labelledby="recall-feed-heading"
          className="mx-auto max-w-5xl scroll-mt-24 px-4 pb-20 sm:px-6 lg:px-8"
        >
          <div className="mt-8">
            <KpiStrip kpis={kpis} totalMatches={totalMatches} loading={loading} />
          </div>

          <RecallFeed
            state={state}
            sort={sort}
            onSortChange={setSort}
            onSelectRecall={handleSelectRecall}
            onRetry={search.retry}
            onRefresh={search.refresh}
            onBrowseLatest={search.browseLatest}
          />
        </section>
      </main>

      <Footer />

      <RecallDrawer
        recall={activeRecall}
        onClose={() => setSelection(null)}
        returnFocusTo={returnFocusTo}
      />

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {getAnnouncement(state, sort)}
      </div>
    </div>
  )
}

export default App
