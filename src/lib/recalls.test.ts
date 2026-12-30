import { describe, expect, it } from 'vitest'
import {
  CATEGORY_META,
  cleanText,
  countKpis,
  formatCount,
  formatLocation,
  formatRecallDate,
  formatRecallDateOrFallback,
  getSeverityMeta,
  getStatusMeta,
  normalizeClassification,
  normalizeRecall,
  normalizeStatus,
  repairMojibake,
  SEVERITY_META,
  sortRecalls,
} from './recalls'
import type { RawRecallRecord } from './recalls'
import {
  makeDeviceRecall,
  makeDrugRecall,
  makeFoodClassOne,
  makeFoodClassThree,
  makeFoodClassTwo,
  makeRawRecall,
} from '../test/fixtures'

describe('severity metadata', () => {
  it('maps each FDA classification to the expected plain-English label and description', () => {
    expect(SEVERITY_META['Class I']).toMatchObject({
      label: 'High Risk (Class I)',
      description: 'Serious health risk or potentially life-threatening',
      tone: 'red',
    })
    expect(SEVERITY_META['Class II']).toMatchObject({
      label: 'Moderate Risk (Class II)',
      description: 'May cause temporary or reversible health problems',
      tone: 'amber',
    })
    expect(SEVERITY_META['Class III']).toMatchObject({
      label: 'Low Risk (Class III)',
      description: 'Unlikely to cause adverse health consequences',
      tone: 'blue',
    })
    expect(getSeverityMeta('Unknown').tone).toBe('slate')
  })

  it('provides plain-English guidance for every class', () => {
    for (const meta of Object.values(SEVERITY_META)) {
      expect(meta.meaning.headline.length).toBeGreaterThan(20)
      expect(meta.meaning.steps.length).toBeGreaterThanOrEqual(2)
    }
  })
})

describe('normalizeClassification', () => {
  it.each([
    ['Class I', 'Class I'],
    ['class i', 'Class I'],
    ['CLASS 1', 'Class I'],
    ['Class II', 'Class II'],
    ['class 2', 'Class II'],
    ['Class III', 'Class III'],
    ['Class 3', 'Class III'],
  ])('maps %s to %s', (input, expected) => {
    expect(normalizeClassification(input)).toBe(expected)
  })

  it.each(['', 'Not Yet Classified', 'Class IV', 'I'])('maps %s to Unknown', (input) => {
    expect(normalizeClassification(input)).toBe('Unknown')
  })
})

describe('normalizeStatus', () => {
  it.each([
    ['Ongoing', 'Ongoing'],
    ['ongoing', 'Ongoing'],
    ['Completed', 'Completed'],
    ['Terminated', 'Terminated'],
    ['Pending', 'Pending'],
    ['something else', 'Unknown'],
    ['', 'Unknown'],
  ])('maps %s to %s', (input, expected) => {
    expect(normalizeStatus(input)).toBe(expected)
  })

  it('has display metadata for every status', () => {
    expect(getStatusMeta('Ongoing').tone).toBe('active')
    expect(getStatusMeta('Completed').tone).toBe('complete')
    expect(getStatusMeta('Terminated').tone).toBe('ended')
    expect(getStatusMeta('Unknown').label).toBe('Status unavailable')
  })
})

describe('formatRecallDate', () => {
  it('formats openFDA compact dates', () => {
    expect(formatRecallDate('20261216')).toBe('Dec 16, 2026')
    expect(formatRecallDate('20260101')).toBe('Jan 1, 2026')
  })

  it('formats ISO dates such as meta.last_updated', () => {
    expect(formatRecallDate('2026-12-16')).toBe('Dec 16, 2026')
  })

  it('rejects invalid or impossible dates instead of rolling them over', () => {
    expect(formatRecallDate('')).toBeNull()
    expect(formatRecallDate('20261340')).toBeNull()
    expect(formatRecallDate('20260230')).toBeNull()
    expect(formatRecallDate('not-a-date')).toBeNull()
    expect(formatRecallDate('2026121')).toBeNull()
  })

  it('returns a fallback for invalid dates', () => {
    expect(formatRecallDateOrFallback('bad-date')).toBe('Not specified')
    expect(formatRecallDateOrFallback('20261216')).toBe('Dec 16, 2026')
  })
})

