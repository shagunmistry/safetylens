import type {
  Recall,
  RecallCategory,
  RecallClassification,
  RecallKpis,
  RecallStatus,
} from '../types/recall'

export interface CategoryMeta {
  label: string
  singularLabel: string
  lowerLabel: string
  docsUrl: string
}

export const CATEGORY_META: Record<RecallCategory, CategoryMeta> = {
  food: {
    label: 'Food Recalls',
    singularLabel: 'Food Recall',
    lowerLabel: 'food',
    docsUrl: 'https://open.fda.gov/apis/food/enforcement/',
  },
  drug: {
    label: 'Drug Recalls',
    singularLabel: 'Drug Recall',
    lowerLabel: 'drug',
    docsUrl: 'https://open.fda.gov/apis/drug/enforcement/',
  },
  device: {
    label: 'Medical Devices',
    singularLabel: 'Medical Device Recall',
    lowerLabel: 'medical device',
    docsUrl: 'https://open.fda.gov/apis/device/enforcement/',
  },
}

export interface ExampleSearch {
  term: string
  category: RecallCategory
}

/** Quick-try terms chosen because they return live results in their mapped category. */
export const EXAMPLE_SEARCHES: readonly ExampleSearch[] = [
  { term: 'Listeria', category: 'food' },
  { term: 'Salmonella', category: 'food' },
  { term: 'Ibuprofen', category: 'drug' },
  { term: 'Ice Cream', category: 'food' },
  { term: 'Insulin', category: 'drug' },
]

export type SeverityTone = 'red' | 'amber' | 'blue' | 'slate'
export type MeaningTone = 'red' | 'amber' | 'blue' | 'slate'

export interface SeverityMeta {
  classification: RecallClassification
  label: string
  plainLabel: string
  description: string
  tone: SeverityTone
  meaning: {
    headline: string
    steps: string[]
  }
}

export const SEVERITY_META: Record<RecallClassification, SeverityMeta> = {
  'Class I': {
    classification: 'Class I',
    label: 'High Risk (Class I)',
    plainLabel: 'High Risk',
    description: 'Serious health risk or potentially life-threatening',
    tone: 'red',
    meaning: {
      headline:
        'This recall is high risk. The product could cause serious health problems or death.',
      steps: [
        'Stop using the product if you have it and check the lot and code details in this record.',
        'Follow the return, refund, or disposal instructions from the company or the FDA.',
        'If you were exposed and feel unwell, contact a healthcare professional. Call 911 for an emergency.',
      ],
    },
  },
  'Class II': {
    classification: 'Class II',
    label: 'Moderate Risk (Class II)',
    plainLabel: 'Moderate Risk',
    description: 'May cause temporary or reversible health problems',
    tone: 'amber',
    meaning: {
      headline:
        'This recall is moderate risk. The product may cause temporary or reversible health problems.',
      steps: [
        'Check whether your product matches the lot, code, or description in this record.',
        "If it matches, stop using it and follow the company's or FDA's instructions.",
        "If you've already used it and have concerns, talk to a pharmacist or healthcare professional.",
      ],
    },
  },
  'Class III': {
    classification: 'Class III',
    label: 'Low Risk (Class III)',
    plainLabel: 'Low Risk',
    description: 'Unlikely to cause adverse health consequences',
    tone: 'blue',
    meaning: {
      headline:
        'This recall is low risk. The product is unlikely to cause harmful health consequences.',
      steps: [
        'Check whether your product matches the description and lot details in this record.',
        'No urgent action is usually needed, but follow any notices from the company or the FDA.',
        'If you have questions about a medical product you use, ask your pharmacist or healthcare professional.',
      ],
    },
  },
  Unknown: {
    classification: 'Unknown',
    label: 'Not Classified',
    plainLabel: 'Not Classified',
    description: 'The FDA has not assigned a risk class in this record',
    tone: 'slate',
    meaning: {
      headline: 'The FDA has not assigned a risk class to this recall record.',
      steps: [
        'Check the official FDA recall notice or contact the company for the latest guidance.',
        'Until more is known, check whether your product matches the details in this record and use caution.',
      ],
    },
  },
}

