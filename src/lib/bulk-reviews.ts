import { isValidLocale, getLanguageLabel, SUPPORTED_LANGUAGES } from './languages'

export interface RawReviewItem {
  locale?: string | null
  review?: string | null
  [key: string]: any
}

export interface ValidatedReviewRow {
  id: string
  rowNumber: number
  locale: string
  review: string
  isValid: boolean
  isDuplicate: boolean
  error?: string
}

export interface BulkValidationResult {
  totalCount: number
  validCount: number
  invalidCount: number
  duplicateCount: number
  rows: ValidatedReviewRow[]
  hasErrors: boolean
}

export const SAMPLE_JSON_REVIEWS = JSON.stringify(
  {
    reviews: [
      {
        locale: 'en',
        review: 'Excellent service and friendly staff. Highly recommend for any business!',
      },
      {
        locale: 'hi',
        review: 'बहुत ही शानदार और मददगार सेवा। हमारा अनुभव बहुत अच्छा रहा।',
      },
      {
        locale: 'gu',
        review: 'ખૂબ જ સારી સેવા અને ઉત્તમ અનુભવ. અમે ચોક્કસપણે ફરી મુલાકાત લઈશું.',
      },
      {
        locale: 'en',
        review: 'Prompt support and wonderful quality of work. Truly five-star experience.',
      },
      {
        locale: 'es',
        review: 'Excelente atención al cliente y servicio rápido. Muy satisfecho.',
      },
    ],
  },
  null,
  2,
)

export const SAMPLE_CSV_REVIEWS = `locale,review
en,"Excellent service and friendly staff. Highly recommend for any business!"
hi,"बहुत ही शानदार और मददगार सेवा। हमारा अनुभव बहुत अच्छा रहा।"
gu,"ખૂબ જ સારી સેવા અને ઉત્તમ અનુભવ. અમે ચોક્કસપણે ફરી મુલાકાત લઈશું."
en,"Prompt support and wonderful quality of work. Truly five-star experience."
es,"Excelente atención al cliente y servicio rápido. Muy satisfecho."`

/**
 * Robust RFC 4180 compliant CSV parser.
 * Handles quoted fields, commas inside quotes, multiline content, escaped double quotes ("").
 */
export function parseCsvRows(text: string): { rows: string[][]; error?: string } {
  if (!text || !text.trim()) {
    return { rows: [] }
  }

  const rows: string[][] = []
  let currentRow: string[] = []
  let currentField = ''
  let inQuotes = false
  let i = 0
  const len = text.length

  while (i < len) {
    const char = text[i]

    if (inQuotes) {
      if (char === '"') {
        // Lookahead for escaped quote ("")
        if (i + 1 < len && text[i + 1] === '"') {
          currentField += '"'
          i += 2
          continue
        } else {
          // Closing quote
          inQuotes = false
          i++
          continue
        }
      } else {
        currentField += char
        i++
        continue
      }
    } else {
      if (char === '"') {
        inQuotes = true
        i++
        continue
      } else if (char === ',') {
        currentRow.push(currentField.trim())
        currentField = ''
        i++
        continue
      } else if (char === '\r') {
        // Handle CRLF
        if (i + 1 < len && text[i + 1] === '\n') {
          i++
        }
        currentRow.push(currentField.trim())
        if (currentRow.some((f) => f.length > 0)) {
          rows.push(currentRow)
        }
        currentRow = []
        currentField = ''
        i++
        continue
      } else if (char === '\n') {
        currentRow.push(currentField.trim())
        if (currentRow.some((f) => f.length > 0)) {
          rows.push(currentRow)
        }
        currentRow = []
        currentField = ''
        i++
        continue
      } else {
        currentField += char
        i++
        continue
      }
    }
  }

  // Push final field/row if any
  currentRow.push(currentField.trim())
  if (currentRow.some((f) => f.length > 0)) {
    rows.push(currentRow)
  }

  if (inQuotes) {
    return {
      rows,
      error: 'Unclosed quotation mark detected in CSV. Please verify quotes matching.',
    }
  }

  return { rows }
}

/**
 * Parse CSV text into raw review items with header detection.
 */