describe('text cleanup', () => {
  it('collapses tabs and repeated spaces while preserving line breaks', () => {
    expect(cleanText('  Line one\t\twith   spaces \n\n\n Line two  ')).toBe(
      'Line one with spaces\n\nLine two',
    )
  })

  it('handles non-string values safely', () => {
    expect(cleanText(undefined)).toBe('')
    expect(cleanText(null)).toBe('')
    expect(cleanText({})).toBe('')
    expect(cleanText(2026)).toBe('2026')
  })

  it('repairs common Windows-1252 mojibake from openFDA records', () => {
    expect(repairMojibake('IntegraÂ¿ MiltexÂ¿ PGA suture')).toBe('Integra® Miltex® PGA suture')
    expect(repairMojibake('Companyâ€™s product')).toBe('Company\u2019s product')
  })

  it('leaves correct text untouched', () => {
    expect(repairMojibake('Integra® Miltex®')).toBe('Integra® Miltex®')
    expect(repairMojibake('Café crème')).toBe('Café crème')
  })
})

describe('normalizeRecall', () => {
  it('maps a raw food enforcement record into the app model', () => {
    const recall = normalizeRecall(makeFoodClassOne(), 'food', 0)

    expect(recall).not.toBeNull()
    expect(recall).toMatchObject({
      category: 'food',
      recallNumber: 'H-0273-2027',
      classification: 'Class I',
      status: 'Ongoing',
      reportDate: '20261216',
      recallingFirm: 'FRESHPOINT CENTRAL FLORIDA, INC.',
      distributionPattern: 'Florida, Tennessee and Georgia',
      codeInfo: 'Best by 3/25',
      productQuantity: '319 units total',
      eventId: '100424',
    })
    expect(recall?.productDescription).toContain('Breakfast Sandwich Sausage Egg Best by Date 03/25')
    expect(recall?.id).toBe('food:H-0273-2027:0')
  })

  it('normalizes drug and device records with the same mapper', () => {
    expect(normalizeRecall(makeDrugRecall(), 'drug', 0)?.classification).toBe('Class II')
    expect(normalizeRecall(makeDeviceRecall(), 'device', 0)).toMatchObject({
      classification: 'Class I',
      status: 'Terminated',
      recallNumber: 'Z-0635-2027',
    })
  })

  it('keeps unknown classification and status text for display', () => {
    const recall = normalizeRecall(
      makeRawRecall({ classification: 'Not Yet Classified', status: 'In Progress' }),
      'food',
      0,
    )
    expect(recall).toMatchObject({
      classification: 'Unknown',
      rawClassification: 'Not Yet Classified',
      status: 'Unknown',
      rawStatus: 'In Progress',
    })
  })

  it('drops records that contain none of the identifying fields', () => {
    expect(
      normalizeRecall(
        {
          classification: 'Class I',
          report_date: '20261216',
        },
        'food',
        0,
      ),
    ).toBeNull()
    expect(normalizeRecall('not an object', 'food', 0)).toBeNull()
  })

  it('builds a unique key for every result, including records without recall numbers', () => {
    const first = normalizeRecall(makeRawRecall({ recall_number: '' }), 'food', 0)
    const second = normalizeRecall(makeRawRecall({ recall_number: '' }), 'food', 1)
    expect(first?.id).not.toBe(second?.id)
  })
})

describe('summary helpers', () => {
  it('counts results, Class I recalls, and ongoing recalls', () => {
    const recalls = [
      normalizeRecall(makeFoodClassOne(), 'food', 0)!,
      normalizeRecall(makeFoodClassTwo(), 'food', 1)!,
      normalizeRecall(makeFoodClassThree(), 'food', 2)!,
      normalizeRecall(makeDeviceRecall(), 'device', 0)!,
      normalizeRecall(makeDrugRecall(), 'drug', 0)!,
    ]

    expect(countKpis(recalls)).toEqual({ shown: 5, highRisk: 2, ongoing: 3 })
    expect(countKpis([])).toEqual({ shown: 0, highRisk: 0, ongoing: 0 })
  })

  it('formats counts and firm locations', () => {
    const recall = normalizeRecall(makeDrugRecall(), 'drug', 0)!
    expect(formatCount(7513)).toBe('7,513')
    expect(formatLocation(recall)).toBe('Summit, NJ, United States')
  })

  it('exposes display names for every category', () => {
    expect(CATEGORY_META.food.label).toBe('Food Recalls')
    expect(CATEGORY_META.drug.label).toBe('Drug Recalls')
    expect(CATEGORY_META.device.label).toBe('Medical Devices')
  })
})