export type StatusTone = 'active' | 'complete' | 'ended' | 'pending' | 'unknown'

export interface StatusMeta {
  label: string
  tone: StatusTone
  description: string
}

export const STATUS_META: Record<RecallStatus, StatusMeta> = {
  Ongoing: {
    label: 'Ongoing',
    tone: 'active',
    description: 'The recall is still active.',
  },
  Completed: {
    label: 'Completed',
    tone: 'complete',
    description: 'The recall actions have been completed.',
  },
  Terminated: {
    label: 'Terminated',
    tone: 'ended',
    description: 'The FDA has ended its oversight of this recall.',
  },
  Pending: {
    label: 'Pending',
    tone: 'pending',
    description: 'The recall is awaiting classification or follow-up.',
  },
  Unknown: {
    label: 'Status unavailable',
    tone: 'unknown',
    description: 'No status was provided in this record.',
  },
}

export function getSeverityMeta(classification: RecallClassification): SeverityMeta {
  return SEVERITY_META[classification]
}

export function getStatusMeta(status: RecallStatus): StatusMeta {
  return STATUS_META[status]
}

export function normalizeClassification(value: string): RecallClassification {
  const compact = value.trim().toLowerCase().replace(/[\s_-]+/g, ' ')
  if (/^class (i|1)$/.test(compact)) return 'Class I'
  if (/^class (ii|2)$/.test(compact)) return 'Class II'
  if (/^class (iii|3)$/.test(compact)) return 'Class III'
  return 'Unknown'
}

export function normalizeStatus(value: string): RecallStatus {
  switch (value.trim().toLowerCase()) {
    case 'ongoing':
    case 'on-going':
      return 'Ongoing'
    case 'completed':
    case 'complete':
      return 'Completed'
    case 'terminated':
      return 'Terminated'
    case 'pending':
      return 'Pending'
    default:
      return 'Unknown'
  }
}

/**
 * openFDA enforcement data occasionally contains Windows-1252 text that was
 * mis-decoded as UTF-8 (for example "IntegraÂ¿ MiltexÂ¿"). Detect that pattern
 * and repair it when the result is valid UTF-8; otherwise leave the text alone.
 */
const CP1252_BYTES: Record<string, number> = {
  '\u20AC': 0x80,
  '\u201A': 0x82,
  '\u0192': 0x83,
  '\u201E': 0x84,
  '\u2026': 0x85,
  '\u2020': 0x86,
  '\u2021': 0x87,
  '\u02C6': 0x88,
  '\u2030': 0x89,
  '\u0160': 0x8a,
  '\u2039': 0x8b,
  '\u0152': 0x8c,
  '\u017D': 0x8e,
  '\u2018': 0x91,
  '\u2019': 0x92,
  '\u201C': 0x93,
  '\u201D': 0x94,
  '\u2022': 0x95,
  '\u2013': 0x96,
  '\u2014': 0x97,
  '\u02DC': 0x98,
  '\u2122': 0x99,
  '\u0161': 0x9a,
  '\u203A': 0x9b,
  '\u0153': 0x9c,
  '\u017E': 0x9e,
  '\u0178': 0x9f,
}

export function repairMojibake(value: string): string {
  // Some device records contain "Â¿" where the manufacturer name had "®"
  // (for example "IntegraÂ¿ MiltexÂ¿"). Map it before decoding the byte pairs.
  const candidate = value.replace(/Â¿/g, 'Â®')
  if (!/(?:Ã.|Â.|â€)/.test(candidate)) return value

  const bytes: number[] = []
  for (const character of candidate) {
    const codePoint = character.codePointAt(0)
    if (codePoint === undefined) return value

    if (codePoint <= 0xff) {
      bytes.push(codePoint)
    } else if (character in CP1252_BYTES) {
      bytes.push(CP1252_BYTES[character])
    } else {
      return value
    }
  }

  try {
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes))
    return decoded
  } catch {
    return value
  }
}

