import { AlertTriangle, CalendarDays, ChevronRight, Info } from 'lucide-react'
import {
  formatRecallDateOrFallback,
  getSeverityMeta,
  type SeverityTone,
} from '../lib/recalls'
import type { Recall } from '../types/recall'
import { SeverityBadge } from './SeverityBadge'
import { StatusPill } from './StatusPill'

const ACCENT_BORDERS: Record<SeverityTone, string> = {
  red: 'border-l-red-600',
  amber: 'border-l-amber-500',
  blue: 'border-l-blue-600',
  slate: 'border-l-slate-400',
}

interface RecallCardProps {
  recall: Recall
  onSelect: (recall: Recall, trigger: HTMLButtonElement) => void
}

export function RecallCard({ recall, onSelect }: RecallCardProps) {
  const severity = getSeverityMeta(recall.classification)
  const firm = recall.recallingFirm || 'Company not listed'
  const product =
    recall.productDescription || 'No product description was provided in this record.'
  const reason = recall.reasonForRecall || 'No reason for recall was provided in this record.'
  const reportDate = formatRecallDateOrFallback(recall.reportDate, 'Date not listed')

  return (
    <article
      className={`group relative rounded-lg border-y border-r border-l-4 border-brand-line bg-white p-4 transition-colors duration-200 hover:bg-[#fafcfe] sm:p-6 ${ACCENT_BORDERS[severity.tone]}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <SeverityBadge classification={recall.classification} />
          <StatusPill status={recall.status} rawStatus={recall.rawStatus} />
        </div>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] text-brand-muted">
          <CalendarDays className="h-3.5 w-3.5 text-brand-muted" aria-hidden="true" />
          <span className="sr-only">Reported </span>
          {reportDate}
        </span>
      </div>

      <p className="mt-2.5 flex items-start gap-1.5 text-xs leading-5 text-brand-muted">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-muted" aria-hidden="true" />
        {severity.description}
      </p>

      <div className="mt-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-brand-muted">
          Recalling firm
        </p>
        <h3 className="mt-1 break-words font-serif text-[20px] font-semibold leading-snug tracking-[-0.005em] text-brand-navy sm:text-[21px]">
          {firm}
        </h3>
      </div>

      <p className="mt-1.5 line-clamp-2 break-words text-[15px] leading-6 text-brand-ink">
        {product}
      </p>

      <div className="mt-4 rounded-r-md border-y border-r border-l-4 border-brand-gold-line border-l-amber-500 bg-brand-gold px-4 py-3.5">
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-[#7a5a12]">
          <AlertTriangle className="h-3.5 w-3.5 text-[#a16207]" aria-hidden="true" />
          Reason for recall
        </p>
        <p className="mt-1.5 line-clamp-3 break-words text-sm leading-6 text-[#3d3524]">
          {reason}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="min-w-0 truncate text-xs text-brand-muted">
          Recall no. <span className="font-medium text-brand-ink">{recall.recallNumber || 'not listed'}</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-0.5 text-[13px] font-semibold text-brand-blue underline decoration-brand-blue/30 underline-offset-4 transition-colors group-hover:decoration-brand-blue">
          View details
          <ChevronRight
            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </div>

      <button
        type="button"
        onClick={(event) => onSelect(recall, event.currentTarget)}
        aria-label={`View recall details for ${firm}: ${severity.label}`}
        className="absolute inset-0 z-10 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 focus-visible:ring-offset-brand-mist"
      >
        <span className="sr-only">View recall details</span>
      </button>
    </article>
  )
}
