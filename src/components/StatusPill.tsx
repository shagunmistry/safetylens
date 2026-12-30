import { cn } from '../lib/cn'
import { getStatusMeta, type StatusTone } from '../lib/recalls'
import type { RecallStatus } from '../types/recall'

const TONE_STYLES: Record<StatusTone, string> = {
  active: 'border-brand-navy bg-brand-navy text-white',
  complete: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  ended: 'border-brand-line bg-brand-mist text-brand-muted',
  pending: 'border-sky-200 bg-sky-50 text-sky-800',
  unknown: 'border-brand-line bg-brand-mist text-brand-muted',
}

const DOT_STYLES: Record<StatusTone, string> = {
  active: 'bg-emerald-400',
  complete: 'bg-emerald-500',
  ended: 'bg-slate-400',
  pending: 'bg-sky-500',
  unknown: 'bg-slate-400',
}

interface StatusPillProps {
  status: RecallStatus
  rawStatus?: string
  className?: string
}

export function StatusPill({ status, rawStatus = '', className }: StatusPillProps) {
  const meta = getStatusMeta(status)
  const label = status === 'Unknown' && rawStatus ? rawStatus : meta.label

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-4 tracking-[0.01em]',
        TONE_STYLES[meta.tone],
        className,
      )}
      title={meta.description}
    >
      <span
        className={cn('h-1.5 w-1.5 shrink-0 rounded-full', DOT_STYLES[meta.tone])}
        aria-hidden="true"
      />
      {label}
    </span>
  )
}
