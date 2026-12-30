import { cn } from '../lib/cn'
import { formatCount } from '../lib/recalls'
import type { RecallKpis } from '../types/recall'

interface KpiStripProps {
  kpis: RecallKpis | null
  totalMatches: number | null
  loading: boolean
}

interface KpiCardProps {
  label: string
  value: number | null
  hint: string
  accentClassName: string
  loading: boolean
}

function KpiCard({ label, value, hint, accentClassName, loading }: KpiCardProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'rounded-lg border border-t-[3px] border-brand-line bg-white px-2.5 py-3 sm:px-5 sm:py-5',
        accentClassName,
      )}
      aria-busy={loading}
    >
      <p className="min-h-[45px] text-[11px] font-semibold uppercase leading-[1.35] tracking-[0.06em] text-brand-muted sm:min-h-0 sm:tracking-[0.1em]">
        {label}
      </p>

      <div className="mt-1.5 sm:mt-2">
        {loading ? (
          <span
            className="block h-7 w-10 animate-pulse rounded bg-brand-line sm:h-8 sm:w-14"
            aria-hidden="true"
          />
        ) : (
          <p className="font-serif text-[26px] font-normal leading-none tracking-[-0.02em] text-brand-navy tabular-nums sm:text-[36px]">
            {value === null ? 'N/A' : formatCount(value)}
          </p>
        )}
        <p className="mt-1.5 text-[11px] leading-4 text-brand-muted sm:mt-2 sm:text-xs sm:leading-5">
          {hint}
        </p>
      </div>
    </div>
  )
}

export function KpiStrip({ kpis, totalMatches, loading }: KpiStripProps) {
  const resultsHint = loading
    ? 'Counting results...'
    : kpis && totalMatches !== null && totalMatches > kpis.shown
      ? `of ${formatCount(totalMatches)} total matches`
      : kpis
        ? 'in this view'
        : 'Unavailable right now'

  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-4" aria-label="Recall summary">
      <KpiCard
        label="Total Results Shown"
        value={kpis?.shown ?? null}
        hint={resultsHint}
        accentClassName="border-t-brand-blue"
        loading={loading}
      />
      <KpiCard
        label="High-Risk (Class I)"
        value={kpis?.highRisk ?? null}
        hint={loading ? 'Counting results...' : kpis ? 'among results shown' : 'Unavailable right now'}
        accentClassName="border-t-red-600"
        loading={loading}
      />
      <KpiCard
        label="Ongoing Status"
        value={kpis?.ongoing ?? null}
        hint={loading ? 'Counting results...' : kpis ? 'among results shown' : 'Unavailable right now'}
        accentClassName="border-t-amber-500"
        loading={loading}
      />
    </div>
  )
}
