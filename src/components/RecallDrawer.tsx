import type { ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import {
  AlertTriangle,
  ArrowUpRight,
  Barcode,
  BookOpen,
  CalendarDays,
  CircleCheck,
  Info,
  MapPin,
  Package,
  X,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '../lib/cn'
import {
  CATEGORY_META,
  formatLocation,
  formatRecallDate,
  formatRecallDateOrFallback,
  getSeverityMeta,
  type MeaningTone,
} from '../lib/recalls'
import type { Recall } from '../types/recall'
import { SeverityBadge } from './SeverityBadge'
import { StatusPill } from './StatusPill'

interface RecallDrawerProps {
  recall: Recall | null
  onClose: () => void
  /** Card that opened the drawer. Focus returns here when the drawer closes. */
  returnFocusTo?: HTMLButtonElement | null
}

const MEANING_STYLES: Record<
  MeaningTone,
  { card: string; accent: string; label: string; divider: string; check: string }
> = {
  red: {
    card: 'border-red-200 bg-red-50/70',
    accent: 'border-l-red-600',
    label: 'text-red-800',
    divider: 'border-red-200/80',
    check: 'text-red-700',
  },
  amber: {
    card: 'border-amber-200 bg-amber-50/70',
    accent: 'border-l-amber-500',
    label: 'text-[#7a5a12]',
    divider: 'border-amber-200/80',
    check: 'text-[#a16207]',
  },
  blue: {
    card: 'border-blue-200 bg-blue-50/70',
    accent: 'border-l-blue-600',
    label: 'text-blue-800',
    divider: 'border-blue-200/80',
    check: 'text-blue-700',
  },
  slate: {
    card: 'border-brand-line bg-brand-mist',
    accent: 'border-l-slate-400',
    label: 'text-brand-navy',
    divider: 'border-brand-line',
    check: 'text-brand-muted',
  },
}

interface RecordSectionProps {
  icon: LucideIcon
  title: string
  children: ReactNode
}

function RecordSection({ icon: Icon, title, children }: RecordSectionProps) {
  return (
    <section className="border-t border-brand-line pt-5">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 shrink-0 text-brand-blue" strokeWidth={2} aria-hidden="true" />
        <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand-navy">
          {title}
        </h3>
      </div>
      <div className="mt-2.5 whitespace-pre-line break-words text-sm leading-6 text-brand-ink">
        {children}
      </div>
    </section>
  )
}

function optionalDate(label: string, raw: string): { label: string; value: string }[] {
  const formatted = formatRecallDate(raw)
  return formatted ? [{ label, value: formatted }] : []
}

function buildDetails(recall: Recall): { label: string; value: string }[] {
  const details: { label: string; value: string }[] = [
    { label: 'Recall number', value: recall.recallNumber || 'Not listed' },
    {
      label: 'FDA classification',
      value:
        recall.classification === 'Unknown'
          ? recall.rawClassification || 'Not classified'
          : recall.classification,
    },
    {
      label: 'Status',
      value: recall.status === 'Unknown' ? recall.rawStatus || 'Not specified' : recall.status,
    },
    { label: 'Report date', value: formatRecallDateOrFallback(recall.reportDate, 'Not listed') },
    ...optionalDate('Recall initiation date', recall.recallInitiationDate),
    ...optionalDate('FDA classification date', recall.centerClassificationDate),
  ]

  if (recall.productType) details.push({ label: 'Product type', value: recall.productType })
  if (recall.productQuantity) {
    details.push({ label: 'Product quantity', value: recall.productQuantity })
  }
  if (recall.voluntaryMandated) {
    details.push({ label: 'Recall type', value: recall.voluntaryMandated })
  }
  if (recall.initialFirmNotification) {
    details.push({ label: 'Firm notification', value: recall.initialFirmNotification })
  }

  const location = formatLocation(recall)
  if (location) details.push({ label: 'Firm location', value: location })
  if (recall.eventId) details.push({ label: 'Event ID', value: recall.eventId })

  return details
}

export function RecallDrawer({ recall, onClose, returnFocusTo = null }: RecallDrawerProps) {
  const open = recall !== null

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 animate-overlay-in bg-brand-navy/45 backdrop-blur-[2px]" />
        {recall ? (
          <DrawerContent recall={recall} returnFocusTo={returnFocusTo} />
        ) : null}
      </Dialog.Portal>
    </Dialog.Root>
  )
}

interface DrawerContentProps {
  recall: Recall
  returnFocusTo: HTMLButtonElement | null
}

function DrawerContent({ recall, returnFocusTo }: DrawerContentProps) {
  const severity = getSeverityMeta(recall.classification)
  const meaningStyles = MEANING_STYLES[severity.tone]
  const categoryMeta = CATEGORY_META[recall.category]
  const firm = recall.recallingFirm || 'Company not listed'
  const reportDate = formatRecallDateOrFallback(recall.reportDate, 'Date not listed')
  const product =
    recall.productDescription || 'No product description was provided in this record.'
  const reason = recall.reasonForRecall || 'No reason for recall was provided in this record.'
  const distribution =
    recall.distributionPattern || 'Distribution information was not provided in this record.'
  const hasLotInfo = Boolean(recall.codeInfo || recall.moreCodeInfo)
  const showMoreCodeInfo = Boolean(
    recall.moreCodeInfo && recall.moreCodeInfo !== recall.codeInfo,
  )
  const details = buildDetails(recall)

  return (
    <Dialog.Content
      className="fixed inset-y-0 right-0 z-50 flex h-dvh w-full animate-drawer-in flex-col border-t-4 border-brand-blue bg-white shadow-[-24px_0_60px_-32px_rgba(11,43,76,0.5)] focus:outline-none sm:max-w-[600px] sm:border-l sm:border-l-brand-line"
      onCloseAutoFocus={(event) => {
        // The cards are the dialog triggers, not a Dialog.Trigger component, so
        // restore focus explicitly to the card that opened this drawer.
        if (returnFocusTo?.isConnected) {
          event.preventDefault()
          returnFocusTo.focus()
        }
      }}
    >
      <div className="border-b border-brand-line pb-5 pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] pt-5 sm:px-8 sm:pb-6 sm:pt-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <SeverityBadge classification={recall.classification} />
            <StatusPill status={recall.status} rawStatus={recall.rawStatus} />
          </div>
          <Dialog.Close asChild>
            <button
              type="button"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-brand-line bg-white text-brand-muted transition-colors hover:border-brand-blue/40 hover:bg-brand-sky hover:text-brand-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
              aria-label="Close recall details"
            >
              <X className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          </Dialog.Close>
        </div>

        <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.15em] text-brand-blue">
          Recall details
        </p>
        <Dialog.Title className="mt-1.5 break-words font-serif text-[26px] font-semibold leading-tight tracking-[-0.015em] text-brand-navy sm:text-[30px]">
          {firm}
        </Dialog.Title>
        <Dialog.Description className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-brand-muted">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            Reported {reportDate}
          </span>
          {recall.recallNumber ? (
            <>
              <span className="text-brand-line" aria-hidden="true">
                |
              </span>
              <span>Recall {recall.recallNumber}</span>
            </>
          ) : null}
        </Dialog.Description>
      </div>

      <div className="drawer-scroll flex-1 overflow-y-auto pb-[max(1.5rem,env(safe-area-inset-bottom))] pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] pt-6 sm:px-8 sm:pb-6">
        <div className="space-y-5">
          <section aria-labelledby="drawer-product-heading">
            <h3
              id="drawer-product-heading"
              className="text-[10px] font-semibold uppercase tracking-[0.13em] text-brand-muted"
            >
              Product description
            </h3>
            <p className="mt-2 whitespace-pre-line break-words text-[15px] leading-7 text-brand-ink">
              {product}
            </p>
          </section>

          <section
            aria-labelledby="drawer-reason-heading"
            className="rounded-r-md border-y border-r border-l-4 border-brand-gold-line border-l-amber-500 bg-brand-gold p-5"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#a16207]" aria-hidden="true" />
              <h3
                id="drawer-reason-heading"
                className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#7a5a12]"
              >
                Reason for recall
              </h3>
            </div>
            <p className="mt-2.5 whitespace-pre-line break-words text-[15px] leading-7 text-[#3d3524]">
              {reason}
            </p>
          </section>

          <section
            aria-labelledby="drawer-meaning-heading"
            className={cn(
              'rounded-r-md border-y border-r border-l-4 p-5',
              meaningStyles.card,
              meaningStyles.accent,
            )}
          >
            <div className="flex items-center gap-2">
              <BookOpen
                className={cn('h-4 w-4 shrink-0', meaningStyles.check)}
                strokeWidth={2}
                aria-hidden="true"
              />
              <h3
                id="drawer-meaning-heading"
                className={cn(
                  'text-[11px] font-bold uppercase tracking-[0.12em]',
                  meaningStyles.label,
                )}
              >
                What this means for you
              </h3>
            </div>

            <p className="mt-3 font-serif text-[21px] font-normal leading-[1.35] tracking-[-0.005em] text-brand-navy">
              {severity.meaning.headline}
            </p>

            <ul className="mt-4 space-y-2.5">
              {severity.meaning.steps.map((step) => (
                <li key={step} className="flex items-start gap-2.5 text-sm leading-6 text-brand-ink">
                  <CircleCheck
                    className={cn('mt-1 h-4 w-4 shrink-0', meaningStyles.check)}
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <span>{step}</span>
                </li>
              ))}
            </ul>

            <p
              className={cn(
                'mt-4 flex items-start gap-1.5 border-t pt-3.5 text-xs leading-5 text-brand-muted',
                meaningStyles.divider,
              )}
            >
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              This is general information, not medical advice.
            </p>
          </section>

          <RecordSection icon={MapPin} title="Where it was sold">
            {distribution}
          </RecordSection>

          <RecordSection icon={Barcode} title="Lot & code information">
            {hasLotInfo ? (
              <div className="space-y-3">
                {recall.codeInfo ? <p>{recall.codeInfo}</p> : null}
                {showMoreCodeInfo ? (
                  <p className="text-brand-muted">{recall.moreCodeInfo}</p>
                ) : null}
              </div>
            ) : (
              <p className="text-brand-muted">
                No lot or code information was provided in this record.
              </p>
            )}
          </RecordSection>

          <section aria-labelledby="drawer-record-heading" className="border-t border-brand-line pt-5">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 shrink-0 text-brand-blue" strokeWidth={2} aria-hidden="true" />
              <h3
                id="drawer-record-heading"
                className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand-navy"
              >
                Recall record
              </h3>
            </div>

            <dl className="mt-3.5 grid grid-cols-1 gap-x-6 gap-y-4 rounded-md border border-brand-line bg-[#f8fafc] p-4 sm:grid-cols-2 sm:p-5">
              {details.map((item) => (
                <div key={item.label} className="min-w-0">
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.1em] text-brand-muted">
                    {item.label}
                  </dt>
                  <dd className="mt-1 break-words text-sm leading-6 text-brand-navy">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="flex items-start gap-2.5 border-t border-brand-line pt-5 text-xs leading-5 text-brand-muted">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <p>
              Source: openFDA enforcement report. Records may be updated as an investigation
              continues. For official guidance, check the FDA recall notice or contact the company.{' '}
              <a
                href={categoryMeta.docsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 rounded-sm font-medium text-brand-blue underline decoration-brand-blue/30 underline-offset-2 transition-colors hover:text-brand-blue-dark hover:decoration-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
              >
                About openFDA data
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>
            </p>
          </div>
        </div>
      </div>
    </Dialog.Content>
  )
}