export function parseCsvReviews(csvText: string): {
  items: RawReviewItem[]
  error?: string
} {
  const { rows, error } = parseCsvRows(csvText)
  if (error) {
    return { items: [], error }
  }

  if (rows.length === 0) {
    return { items: [], error: 'CSV file or input is empty.' }
  }

  const headerRow = rows[0].map((h) => h.toLowerCase().trim().replace(/['"]/g, ''))
  const localeIdx = headerRow.findIndex(
    (h) => h === 'locale' || h === 'lang' || h === 'language',
  )
  const reviewIdx = headerRow.findIndex(
    (h) => h === 'review' || h === 'text' || h === 'content' || h === 'comment',
  )

  if (localeIdx === -1 || reviewIdx === -1) {
    const missing: string[] = []
    if (localeIdx === -1) missing.push("'locale'")
    if (reviewIdx === -1) missing.push("'review'")
    return {
      items: [],
      error: `Missing required CSV column header(s): ${missing.join(', ')}. First line must be: locale,review`,
    }
  }

  const items: RawReviewItem[] = []
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r]
    // Skip empty lines
    if (row.length === 0 || (row.length === 1 && !row[0])) continue

    items.push({
      locale: row[localeIdx] || '',
      review: row[reviewIdx] || '',
    })
  }

  if (items.length === 0) {
    return { items: [], error: 'No data rows found below CSV header line.' }
  }

  return { items }
}

/**
 * Parse JSON text into review items.
 * Supports { "reviews": [...] } or direct array [...].
 */
export function parseJsonReviews(jsonText: string): {
  items: RawReviewItem[]
  error?: string
} {
  const trimmed = jsonText.trim()
  if (!trimmed) {
    return { items: [], error: 'JSON input is empty.' }
  }

  let parsed: any
  try {
    parsed = JSON.parse(trimmed)
  } catch (err: any) {
    const message = err?.message || 'Invalid JSON syntax.'
    return { items: [], error: `JSON Parse Error: ${message}` }
  }

  let list: any[] = []
  if (Array.isArray(parsed)) {
    list = parsed
  } else if (parsed && typeof parsed === 'object' && Array.isArray(parsed.reviews)) {
    list = parsed.reviews
  } else {
    return {
      items: [],
      error: 'Invalid JSON format. Expected an array of reviews or an object with a "reviews" array property.',
    }
  }

  if (list.length === 0) {
    return { items: [], error: 'The "reviews" list contains 0 items.' }
  }

  const items: RawReviewItem[] = list.map((item) => {
    if (typeof item === 'object' && item !== null) {
      return {
        locale: typeof item.locale === 'string' ? item.locale : item.language || '',
        review: typeof item.review === 'string' ? item.review : item.text || item.content || '',
      }
    }
    return { locale: '', review: String(item || '') }
  })

  return { items }
}

/**
 * Validates a list of raw review items against business rules:
 * - locale is required and supported
 * - review contains non-whitespace text
 * - intra-batch duplicates are detected
 * - existing business duplicates are detected
 */
export function validateBulkReviews(
  items: RawReviewItem[],
  existingReviews: Array<{ locale?: string | null; review?: string | null }> = [],
): BulkValidationResult {
  const rows: ValidatedReviewRow[] = []
  const seenInBatch = new Set<string>()

  // Normalize existing reviews for duplicate comparison
  const existingSet = new Set<string>(
    existingReviews.map((r) =>
      `${(r.locale || 'en').toLowerCase().trim()}::${(r.review || '').trim().toLowerCase()}`,
    ),
  )

  let validCount = 0
  let invalidCount = 0
  let duplicateCount = 0

  items.forEach((item, index) => {
    const rowNumber = index + 1
    const rawLocale = typeof item.locale === 'string' ? item.locale.trim() : ''
    const rawReview = typeof item.review === 'string' ? item.review.trim() : ''
    const rowId = `row_${rowNumber}_${Math.random().toString(36).slice(2, 7)}`

    const errors: string[] = []
    let isDuplicate = false

    // 1. Locale check
    if (!rawLocale) {
      errors.push('Language / locale code is required.')
    } else if (!isValidLocale(rawLocale)) {
      const supportedList = SUPPORTED_LANGUAGES.map((l) => l.code).join(', ')
      errors.push(`Unsupported language "${rawLocale}". Supported codes: ${supportedList}`)
    }

    // 2. Review text check
    if (!rawReview) {
      errors.push('Review content is required and cannot be empty.')
    } else if (rawReview.length < 3) {
      errors.push('Review content is too short (min 3 characters).')
    }

    // 3. Duplicate check (only if basic fields exist)
    if (rawLocale && rawReview) {
      const normalizedKey = `${rawLocale.toLowerCase()}::${rawReview.toLowerCase()}`

      if (seenInBatch.has(normalizedKey)) {
        isDuplicate = true
        errors.push('Duplicate review: identical to an earlier record in this import.')
      } else {
        seenInBatch.add(normalizedKey)
      }

      if (existingSet.has(normalizedKey)) {
        isDuplicate = true
        errors.push('Duplicate review: already exists in this business profile.')
      }
    }

    const isValid = errors.length === 0

    if (isValid) {
      validCount++
    } else {
      invalidCount++
      if (isDuplicate) {
        duplicateCount++
      }
    }

    rows.push({
      id: rowId,
      rowNumber,
      locale: rawLocale || 'en',
      review: rawReview,
      isValid,
      isDuplicate,
      error: errors.length > 0 ? errors.join(' ') : undefined,
    })
  })

  return {
    totalCount: items.length,
    validCount,
    invalidCount,
    duplicateCount,
    rows,
    hasErrors: invalidCount > 0,
  }
}

/**
 * Format failed records into CSV format for downloading.
 */
export function generateFailedReviewsCsv(
  failedRows: Array<{ rowNumber?: number; row?: number; locale?: string; review?: string; error?: string; reason?: string }>,
): string {
  const header = 'row,locale,review,reason\n'
  const lines = failedRows.map((r) => {
    const rowNum = r.rowNumber ?? r.row ?? 1
    const loc = (r.locale || '').replace(/"/g, '""')
    const rev = (r.review || '').replace(/"/g, '""')
    const reason = (r.error || r.reason || 'Validation error').replace(/"/g, '""')
    return `${rowNum},"${loc}","${rev}","${reason}"`
  })
  return header + lines.join('\n')
}

/**
 * Trigger client-side file download for CSV/JSON.
 */
export function downloadFile(content: string, filename: string, mimeType: string) {
  if (typeof window === 'undefined') return
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
