export const RECALL_CATEGORIES = ['food', 'drug', 'device'] as const

export type RecallCategory = (typeof RECALL_CATEGORIES)[number]

export type RecallClassification = 'Class I' | 'Class II' | 'Class III' | 'Unknown'

export type RecallStatus = 'Ongoing' | 'Completed' | 'Terminated' | 'Pending' | 'Unknown'

export interface Recall {
  /** Unique key for rendering. openFDA recall numbers are not guaranteed to be unique across categories. */
  id: string
  category: RecallCategory
  recallNumber: string
  classification: RecallClassification
  rawClassification: string
  status: RecallStatus
  rawStatus: string
  /** Raw openFDA date, usually YYYYMMDD. */
  reportDate: string
  recallInitiationDate: string
  centerClassificationDate: string
  recallingFirm: string
  productDescription: string
  reasonForRecall: string
  distributionPattern: string
  codeInfo: string
  moreCodeInfo: string
  productQuantity: string
  productType: string
  voluntaryMandated: string
  initialFirmNotification: string
  city: string
  state: string
  country: string
  eventId: string
}

export interface RecallKpis {
  shown: number
  highRisk: number
  ongoing: number
}
