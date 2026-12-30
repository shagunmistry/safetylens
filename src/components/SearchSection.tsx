import { useId, type FormEvent } from 'react'
import {
  HeartPulse,
  LoaderCircle,
  Pill,
  Search,
  UtensilsCrossed,
  X,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '../lib/cn'
import {
  CATEGORY_META,
  EXAMPLE_SEARCHES,
  type ExampleSearch,
} from '../lib/recalls'
import { RECALL_CATEGORIES, type RecallCategory } from '../types/recall'

const CATEGORY_ICONS: Record<RecallCategory, LucideIcon> = {
  food: UtensilsCrossed,
  drug: Pill,
  device: HeartPulse,
}

interface SearchSectionProps {
  inputValue: string
  onInputChange: (value: string) => void
  onSubmit: () => void
  category: RecallCategory
  activeQuery: string
  isLoading: boolean
  onSelectCategory: (category: RecallCategory) => void
  onSelectExample: (example: ExampleSearch) => void
  onClear: () => void
}

export function SearchSection({
  inputValue,
  onInputChange,
  onSubmit,
  category,
  activeQuery,
  isLoading,
  onSelectCategory,
  onSelectExample,
  onClear,
}: SearchSectionProps) {
  const inputId = useId()
  const showSpinner = isLoading && activeQuery.length > 0

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit()
  }

  return (
    <section className="border-b border-brand-line bg-brand-sky">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
        <div className="grid items-center gap-7 sm:gap-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,540px)] xl:gap-14">
          <div className="max-w-xl">
            <h1 className="font-serif text-[30px] font-normal leading-[1.1] tracking-[-0.02em] text-brand-navy sm:text-5xl lg:text-[48px]">
              Search FDA recalls
            </h1>

            <p className="mt-4 max-w-lg text-pretty text-[15px] leading-7 text-brand-muted sm:mt-5 sm:text-[17px] sm:leading-8">
              Look up recent food, drug, and medical device recall records from openFDA by product,
              brand, or company. Each result shows the FDA risk class, why the product was recalled,
              and what to do next.
            </p>
          </div>

          <div className="overflow-hidden rounded-lg border border-brand-line bg-white shadow-[0_22px_48px_-36px_rgba(11,43,76,0.5)]">
            <div className="border-t-4 border-brand-blue px-5 pb-5 pt-4 sm:px-6 sm:pb-6 sm:pt-5">
              <div>
                <h2 className="font-serif text-[22px] font-semibold leading-tight tracking-[-0.01em] text-brand-navy">
                  Search recall records
                </h2>
                <p className="mt-1 text-sm text-brand-muted">
                  Search by brand, product name, or company.
                </p>
              </div>

              <form role="search" onSubmit={handleSubmit} noValidate className="mt-4">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <label htmlFor={inputId} className="sr-only">
                      Search recalls by brand, product, or company
                    </label>
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-brand-muted"
                      aria-hidden="true"
                    />
                    <input
                      id={inputId}
                      type="search"
                      value={inputValue}
                      onChange={(event) => onInputChange(event.target.value)}
                      placeholder="Search by keyword"
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      enterKeyHint="search"
                      maxLength={120}
                      className="search-input h-12 w-full rounded-md border border-brand-line bg-white py-3 pl-10 pr-11 text-base text-brand-navy outline-none transition-[border-color,box-shadow] placeholder:text-brand-muted focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20"
                    />
                    {inputValue.length > 0 && (
                      <button
                        type="button"
                        onClick={onClear}
                        aria-label="Clear search"
                        className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-brand-muted transition-colors hover:bg-brand-sky hover:text-brand-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-md bg-brand-blue px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 active:bg-[#003a7d]"
                  >
                    {showSpinner ? (
                      <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : null}
                    {showSpinner ? 'Searching...' : 'Search'}
                  </button>
                </div>
              </form>

              <div className="mt-5 border-t border-brand-line-soft pt-4">
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-muted">
                    Category
                  </span>
                  <div role="group" aria-label="Recall category" className="flex flex-wrap gap-1.5">
                    {RECALL_CATEGORIES.map((item) => {
                      const Icon = CATEGORY_ICONS[item]
                      const active = item === category
                      return (
                        <button
                          key={item}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onSelectCategory(item)}
                          className={cn(
                            'inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 sm:min-h-0 sm:px-3 sm:py-1.5',
                            active
                              ? 'border-brand-navy bg-brand-navy text-white'
                              : 'border-brand-line bg-white text-brand-ink hover:border-brand-blue hover:text-brand-blue',
                          )}
                        >
                          <Icon
                            className={cn(
                              'h-3.5 w-3.5',
                              active ? 'text-sky-200' : 'text-brand-blue',
                            )}
                            aria-hidden="true"
                          />
                          {CATEGORY_META[item].label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-0 border-t border-brand-line-soft pt-2 sm:gap-x-3 sm:gap-y-1.5 sm:pt-3.5">
                <span className="text-xs font-semibold text-brand-navy">Try a search:</span>
                {EXAMPLE_SEARCHES.map((example) => {
                  const active =
                    activeQuery.toLowerCase() === example.term.toLowerCase() &&
                    category === example.category
                  return (
                    <button
                      key={example.term}
                      type="button"
                      onClick={() => onSelectExample(example)}
                      aria-label={`Try searching for ${example.term} in ${CATEGORY_META[example.category].label}`}
                      className={cn(
                        'inline-flex min-h-11 items-center rounded-sm px-1 -mx-1 text-[13px] font-medium underline underline-offset-[5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 sm:min-h-0 sm:px-0 sm:mx-0',
                        active
                          ? 'text-brand-navy decoration-brand-navy decoration-2'
                          : 'text-brand-blue decoration-brand-blue/35 hover:text-brand-blue-dark hover:decoration-brand-blue',
                      )}
                    >
                      {example.term}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
