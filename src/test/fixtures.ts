import type { RawRecallRecord } from '../lib/recalls'

export function makeRawRecall(overrides: RawRecallRecord = {}): RawRecallRecord {
  return {
    recall_number: 'H-0273-2027',
    classification: 'Class I',
    status: 'Ongoing',
    report_date: '20261216',
    recall_initiation_date: '20261201',
    center_classification_date: '20261212',
    recalling_firm: 'FRESHPOINT CENTRAL FLORIDA, INC.',
    product_description:
      'Item # 010851, 1/40 CT Created Fresh, Bulk 40 CT Breakfast Sandwich Sausage Egg\tBest by Date 03/25',
    reason_for_recall:
      'Breakfast Sandwiches were produced using recalled biscuits due to possible contamination with Listeria monocytogenes.',
    distribution_pattern: 'Florida, Tennessee and Georgia',
    code_info: 'Best by 3/25',
    more_code_info: '',
    product_quantity: '319 units total',
    product_type: 'Food',
    voluntary_mandated: 'Voluntary: Firm initiated',
    initial_firm_notification: 'Press Release, Telephone',
    city: 'Orlando',
    state: 'FL',
    country: 'United States',
    event_id: '100424',
    ...overrides,
  }
}

export function makeFoodClassOne(overrides: RawRecallRecord = {}): RawRecallRecord {
  return makeRawRecall(overrides)
}

export function makeFoodClassTwo(overrides: RawRecallRecord = {}): RawRecallRecord {
  return makeRawRecall({
    recall_number: 'F-1000-2027',
    classification: 'Class II',
    status: 'Completed',
    report_date: '20261215',
    recalling_firm: 'Fairview Creamery',
    product_description: 'Vanilla Bean Ice Cream, 16 fl oz pints. Lot 24-118.',
    reason_for_recall: 'Undeclared milk allergen not listed on the label.',
    distribution_pattern: 'Nationwide retail stores',
    code_info: 'Lot 24-118',
    product_quantity: '12,400 pints',
    event_id: '100425',
    ...overrides,
  })
}

export function makeFoodClassThree(overrides: RawRecallRecord = {}): RawRecallRecord {
  return makeRawRecall({
    recall_number: 'F-1001-2027',
    classification: 'Class III',
    status: 'Ongoing',
    report_date: '20261214',
    recalling_firm: 'Green Valley Snacks',
    product_description: 'Sea Salt Crackers, 8 oz boxes.',
    reason_for_recall: 'Packaging error that does not affect product safety.',
    distribution_pattern: 'California and Nevada',
    code_info: 'Best by 06/2027',
    product_quantity: '950 boxes',
    event_id: '100426',
    ...overrides,
  })
}

export function makeDrugRecall(overrides: RawRecallRecord = {}): RawRecallRecord {
  return makeRawRecall({
    recall_number: 'D-0225-2027',
    classification: 'Class II',
    status: 'Ongoing',
    report_date: '20261210',
    recalling_firm: 'Kenvue Brands LLC',
    product_description: 'Ibuprofen Tablets, USP 200 mg, 100-count bottle.',
    reason_for_recall: 'Failed dissolution specifications at the 12-month stability time point.',
    distribution_pattern: 'US Nationwide',
    code_info: 'Lot IB24091; Exp 09/2027',
    more_code_info: 'NDC 50580-123-45',
    product_quantity: '48,000 bottles',
    product_type: 'Drug',
    voluntary_mandated: 'Voluntary: Firm initiated',
    initial_firm_notification: 'Letter',
    city: 'Summit',
    state: 'NJ',
    country: 'United States',
    event_id: '100500',
    ...overrides,
  })
}

export function makeDeviceRecall(overrides: RawRecallRecord = {}): RawRecallRecord {
  return makeRawRecall({
    recall_number: 'Z-0635-2027',
    classification: 'Class I',
    status: 'Terminated',
    report_date: '20261208',
    recalling_firm: 'Northstar Medical Devices',
    product_description: 'Infusion pump model IP-200 with software version 3.1.',
    reason_for_recall: 'Software defect may cause an inaccurate infusion rate.',
    distribution_pattern: 'US Nationwide including California, Texas, and New York.',
    code_info: 'All lots; Software version 3.1',
    more_code_info: 'UDI 00123456789012',
    product_quantity: '2,300 devices',
    product_type: 'Device',
    voluntary_mandated: 'Voluntary: Firm initiated',
    initial_firm_notification: 'Two or more of the following: Email, Fax, Letter, Press Release',
    city: 'Minneapolis',
    state: 'MN',
    country: 'United States',
    event_id: '100600',
    ...overrides,
  })
}

export function makeApiResponse(
  results: RawRecallRecord[],
  options: { total?: number; lastUpdated?: string } = {},
) {
  return {
    meta: {
      last_updated: options.lastUpdated ?? '2026-12-16',
      results: {
        skip: 0,
        limit: results.length,
        total: options.total ?? results.length,
      },
    },
    results,
  }
}

export function make404Response() {
  return {
    error: {
      code: 'NOT_FOUND',
      message: 'No matches found!',
    },
  }
}

export function mockJsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response
}
