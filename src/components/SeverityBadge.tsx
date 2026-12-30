import { AlertTriangle, CircleHelp, Info, ShieldAlert } from 'lucide-react'
import { cn } from '../lib/cn'
import { getSeverityMeta, type SeverityTone } from '../lib/recalls'
import type { RecallClassification } from '../types/recall'

const TONE_STYLES: Record<SeverityTone, string> = {
  red: 'border-red-200 bg-red-50 text-red-700',
  amber: 'border-amber-200 bg-amber-50 text-amber-800',
  blue: 'border-blue-200 bg-blue-50 text-blue-700',
  slate: 'border-slate-200 bg-slate-100 text-slate-600',
}

const SEVERITY_ICONS: Record<RecallClassification, typeof ShieldAlert> = {
  'Class I': ShieldAlert,
  'Class II': AlertTriangle,
  'Class III': Info,
  Unknown: CircleHelp,
}

interface SeverityBadgeProps {
  classification: RecallClassification
  className?: string
}

export function SeverityBadge({ classification, className }: SeverityBadgeProps) {
  const meta = getSeverityMeta(classification)
  const Icon = SEVERITY_ICONS[classification]

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold leading-4 tracking-[0.005em]',
        TONE_STYLES[meta.tone],
        className,
      )}
      title={meta.description}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} aria-hidden="true" />
      {meta.label}
    </span>
  )
}
