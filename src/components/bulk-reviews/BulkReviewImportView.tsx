'use client'

import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  FileCode,
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Edit2,
  RefreshCw,
  ArrowLeft,
  Check,
  Loader2,
  Building2,
  ExternalLink,
  Sparkles,
  Clock,
  ShieldCheck,
  Layers,
  FileText,
  ChevronLeft,
  ChevronRight,
  X,
  AlertTriangle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import {
  SAMPLE_JSON_REVIEWS,
  SAMPLE_CSV_REVIEWS,
  parseJsonReviews,
  parseCsvReviews,
  validateBulkReviews,
  generateFailedReviewsCsv,
  downloadFile,
  type ValidatedReviewRow,
  type BulkValidationResult,
  type RawReviewItem,
} from '@/lib/bulk-reviews'
import { SUPPORTED_LANGUAGES, getLanguageLabel } from '@/lib/languages'
import { getPublicBusinessUrl } from '@/lib/site-url'

export interface BusinessSummary {
  id: string
  name: string
  slug: string
  status?: string
  isVerified?: boolean
  totalReviews?: number
  savedReviews?: Array<{ locale: string; review: string }>
}

export interface BulkReviewImportViewProps {
  businesses: BusinessSummary[]
  selectedBusinessId?: string
}

export function BulkReviewImportView({
  businesses = [],
  selectedBusinessId: initialBusinessId,
}: BulkReviewImportViewProps) {
  const router = useRouter()

  // 1. Business Selection State
  const [selectedBusinessId, setSelectedBusinessId] = useState<string>(() => {
    if (initialBusinessId && businesses.some((b) => b.id === initialBusinessId)) {
      return initialBusinessId
    }
    return businesses[0]?.id || ''
  })

  const selectedBusiness = businesses.find((b) => b.id === selectedBusinessId)

  // 2. Workflow Step: 'input' | 'preview' | 'results'
  const [currentStep, setCurrentStep] = useState<'input' | 'preview' | 'results'>('input')

  // 3. Input Mode: 'json' | 'csv'
  const [inputMode, setInputMode] = useState<'json' | 'csv'>('json')
  const [rawText, setRawText] = useState<string>(SAMPLE_JSON_REVIEWS)
  const [syntaxError, setSyntaxError] = useState<string | null>(null)

  // 4. Preview State
  const [validationResult, setValidationResult] = useState<BulkValidationResult | null>(null)
  const [previewFilter, setPreviewFilter] = useState<'all' | 'valid' | 'invalid'>('all')
  const [previewPage, setPreviewPage] = useState(1)
  const previewPageSize = 20

  // 5. Row Edit Modal State
  const [editingRow, setEditingRow] = useState<ValidatedReviewRow | null>(null)
  const [editLocale, setEditLocale] = useState('')
  const [editReview, setEditReview] = useState('')

  // 6. Large Batch Confirmation Dialog
  const [showLargeBatchModal, setShowLargeBatchModal] = useState(false)

  // 7. Saving / Results State
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [importResult, setImportResult] = useState<{
    totalSubmitted: number
    importedCount: number
    failedCount: number
    duplicateCount: number
    failedRecords: Array<{ row: number; locale?: string; review?: string; reason: string }>
    business?: { id: string; name: string; totalSavedReviews: number }
  } | null>(null)

  // 8. Import History State
  const [historyDocs, setHistoryDocs] = useState<any[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyPage, setHistoryPage] = useState(1)
  const [historyTotalPages, setHistoryTotalPages] = useState(1)

  // Sync sample when inputMode changes if user hadn't typed custom data
  const handleModeChange = (newMode: 'json' | 'csv') => {
    setInputMode(newMode)
    setSyntaxError(null)
    if (newMode === 'json') {
      setRawText(SAMPLE_JSON_REVIEWS)
    } else {
      setRawText(SAMPLE_CSV_REVIEWS)
    }
  }

  // Load sample template
  const handleLoadSample = () => {
    setSyntaxError(null)
    if (inputMode === 'json') {
      setRawText(SAMPLE_JSON_REVIEWS)
    } else {
      setRawText(SAMPLE_CSV_REVIEWS)
    }
  }

  // Download template
  const handleDownloadTemplate = () => {
    if (inputMode === 'json') {
      downloadFile(SAMPLE_JSON_REVIEWS, 'sample-reviews.json', 'application/json')
    } else {
      downloadFile(SAMPLE_CSV_REVIEWS, 'sample-reviews.csv', 'text/csv')
    }
  }

  // File upload handler
  const fileInputRef = useRef<HTMLInputElement>(null)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const isCsv = file.name.endsWith('.csv')
    const isJson = file.name.endsWith('.json')

    if (isCsv) {
      setInputMode('csv')
    } else if (isJson) {
      setInputMode('json')
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      const content = event.target?.result as string
      setRawText(content || '')
      setSyntaxError(null)
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  // Load import history when selected business changes
  const fetchImportHistory = async (businessId: string, page = 1) => {
    if (!businessId) return
    setHistoryLoading(true)
    try {
      const res = await fetch(`/api/businesses/${businessId}/bulk-reviews?page=${page}&limit=5`)
      if (res.ok) {
        const data = await res.json()
        setHistoryDocs(data.docs || [])
        setHistoryTotalPages(data.totalPages || 1)
        setHistoryPage(data.page || 1)
      }
    } catch (err) {
      console.error('Failed to load import history:', err)
    } finally {
      setHistoryLoading(false)
    }
  }

  useEffect(() => {
    if (selectedBusinessId) {
      fetchImportHistory(selectedBusinessId, 1)
    }
  }, [selectedBusinessId])

  // Parse and validate step
  const handleValidateAndPreview = () => {
    setSyntaxError(null)
    let parsedItems: RawReviewItem[] = []

    if (inputMode === 'json') {
      const res = parseJsonReviews(rawText)
      if (res.error) {
        setSyntaxError(res.error)
        return
      }
      parsedItems = res.items
    } else {
      const res = parseCsvReviews(rawText)
      if (res.error) {
        setSyntaxError(res.error)
        return
      }
      parsedItems = res.items
    }

    const existing = selectedBusiness?.savedReviews || []
    const validation = validateBulkReviews(parsedItems, existing)
    setValidationResult(validation)
    setPreviewPage(1)
    setPreviewFilter('all')
    setCurrentStep('preview')
  }

  // Edit individual preview row
  const handleOpenEditRow = (row: ValidatedReviewRow) => {
    setEditingRow(row)
    setEditLocale(row.locale)
    setEditReview(row.review)
  }

  const handleSaveEditRow = () => {
    if (!editingRow || !validationResult) return

    const updatedRows = validationResult.rows.map((r) => {
      if (r.id === editingRow.id) {
        return {
          ...r,
          locale: editLocale.trim(),
          review: editReview.trim(),
        }
      }
      return r
    })

    // Re-validate full set
    const rawItems: RawReviewItem[] = updatedRows.map((r) => ({
      locale: r.locale,
      review: r.review,
    }))
    const existing = selectedBusiness?.savedReviews || []
    const revalidated = validateBulkReviews(rawItems, existing)
    setValidationResult(revalidated)
    setEditingRow(null)
  }

  // Remove individual preview row
  const handleRemoveRow = (rowId: string) => {
    if (!validationResult) return
    const filteredRows = validationResult.rows.filter((r) => r.id !== rowId)

    const rawItems: RawReviewItem[] = filteredRows.map((r) => ({
      locale: r.locale,
      review: r.review,
    }))
    const existing = selectedBusiness?.savedReviews || []
    const revalidated = validateBulkReviews(rawItems, existing)
    setValidationResult(revalidated)
  }

  // Submit bulk reviews to backend
  const executeSaveReviews = async () => {
    if (!selectedBusinessId || !validationResult) return

    const validReviews = validationResult.rows
      .filter((r) => r.isValid)
      .map((r) => ({
        locale: r.locale,
        review: r.review,
      }))

    if (validReviews.length === 0) {
      setSubmitError('No valid review records to save.')
      return
    }

    setIsSubmitting(true)
    setSubmitError(null)

    try {
      const res = await fetch(`/api/businesses/${selectedBusinessId}/bulk-reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviews: validReviews,
          format: inputMode,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to import reviews.')
      }

      setImportResult(data)
      setCurrentStep('results')
      fetchImportHistory(selectedBusinessId, 1)
      router.refresh()
    } catch (err: any) {
      console.error('Import submission failed:', err)
      setSubmitError(err.message || 'An error occurred while saving reviews.')
    } finally {
      setIsSubmitting(false)
      setShowLargeBatchModal(false)
    }
  }

  const handleSaveClick = () => {
    if (!validationResult || validationResult.validCount === 0) return
    if (validationResult.validCount >= 50) {
      setShowLargeBatchModal(true)
    } else {
      executeSaveReviews()
    }
  }

  // Filtered preview records
  const filteredPreviewRows = (validationResult?.rows || []).filter((r) => {
    if (previewFilter === 'valid') return r.isValid
    if (previewFilter === 'invalid') return !r.isValid
    return true
  })

  // Pagination on preview
  const totalPreviewPages = Math.max(1, Math.ceil(filteredPreviewRows.length / previewPageSize))
  const paginatedPreviewRows = filteredPreviewRows.slice(
    (previewPage - 1) * previewPageSize,
    previewPage * previewPageSize,
  )

  // Download failed records as CSV
  const handleDownloadFailedCsv = () => {
    if (!importResult?.failedRecords || importResult.failedRecords.length === 0) return
    const csvContent = generateFailedReviewsCsv(importResult.failedRecords)
    downloadFile(csvContent, `failed-reviews-${Date.now()}.csv`, 'text/csv')
  }

  // Retry failed records: load them directly back into CSV mode
  const handleRetryFailed = () => {
    if (!importResult?.failedRecords || importResult.failedRecords.length === 0) return
    const csv = generateFailedReviewsCsv(importResult.failedRecords)
    setInputMode('csv')
    setRawText(csv)
    setCurrentStep('input')
    setSyntaxError(null)
  }

  // Reset to import another batch
  const handleResetForNewImport = () => {
    setCurrentStep('input')
    setValidationResult(null)
    setImportResult(null)
    setSyntaxError(null)
    setSubmitError(null)
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      {/* 1. Header & Navigation Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
            <Link href="/dashboard" className="hover:text-foreground transition">
              Dashboard
            </Link>
            <span>/</span>
            <Link href="/dashboard/businesses" className="hover:text-foreground transition">
              Businesses
            </Link>
            <span>/</span>
            <span className="text-foreground font-medium">Bulk Reviews</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Bulk Review Import</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Import multiple reviews at once using JSON or CSV.
          </p>
        </div>

        {/* Back Link */}
        <Link
          href="/dashboard/businesses"
          className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted shadow-2xs transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Businesses</span>
        </Link>
      </div>

      {/* 2. Target Business Selector Card */}
      {businesses.length === 0 ? (
        <Card className="border-border/80">
          <CardContent className="p-8 text-center space-y-3">
            <Building2 className="mx-auto h-10 w-10 text-muted-foreground" />
            <h3 className="text-sm font-semibold text-foreground">No Businesses Found</h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              You must create at least one business profile before importing reviews.
            </p>
            <Link
              href="/dashboard/businesses/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 transition"
            >
              Create Business Profile
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-border/80 shadow-xs">
          <CardHeader className="bg-muted/10 pb-3 pt-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-indigo-50 p-2 text-indigo-700">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Target Business
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    {businesses.length > 1 ? (
                      <select
                        value={selectedBusinessId}
                        onChange={(e) => setSelectedBusinessId(e.target.value)}
                        className="rounded-md border border-input bg-background px-2.5 py-1 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                      >
                        {businesses.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name} ({b.totalReviews || b.savedReviews?.length || 0} reviews)
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-sm font-bold text-foreground">
                        {selectedBusiness?.name}
                      </span>
                    )}

                    {selectedBusiness?.isVerified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700 border border-blue-200">
                        <CheckCircle2 className="h-3 w-3 text-blue-600" />
                        Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 border border-amber-200">
                        <Clock className="h-3 w-3 text-amber-600" />
                        Pending Verification
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {selectedBusiness && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-md bg-muted px-2.5 py-1 text-[11px] font-mono text-muted-foreground">
                    /{selectedBusiness.slug}
                  </span>
                  <a
                    href={getPublicBusinessUrl(selectedBusiness.slug)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-indigo-600 hover:underline font-medium"
                  >
                    <span>View Public Page</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </div>
          </CardHeader>
        </Card>
      )}

      {/* 3. STEP PROGRESS BAR */}
      <div className="grid grid-cols-3 gap-2 text-center text-xs font-semibold">
        <button
          type="button"
          onClick={() => setCurrentStep('input')}
          className={`flex items-center justify-center gap-2 rounded-lg py-2.5 px-3 border transition ${
            currentStep === 'input'
              ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-2xs'
              : 'bg-background text-muted-foreground hover:bg-muted/50'
          }`}
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white">
            1
          </span>
          <span>Input Code / CSV</span>
        </button>

        <button
          type="button"
          disabled={!validationResult}
          onClick={() => validationResult && setCurrentStep('preview')}
          className={`flex items-center justify-center gap-2 rounded-lg py-2.5 px-3 border transition ${
            currentStep === 'preview'
              ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-2xs'
              : 'bg-background text-muted-foreground hover:bg-muted/50 disabled:opacity-40 disabled:cursor-not-allowed'
          }`}
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-neutral-600 text-[10px] font-bold text-white">
            2
          </span>
          <span>Validate &amp; Preview</span>
        </button>

        <button
          type="button"
          disabled={!importResult}
          onClick={() => importResult && setCurrentStep('results')}
          className={`flex items-center justify-center gap-2 rounded-lg py-2.5 px-3 border transition ${
            currentStep === 'results'
              ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-2xs'
              : 'bg-background text-muted-foreground hover:bg-muted/50 disabled:opacity-40 disabled:cursor-not-allowed'
          }`}
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-neutral-600 text-[10px] font-bold text-white">
            3
          </span>
          <span>Import Summary</span>
        </button>
      </div>

      {/* 4. MAIN CONTENT AREA */}
      {/* STEP 1: INPUT MODE & CODE EDITOR */}
      {currentStep === 'input' && (
        <Card className="border-border/80 shadow-xs">
          <CardHeader className="border-b bg-muted/10 pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              {/* Mode Toggle Tabs */}
              <div className="inline-flex rounded-lg border bg-muted p-1 text-xs">
                <button
                  type="button"
                  onClick={() => handleModeChange('json')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    inputMode === 'json'
                      ? 'bg-background text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <FileCode className="h-3.5 w-3.5" />
                  <span>JSON Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange('csv')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    inputMode === 'csv'
                      ? 'bg-background text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>CSV Mode</span>
                </button>
              </div>

              {/* Toolbar Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept={inputMode === 'json' ? '.json,application/json' : '.csv,text/csv'}
                  className="hidden"
                />

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-8 gap-1.5 text-xs"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload .{inputMode}</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadTemplate}
                  className="h-8 gap-1.5 text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Template</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleLoadSample}
                  className="h-8 gap-1.5 text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Reset Sample</span>
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-5 space-y-4">
            {/* Syntax or Parse Error Alert */}
            {syntaxError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-900 shadow-2xs flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <span className="font-semibold">Parsing Error</span>
                  <p className="text-red-700 leading-relaxed font-mono text-[11px]">
                    {syntaxError}
                  </p>
                </div>
              </div>
            )}

            {/* Instruction Callout */}
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {inputMode === 'json'
                  ? 'Paste an object with a "reviews" array, or a raw array of review items.'
                  : 'Paste comma-separated rows. Required headers: locale,review.'}
              </span>
              <span className="font-mono text-[11px]">
                {rawText.split('\n').length} lines • {rawText.length} characters
              </span>
            </div>

            {/* Large Code Editor Textarea */}
            <div className="relative rounded-lg border border-input bg-muted/20 focus-within:border-ring focus-within:ring-1 focus-within:ring-ring transition">
              <textarea
                rows={16}
                value={rawText}
                onChange={(e) => {
                  setRawText(e.target.value)
                  if (syntaxError) setSyntaxError(null)
                }}
                placeholder={
                  inputMode === 'json'
                    ? '{\n  "reviews": [\n    { "locale": "en", "review": "Great service!" }\n  ]\n}'
                    : 'locale,review\nen,"Great service!"\nhi,"बहुत अच्छी सेवा।"'
                }
                spellCheck={false}
                className="w-full resize-y rounded-lg bg-transparent p-4 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
            </div>

            {/* Supported Languages Reference Pill List */}
            <div className="rounded-lg border bg-muted/30 p-3 text-xs space-y-1.5">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Supported Language Codes:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SUPPORTED_LANGUAGES.map((l) => (
                  <span
                    key={l.code}
                    className="inline-flex items-center gap-1 rounded bg-background px-2 py-0.5 text-[11px] font-mono text-foreground border shadow-2xs"
                    title={l.label}
                  >
                    <strong>{l.code}</strong>
                    <span className="text-muted-foreground">({l.label})</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Primary Action Button */}
            <div className="flex items-center justify-end pt-2">
              <Button
                type="button"
                onClick={handleValidateAndPreview}
                disabled={!rawText.trim() || !selectedBusinessId}
                className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs px-5"
              >
                <Sparkles className="h-4 w-4" />
                <span>Validate &amp; Preview</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 2: VALIDATE & PREVIEW TABLE */}
      {currentStep === 'preview' && validationResult && (
        <div className="space-y-5">
          {/* Validation Metrics Summary Banner */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border bg-card p-4 shadow-xs">
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                Total Detected
              </span>
              <div className="mt-1 text-2xl font-bold text-foreground">
                {validationResult.totalCount}
              </div>
              <span className="text-[11px] text-muted-foreground">Parsed rows</span>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
              <span className="text-[11px] font-medium text-emerald-800 uppercase tracking-wider flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                Valid Records
              </span>
              <div className="mt-1 text-2xl font-bold text-emerald-700">
                {validationResult.validCount}
              </div>
              <span className="text-[11px] text-emerald-600">Ready to import</span>
            </div>

            <div className="rounded-xl border border-red-200 bg-red-50/50 p-4 shadow-xs">
              <span className="text-[11px] font-medium text-red-800 uppercase tracking-wider flex items-center gap-1">
                <AlertCircle className="h-3 w-3 text-red-600" />
                Invalid Records
              </span>
              <div className="mt-1 text-2xl font-bold text-red-700">
                {validationResult.invalidCount}
              </div>
              <span className="text-[11px] text-red-600">Requires correction</span>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 shadow-xs">
              <span className="text-[11px] font-medium text-amber-800 uppercase tracking-wider flex items-center gap-1">
                <AlertTriangle className="h-3 w-3 text-amber-600" />
                Duplicates
              </span>
              <div className="mt-1 text-2xl font-bold text-amber-700">
                {validationResult.duplicateCount}
              </div>
              <span className="text-[11px] text-amber-600">Skipped automatically</span>
            </div>
          </div>

          {/* Filter Bar & Quick Actions */}
          <Card className="border-border/80 shadow-xs">
            <CardHeader className="border-b bg-muted/10 py-3 px-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewFilter('all')
                      setPreviewPage(1)
                    }}
                    className={`rounded-md px-3 py-1 font-medium transition ${
                      previewFilter === 'all'
                        ? 'bg-foreground text-background shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    All Records ({validationResult.totalCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewFilter('valid')
                      setPreviewPage(1)
                    }}
                    className={`rounded-md px-3 py-1 font-medium transition ${
                      previewFilter === 'valid'
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'text-emerald-700 hover:bg-emerald-50'
                    }`}
                  >
                    Valid Only ({validationResult.validCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewFilter('invalid')
                      setPreviewPage(1)
                    }}
                    className={`rounded-md px-3 py-1 font-medium transition ${
                      previewFilter === 'invalid'
                        ? 'bg-red-600 text-white shadow-2xs'
                        : 'text-red-700 hover:bg-red-50'
                    }`}
                  >
                    Invalid Only ({validationResult.invalidCount})
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentStep('input')}
                    className="h-8 gap-1.5 text-xs"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back to Editor</span>
                  </Button>

                  <Button
                    type="button"
                    disabled={validationResult.validCount === 0 || isSubmitting}
                    onClick={handleSaveClick}
                    className="h-8 gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                    <span>Save {validationResult.validCount} Valid Reviews</span>
                  </Button>
                </div>
              </div>
            </CardHeader>

            {/* Interactive Preview Table */}
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      <th className="py-2.5 px-3 w-12 text-center">#</th>
                      <th className="py-2.5 px-3 w-36">Language</th>
                      <th className="py-2.5 px-3">Review Text</th>
                      <th className="py-2.5 px-3 w-40">Status</th>
                      <th className="py-2.5 px-3 w-24 text-right pr-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-xs">
                    {paginatedPreviewRows.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-muted-foreground">
                          No records match the current filter.
                        </td>
                      </tr>
                    ) : (
                      paginatedPreviewRows.map((row) => (
                        <tr
                          key={row.id}
                          className={`transition hover:bg-muted/30 ${
                            !row.isValid ? 'bg-red-50/30' : ''
                          }`}
                        >
                          <td className="py-3 px-3 text-center font-mono text-[11px] text-muted-foreground">
                            {row.rowNumber}
                          </td>

                          <td className="py-3 px-3">
                            <span className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                              {row.locale || '—'}
                            </span>
                            <div className="text-[10px] text-muted-foreground mt-0.5">
                              {getLanguageLabel(row.locale)}
                            </div>
                          </td>

                          <td className="py-3 px-3 max-w-md">
                            <p className="line-clamp-2 text-foreground text-xs leading-relaxed">
                              {row.review || <span className="text-red-500 italic">[Empty]</span>}
                            </p>
                          </td>

                          <td className="py-3 px-3">
                            {row.isValid ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200">
                                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                Valid
                              </span>
                            ) : (
                              <div className="space-y-0.5">
                                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-medium text-red-700 border border-red-200">
                                  <AlertCircle className="h-3 w-3 text-red-600" />
                                  Invalid
                                </span>
                                {row.error && (
                                  <p className="text-[10px] text-red-600 leading-tight">
                                    {row.error}
                                  </p>
                                )}
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-3 text-right pr-4">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenEditRow(row)}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md border text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer"
                                title="Edit this review"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveRow(row.id)}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md border text-muted-foreground hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
                                title="Delete this row"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Table Pagination Bar */}
              {totalPreviewPages > 1 && (
                <div className="flex items-center justify-between border-t bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground">
                  <span>
                    Showing {(previewPage - 1) * previewPageSize + 1}–
                    {Math.min(previewPage * previewPageSize, filteredPreviewRows.length)} of{' '}
                    {filteredPreviewRows.length} records
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={previewPage <= 1}
                      onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                      className="h-7 w-7 p-0"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </Button>
                    <span className="px-2 text-xs font-medium text-foreground">
                      {previewPage} of {totalPreviewPages}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={previewPage >= totalPreviewPages}
                      onClick={() => setPreviewPage((p) => Math.min(totalPreviewPages, p + 1))}
                      className="h-7 w-7 p-0"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* STEP 3: IMPORT REPORT & SUMMARY */}
      {currentStep === 'results' && importResult && (
        <Card className="border-border/80 shadow-xs">
          <CardHeader className="bg-emerald-50/50 border-b border-emerald-100 pb-5">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-emerald-100 p-2 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <CardTitle className="text-lg font-bold text-emerald-950">
                  Bulk Review Import Completed
                </CardTitle>
                <CardDescription className="text-xs text-emerald-800">
                  Reviews have been processed and attached to{' '}
                  <strong>{importResult.business?.name || selectedBusiness?.name}</strong>.
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-6 space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="rounded-xl border bg-muted/20 p-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Total Submitted
                </span>
                <div className="mt-1 text-2xl font-bold text-foreground">
                  {importResult.totalSubmitted}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                  Imported
                </span>
                <div className="mt-1 text-2xl font-bold text-emerald-700">
                  {importResult.importedCount}
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                  Duplicates
                </span>
                <div className="mt-1 text-2xl font-bold text-amber-700">
                  {importResult.duplicateCount}
                </div>
              </div>

              <div className="rounded-xl border border-red-200 bg-red-50/60 p-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-red-800">
                  Failed
                </span>
                <div className="mt-1 text-2xl font-bold text-red-700">
                  {importResult.failedCount}
                </div>
              </div>
            </div>

            {/* Failed Records Table (if any) */}
            {importResult.failedRecords && importResult.failedRecords.length > 0 && (
              <div className="space-y-3 rounded-xl border border-red-200 bg-red-50/20 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-red-900">
                    <AlertCircle className="h-4 w-4 text-red-600" />
                    <span>Failed Records ({importResult.failedRecords.length})</span>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadFailedCsv}
                    className="h-7 text-xs border-red-200 text-red-800 hover:bg-red-100 gap-1"
                  >
                    <Download className="h-3 w-3" />
                    <span>Download Failed CSV</span>
                  </Button>
                </div>

                <div className="max-h-60 overflow-y-auto rounded-lg border border-red-200 bg-white">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b bg-red-50 text-[11px] font-semibold text-red-900">
                        <th className="py-2 px-3 w-12 text-center">Row</th>
                        <th className="py-2 px-3 w-28">Language</th>
                        <th className="py-2 px-3">Review Preview</th>
                        <th className="py-2 px-3 w-48">Failure Reason</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y text-xs">
                      {importResult.failedRecords.map((f, i) => (
                        <tr key={i} className="hover:bg-red-50/40">
                          <td className="py-2 px-3 text-center font-mono text-[11px]">{f.row}</td>
                          <td className="py-2 px-3 font-mono text-[11px]">{f.locale || '—'}</td>
                          <td className="py-2 px-3 max-w-xs truncate text-muted-foreground">
                            {f.review || '—'}
                          </td>
                          <td className="py-2 px-3 text-red-600 font-medium">{f.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRetryFailed}
                    className="text-xs gap-1.5"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Retry Failed Records in Editor</span>
                  </Button>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleResetForNewImport}
                className="gap-2 text-xs"
              >
                <Layers className="h-4 w-4" />
                <span>Start Another Import</span>
              </Button>

              <div className="flex items-center gap-2">
                {selectedBusiness && (
                  <>
                    <Link
                      href={`/dashboard/businesses/${selectedBusiness.id}/edit`}
                      className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-3 py-2 text-xs font-medium text-foreground hover:bg-muted shadow-2xs transition"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      <span>Manage Business Reviews</span>
                    </Link>

                    <a
                      href={getPublicBusinessUrl(selectedBusiness.slug)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 shadow-xs transition"
                    >
                      <span>View Live Public Page</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 5. IMPORT HISTORY TABLE CARD */}
      <Card className="border-border/80 shadow-xs">
        <CardHeader className="border-b bg-muted/10 py-3 px-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <CardTitle className="text-sm font-semibold text-foreground">
                Recent Bulk Imports
              </CardTitle>
            </div>
            {selectedBusinessId && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => fetchImportHistory(selectedBusinessId, historyPage)}
                className="h-7 text-xs gap-1"
              >
                <RefreshCw className={`h-3 w-3 ${historyLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {historyLoading ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground mb-2" />
              Loading import history...
            </div>
          ) : historyDocs.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              No previous bulk imports recorded for this business.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-3">Format</th>
                      <th className="py-2.5 px-3">Submitted</th>
                      <th className="py-2.5 px-3">Imported</th>
                      <th className="py-2.5 px-3">Duplicates</th>
                      <th className="py-2.5 px-3">Failed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-xs">
                    {historyDocs.map((hist) => (
                      <tr key={hist.id} className="hover:bg-muted/30 transition">
                        <td className="py-3 px-4 font-mono text-[11px] text-muted-foreground">
                          {new Date(hist.createdAt).toLocaleString()}
                        </td>
                        <td className="py-3 px-3 uppercase font-mono text-[11px] font-bold">
                          <span className="rounded bg-muted px-1.5 py-0.5">{hist.format}</span>
                        </td>
                        <td className="py-3 px-3 font-semibold text-foreground">
                          {hist.totalSubmitted}
                        </td>
                        <td className="py-3 px-3 text-emerald-600 font-semibold">
                          +{hist.importedCount}
                        </td>
                        <td className="py-3 px-3 text-amber-600">
                          {hist.duplicateCount || 0}
                        </td>
                        <td className="py-3 px-3">
                          {hist.failedCount > 0 ? (
                            <span className="text-red-600 font-semibold">
                              {hist.failedCount} failed
                            </span>
                          ) : (
                            <span className="text-muted-foreground">0</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* History Pagination */}
              {historyTotalPages > 1 && (
                <div className="flex items-center justify-between border-t bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground">
                  <span>
                    Page {historyPage} of {historyTotalPages}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={historyPage <= 1}
                      onClick={() => fetchImportHistory(selectedBusinessId, historyPage - 1)}
                      className="h-7 w-7 p-0"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={historyPage >= historyTotalPages}
                      onClick={() => fetchImportHistory(selectedBusinessId, historyPage + 1)}
                      className="h-7 w-7 p-0"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* 6. EDIT ROW MODAL */}
      {editingRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl border bg-card p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">
                Edit Record #{editingRow.rowNumber}
              </h3>
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-foreground">Language / Locale Code</label>
                <select
                  value={editLocale}
                  onChange={(e) => setEditLocale(e.target.value)}
                  className="w-full rounded-md border border-input bg-background p-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label} ({l.code}) {l.nativeName ? `— ${l.nativeName}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Review Content</label>
                <textarea
                  rows={4}
                  value={editReview}
                  onChange={(e) => setEditReview(e.target.value)}
                  className="w-full rounded-md border border-input bg-background p-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditingRow(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleSaveEditRow}
                className="bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 7. LARGE BATCH CONFIRMATION MODAL */}
      {showLargeBatchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border bg-card p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-amber-100 p-2 text-amber-700 shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-foreground">
                  Confirm Large Batch Import
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  You are about to import{' '}
                  <strong className="text-foreground">
                    {validationResult?.validCount} reviews
                  </strong>{' '}
                  to <strong>{selectedBusiness?.name}</strong>. This operation will add all valid
                  reviews to your business review collection.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => setShowLargeBatchModal(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isSubmitting}
                onClick={executeSaveReviews}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1.5"
              >
                {isSubmitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                <span>Confirm &amp; Import</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