describe('sortRecalls', () => {
  function make(overrides: RawRecallRecord, index: number) {
    const recall = normalizeRecall(makeRawRecall(overrides), 'food', index)
    if (!recall) throw new Error('fixture did not normalize')
    return recall
  }

  // Original API order: newest first.
  const classOne = make(makeFoodClassOne(), 0) // Class I, Ongoing, Dec 16, FRESHPOINT...
  const classTwo = make(makeFoodClassTwo(), 1) // Class II, Completed, Dec 15, Fairview Creamery
  const classThree = make(makeFoodClassThree(), 2) // Class III, Ongoing, Dec 14, Green Valley Snacks
  const unclassified = make(
    makeRawRecall({
      recall_number: 'X-0001-2027',
      classification: '',
      status: 'Pending',
      report_date: '',
      recalling_firm: '',
    }),
    3,
  )
  const recalls = [classOne, classTwo, classThree, unclassified]
  const ids = (items: readonly { recallNumber: string }[]) => items.map((item) => item.recallNumber)

  it('sorts newest first by default and sinks missing dates, without mutating the input', () => {
    const before = [...recalls]
    const sorted = sortRecalls(recalls, 'newest')

    expect(ids(sorted)).toEqual([
      'H-0273-2027',
      'F-1000-2027',
      'F-1001-2027',
      'X-0001-2027',
    ])
    expect(recalls).toEqual(before)
  })

  it('sorts oldest first and still keeps missing dates last', () => {
    expect(ids(sortRecalls(recalls, 'oldest'))).toEqual([
      'F-1001-2027',
      'F-1000-2027',
      'H-0273-2027',
      'X-0001-2027',
    ])
  })

  it('sorts highest risk first: Class I, II, III, then unclassified', () => {
    expect(ids(sortRecalls(recalls, 'risk-high'))).toEqual([
      'H-0273-2027',
      'F-1000-2027',
      'F-1001-2027',
      'X-0001-2027',
    ])
  })

  it('sorts lowest risk first: Class III, II, I, then unclassified', () => {
    expect(ids(sortRecalls(recalls, 'risk-low'))).toEqual([
      'F-1001-2027',
      'F-1000-2027',
      'H-0273-2027',
      'X-0001-2027',
    ])
  })

  it('sorts ongoing recalls first, then pending, completed, terminated, and unknown', () => {
    expect(ids(sortRecalls(recalls, 'ongoing'))).toEqual([
      'H-0273-2027',
      'F-1001-2027',
      'X-0001-2027',
      'F-1000-2027',
    ])
  })

  it('sorts firms A to Z case-insensitively and puts blank firms last', () => {
    expect(ids(sortRecalls(recalls, 'firm'))).toEqual([
      'F-1000-2027',
      'H-0273-2027',
      'F-1001-2027',
      'X-0001-2027',
    ])
  })

  it('breaks ties with newest first and then the original API order', () => {
    const older = make(makeFoodClassOne({ recall_number: 'T-1', report_date: '20261210' }), 0)
    const newer = make(makeFoodClassOne({ recall_number: 'T-2', report_date: '20261212' }), 1)
    const sameA = make(makeFoodClassOne({ recall_number: 'T-3', report_date: '20261212' }), 2)
    const sameB = make(makeFoodClassOne({ recall_number: 'T-4', report_date: '20261212' }), 3)

    expect(ids(sortRecalls([older, newer, sameA, sameB], 'risk-high'))).toEqual([
      'T-2',
      'T-3',
      'T-4',
      'T-1',
    ])
    expect(ids(sortRecalls([older, newer, sameA, sameB], 'newest'))).toEqual([
      'T-2',
      'T-3',
      'T-4',
      'T-1',
    ])
  })
})