/** Normalizes a free-text field from openFDA while preserving intentional line breaks. */
export function cleanText(value: unknown): string {
  if (typeof value !== 'string' && typeof value !== 'number') return ''

  return repairMojibake(String(value))
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export type RawRecallRecord = Record<string, unknown>

function isRecord(value: unknown): value is RawRecallRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function normalizeRecall(
  raw: unknown,
  category: RecallCategory,
  index: number,
): Recall | null {
  if (!isRecord(raw)) return null

  const recallNumber = cleanText(raw.recall_number)
  const recallingFirm = cleanText(raw.recalling_firm)
  const productDescription = cleanText(raw.product_description)
  const reasonForRecall = cleanText(raw.reason_for_recall)
  const eventId = cleanText(raw.event_id)

  // Drop records with none of the fields a person needs to identify the recall.
  if (!recallNumber && !recallingFirm && !productDescription && !reasonForRecall) {
    return null
  }

  const rawClassification = cleanText(raw.classification)
  const rawStatus = cleanText(raw.status)

  return {
    id: `${category}:${recallNumber || eventId || 'record'}:${index}`,
    category,
    recallNumber,
    classification: normalizeClassification(rawClassification),
    rawClassification,
    status: normalizeStatus(rawStatus),
    rawStatus,
    reportDate: cleanText(raw.report_date),
    recallInitiationDate: cleanText(raw.recall_initiation_date),
    centerClassificationDate: cleanText(raw.center_classification_date),
    recallingFirm,
    productDescription,
    reasonForRecall,
    distributionPattern: cleanText(raw.distribution_pattern),
    codeInfo: cleanText(raw.code_info),
    moreCodeInfo: cleanText(raw.more_code_info),
    productQuantity: cleanText(raw.product_quantity),
    productType: cleanText(raw.product_type),
    voluntaryMandated: cleanText(raw.voluntary_mandated),
    initialFirmNotification: cleanText(raw.initial_firm_notification),
    city: cleanText(raw.city),
    state: cleanText(raw.state),
    country: cleanText(raw.country),
    eventId,
  }
}

export function countKpis(recalls: readonly Recall[]): RecallKpis {
  let highRisk = 0
  let ongoing = 0

  for (const recall of recalls) {
    if (recall.classification === 'Class I') highRisk += 1
    if (recall.status === 'Ongoing') ongoing += 1
  }

  return { shown: recalls.length, highRisk, ongoing }
}

const RISK_RANK_HIGH_FIRST: Record<RecallClassification, number> = {
  'Class I': 0,
  'Class II': 1,
  'Class III': 2,
  Unknown: 3,
}

const RISK_RANK_LOW_FIRST: Record<RecallClassification, number> = {
  'Class III': 0,
  'Class II': 1,
  'Class I': 2,
  Unknown: 3,
}

const STATUS_RANK: Record<RecallStatus, number> = {
  Ongoing: 0,
  Pending: 1,
  Completed: 2,
  Terminated: 3,
  Unknown: 4,
}

export type RecallSort = 'newest' | 'oldest' | 'risk-high' | 'risk-low' | 'ongoing' | 'firm'

export interface SortOption {
  value: RecallSort
  label: string
  /** Sentence fragment used in the feed subtitle and screen-reader announcement. */
  summary: string
}

export const SORT_OPTIONS: readonly SortOption[] = [
  { value: 'newest', label: 'Newest first', summary: 'newest first' },
  { value: 'oldest', label: 'Oldest first', summary: 'oldest first' },
  { value: 'risk-high', label: 'Highest risk first', summary: 'highest risk first' },
  { value: 'risk-low', label: 'Lowest risk first', summary: 'lowest risk first' },
  { value: 'ongoing', label: 'Ongoing first', summary: 'ongoing recalls first' },
  { value: 'firm', label: 'Recalling firm A–Z', summary: 'recalling firm A–Z' },
]

export function getSortOption(sort: RecallSort): SortOption {
  return SORT_OPTIONS.find((option) => option.value === sort) ?? SORT_OPTIONS[0]
}

/** Compares report dates newest-first, always placing missing or invalid dates last. */
function compareNewestFirst(a: number | null, b: number | null): number {
  if (a === null && b === null) return 0
  if (a === null) return 1
  if (b === null) return -1
  return b - a
}

/** Compares report dates oldest-first, always placing missing or invalid dates last. */
function compareOldestFirst(a: number | null, b: number | null): number {
  if (a === null && b === null) return 0
  if (a === null) return 1
  if (b === null) return -1
  return a - b
}

function compareFirmNames(a: string, b: string): number {
  const left = a.trim()
  const right = b.trim()
  if (!left && !right) return 0
  if (!left) return 1
  if (!right) return -1
  return left.localeCompare(right, 'en-US', { sensitivity: 'base' })
}

/**
 * Returns a new array sorted in the chosen order. Ties fall back to newest
 * report date first and then the original openFDA order. Missing values
 * (blank firm, invalid or absent date) always sink to the bottom.
 */
export function sortRecalls(recalls: readonly Recall[], sort: RecallSort): Recall[] {
  const entries = recalls.map((recall, index) => ({
    recall,
    index,
    timestamp: toUtcTimestamp(recall.reportDate),
  }))

  const byNewestThenOriginal = (a: (typeof entries)[number], b: (typeof entries)[number]) =>
    compareNewestFirst(a.timestamp, b.timestamp) || a.index - b.index

  let comparator: (
    a: (typeof entries)[number],
    b: (typeof entries)[number],
  ) => number = byNewestThenOriginal

  switch (sort) {
    case 'oldest':
      comparator = (a, b) => compareOldestFirst(a.timestamp, b.timestamp) || a.index - b.index
      break
    case 'risk-high':
      comparator = (a, b) =>
        RISK_RANK_HIGH_FIRST[a.recall.classification] -
          RISK_RANK_HIGH_FIRST[b.recall.classification] || byNewestThenOriginal(a, b)
      break
    case 'risk-low':
      comparator = (a, b) =>
        RISK_RANK_LOW_FIRST[a.recall.classification] -
          RISK_RANK_LOW_FIRST[b.recall.classification] || byNewestThenOriginal(a, b)
      break
    case 'ongoing':
      comparator = (a, b) =>
        STATUS_RANK[a.recall.status] - STATUS_RANK[b.recall.status] ||
        byNewestThenOriginal(a, b)
      break
    case 'firm':
      comparator = (a, b) =>
        compareFirmNames(a.recall.recallingFirm, b.recall.recallingFirm) ||
        byNewestThenOriginal(a, b)
      break
    case 'newest':
      break
  }

  return entries.sort(comparator).map((entry) => entry.recall)
}

/** Parses openFDA YYYYMMDD and ISO YYYY-MM-DD dates into a UTC timestamp, or null. */
function toUtcTimestamp(raw: string): number | null {
  const value = raw.trim()
  const match = /^(\d{4})-?(\d{2})-?(\d{2})$/.exec(value)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }

  return date.getTime()
}

const DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

/**
 * Formats openFDA's YYYYMMDD dates (and ISO YYYY-MM-DD dates such as
 * meta.last_updated) without local-timezone drift.
 */
export function formatRecallDate(raw: string): string | null {
  const timestamp = toUtcTimestamp(raw)
  return timestamp === null ? null : DATE_FORMATTER.format(timestamp)
}

export function formatRecallDateOrFallback(raw: string, fallback = 'Not specified'): string {
  return formatRecallDate(raw) ?? fallback
}

const CHECKED_TIME_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

/** Formats an epoch timestamp as a short local "checked at" label. */
export function formatCheckedTime(timestamp: number): string {
  return CHECKED_TIME_FORMATTER.format(new Date(timestamp))
}

export function formatCount(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

export function formatLocation(recall: Recall): string {
  const parts = [recall.city, recall.state, recall.country].filter(Boolean)
  return parts.join(', ')
}
