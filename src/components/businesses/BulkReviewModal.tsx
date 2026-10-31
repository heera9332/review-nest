'use client'

import React, { useState, useRef } from 'react'
import {
  X,
  Upload,
  Download,
  FileCode,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Trash2,
  Edit2,
  Sparkles,
  Loader2,
  ArrowLeft,
  Check,
  Search,
  RefreshCw,
  Layers,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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

export interface BulkReviewModalProps {
  isOpen: boolean
  onClose: () => void
  currentReviews: Array<{ locale: string; review: string }>
  onApplyReviews: (
    reviews: Array<{ locale: string; review: string }>,
    mode: 'append' | 'replace',
  ) => void
  businessId?: string
  businessName?: string
  onDirectSaveSuccess?: (
    updatedReviews: Array<{ locale: string; review: string }>,
    importedCount: number,
  ) => void
}

type InputFormat = 'quick-paste' | 'csv' | 'json'

export function BulkReviewModal({
  isOpen,
  onClose,
  currentReviews,
  onApplyReviews,
  businessId,
  businessName,
  onDirectSaveSuccess,
}: BulkReviewModalProps) {
  // Navigation / Workflow step
  const [step, setStep] = useState<'input' | 'preview'>('input')

  // Input state
  const [format, setFormat] = useState<InputFormat>('quick-paste')
  const [rawText, setRawText] = useState<string>('')
  const [quickLocale, setQuickLocale] = useState<string>('en')
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append')
  const [syntaxError, setSyntaxError] = useState<string | null>(null)

  // Preview state
  const [validationResult, setValidationResult] = useState<BulkValidationResult | null>(null)
  const [previewFilter, setPreviewFilter] = useState<'all' | 'valid' | 'invalid'>('all')
  const [previewSearch, setPreviewSearch] = useState<string>('')
  const [previewPage, setPreviewPage] = useState<number>(1)
  const pageSize = 15

  // Editing single row in preview
  const [editingRow, setEditingRow] = useState<ValidatedReviewRow | null>(null)
  const [editLocale, setEditLocale] = useState<string>('en')
  const [editReview, setEditReview] = useState<string>('')

  // Saving states
  const [isSavingDirect, setIsSavingDirect] = useState<boolean>(false)
  const [directSaveError, setDirectSaveError] = useState<string | null>(null)
  const [directSaveSuccess, setDirectSaveSuccess] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  if (!isOpen) return null

  // Reset modal when closing
  const handleClose = () => {
    setStep('input')
    setSyntaxError(null)
    setDirectSaveError(null)
    setDirectSaveSuccess(null)
    onClose()
  }

  // Load sample content
  const handleLoadSample = (fmt: InputFormat) => {
    setSyntaxError(null)
    if (fmt === 'quick-paste') {
      setRawText(
        `Great service and friendly team! Highly recommended.\nVery professional experience and clean atmosphere.\nPrompt customer support and top quality work.\nWill definitely come back again with friends and family.`,
      )
    } else if (fmt === 'csv') {
      setRawText(SAMPLE_CSV_REVIEWS)
    } else {
      setRawText(SAMPLE_JSON_REVIEWS)
    }
  }

  // Format change
  const handleFormatChange = (newFormat: InputFormat) => {
    setFormat(newFormat)
    setSyntaxError(null)
    if (!rawText.trim()) {
      handleLoadSample(newFormat)
    }
  }

  // Download template
  const handleDownloadTemplate = () => {
    if (format === 'quick-paste') {
      const template = `Great service and friendly team! Highly recommended.\nVery professional experience and clean atmosphere.\nPrompt customer support and top quality work.`
      downloadFile(template, 'sample-reviews.txt', 'text/plain')
    } else if (format === 'csv') {
      downloadFile(SAMPLE_CSV_REVIEWS, 'sample-reviews.csv', 'text/csv')
    } else {
      downloadFile(SAMPLE_JSON_REVIEWS, 'sample-reviews.json', 'application/json')
    }
  }

  // File upload handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.name.endsWith('.csv')) {
      setFormat('csv')
    } else if (file.name.endsWith('.json')) {
      setFormat('json')
    } else if (file.name.endsWith('.txt')) {
      setFormat('quick-paste')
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

  // Parse and validate
  const handleValidate = () => {
    setSyntaxError(null)
    setDirectSaveError(null)
    let parsedItems: RawReviewItem[] = []

    if (format === 'quick-paste') {
      const lines = rawText
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 0)

      if (lines.length === 0) {
        setSyntaxError('Please enter at least one review text line.')
        return
      }

      parsedItems = lines.map((line) => ({
        locale: quickLocale,
        review: line,
      }))
    } else if (format === 'csv') {
      const res = parseCsvReviews(rawText)
      if (res.error) {
        setSyntaxError(res.error)
        return
      }
      parsedItems = res.items
    } else {
      const res = parseJsonReviews(rawText)
      if (res.error) {
        setSyntaxError(res.error)
        return
      }
      parsedItems = res.items
    }

    const existingToCheck = importMode === 'append' ? currentReviews : []
    const validation = validateBulkReviews(parsedItems, existingToCheck)

    setValidationResult(validation)
    setPreviewFilter('all')
    setPreviewSearch('')
    setPreviewPage(1)
    setStep('preview')
  }

  // Row removal in preview
  const handleRemoveRow = (rowId: string) => {
    if (!validationResult) return
    const filteredRows = validationResult.rows.filter((r) => r.id !== rowId)
    const rawItems: RawReviewItem[] = filteredRows.map((r) => ({
      locale: r.locale,
      review: r.review,
    }))
    const existingToCheck = importMode === 'append' ? currentReviews : []
    const revalidated = validateBulkReviews(rawItems, existingToCheck)
    setValidationResult(revalidated)
  }

  // Row editing in preview
  const handleStartEditRow = (row: ValidatedReviewRow) => {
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
    const rawItems: RawReviewItem[] = updatedRows.map((r) => ({
      locale: r.locale,
      review: r.review,
    }))
    const existingToCheck = importMode === 'append' ? currentReviews : []
    const revalidated = validateBulkReviews(rawItems, existingToCheck)
    setValidationResult(revalidated)
    setEditingRow(null)
  }

  // Apply to Form State
  const handleApplyToForm = () => {
    if (!validationResult) return
    const validItems = validationResult.rows
      .filter((r) => r.isValid)
      .map((r) => ({
        locale: r.locale,
        review: r.review,
      }))

    if (validItems.length === 0) {
      setDirectSaveError('No valid review records to apply.')
      return
    }

    onApplyReviews(validItems, importMode)
    handleClose()
  }

  // Direct Save to Business Profile (via API)
  const handleDirectSave = async () => {
    if (!businessId || !validationResult) return
    const validItems = validationResult.rows
      .filter((r) => r.isValid)
      .map((r) => ({
        locale: r.locale,
        review: r.review,
      }))

    if (validItems.length === 0) {
      setDirectSaveError('No valid review records to save.')
      return
    }

    setIsSavingDirect(true)
    setDirectSaveError(null)

    try {
      const res = await fetch(`/api/businesses/${businessId}/bulk-reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviews: validItems,
          format: format === 'quick-paste' ? 'csv' : format,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to save reviews directly.')
      }

      setDirectSaveSuccess(
        `Successfully saved ${data.importedCount || validItems.length} reviews directly to business profile!`,
      )

      // Compute new full review list for the form
      const updatedList =
        importMode === 'append'
          ? [...currentReviews, ...validItems]
          : validItems

      if (onDirectSaveSuccess) {
        onDirectSaveSuccess(updatedList, data.importedCount || validItems.length)
      } else {
        onApplyReviews(validItems, importMode)
      }

      setTimeout(() => {
        handleClose()
      }, 1200)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save reviews.'
      setDirectSaveError(msg)
    } finally {
      setIsSavingDirect(false)
    }
  }

  // Download error records
  const handleDownloadErrors = () => {
    if (!validationResult) return
    const failedRows = validationResult.rows.filter((r) => !r.isValid)
    const csv = generateFailedReviewsCsv(failedRows)
    downloadFile(csv, 'failed-reviews.csv', 'text/csv')
  }

  // Filter preview rows
  const filteredRows = (validationResult?.rows || []).filter((r) => {
    if (previewFilter === 'valid' && !r.isValid) return false
    if (previewFilter === 'invalid' && r.isValid) return false
    if (previewSearch.trim()) {
      const q = previewSearch.toLowerCase().trim()
      return r.review.toLowerCase().includes(q) || r.locale.toLowerCase().includes(q)
    }
    return true
  })

  const totalPages = Math.ceil(filteredRows.length / pageSize) || 1
  const displayedRows = filteredRows.slice((previewPage - 1) * pageSize, previewPage * pageSize)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-xl border border-border bg-background shadow-xl my-8 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b px-6 py-4 bg-muted/20">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600 border border-indigo-100">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                Bulk Review Import &amp; Save
              </h2>
              <p className="text-xs text-muted-foreground">
                {businessName
                  ? `Import and save multiple reviews for "${businessName}"`
                  : 'Import and save multiple review prompts at once'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* STEP 1: Input & Configuration */}
          {step === 'input' && (
            <div className="space-y-5">
              {/* Format Tabs & Sample Actions */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                {/* Format selection */}
                <div className="inline-flex rounded-lg border bg-muted/40 p-1">
                  <button
                    type="button"
                    onClick={() => handleFormatChange('quick-paste')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      format === 'quick-paste'
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5 text-indigo-600" />
                    <span>Quick Lines</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleFormatChange('csv')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      format === 'csv'
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                    <span>CSV Format</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleFormatChange('json')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      format === 'json'
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <FileCode className="h-3.5 w-3.5 text-blue-600" />
                    <span>JSON Format</span>
                  </button>
                </div>

                {/* Helper buttons */}
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.json,.txt"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs h-8 gap-1.5"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload File</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleLoadSample(format)}
                    className="text-xs h-8 gap-1.5"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                    <span>Load Sample</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadTemplate}
                    className="text-xs h-8 gap-1.5"
                    title="Download template file"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Template</span>
                  </Button>
                </div>
              </div>

              {/* Format description banner */}
              <div className="rounded-lg border bg-muted/20 p-3 text-xs text-muted-foreground space-y-1">
                {format === 'quick-paste' && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <p>
                      <strong>Quick Paste Mode:</strong> Type or paste one review per line. Perfect
                      for pasting bullet points or customer notes.
                    </p>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] font-semibold text-foreground">Language:</span>
                      <select
                        value={quickLocale}
                        onChange={(e) => setQuickLocale(e.target.value)}
                        className="rounded border border-input bg-background px-2 py-1 text-xs text-foreground focus:outline-none"
                      >
                        {SUPPORTED_LANGUAGES.map((l) => (
                          <option key={l.code} value={l.code}>
                            {l.nativeName && l.nativeName !== l.label
                              ? `${l.label} (${l.nativeName})`
                              : l.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
                {format === 'csv' && (
                  <p>
                    <strong>CSV Mode:</strong> First line must be column headers{' '}
                    <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px]">
                      locale,review
                    </code>
                    . RFC 4180 quotes are supported.
                  </p>
                )}
                {format === 'json' && (
                  <p>
                    <strong>JSON Mode:</strong> Provide an array of objects{' '}
                    <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px]">
                      [{'{'} &quot;locale&quot;: &quot;en&quot;, &quot;review&quot;: &quot;...&quot;{' '}
                      {'}'}]
                    </code>{' '}
                    or an object with a <code className="font-mono text-[11px]">&quot;reviews&quot;</code> array.
                  </p>
                )}
              </div>

              {/* Syntax / validation error notification */}
              {syntaxError && (
                <div className="flex items-start gap-2.5 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Format Error:</span> {syntaxError}
                  </div>
                </div>
              )}

              {/* Textarea Input */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-foreground">
                    Paste or Type Content
                  </label>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {rawText.split('\n').filter((l) => l.trim().length > 0).length} non-empty lines
                  </span>
                </div>
                <textarea
                  rows={10}
                  value={rawText}
                  onChange={(e) => {
                    setRawText(e.target.value)
                    setSyntaxError(null)
                  }}
                  placeholder={
                    format === 'quick-paste'
                      ? 'Paste reviews here, one per line...\nGreat service and friendly staff!\nVery clean clinic and professional staff.'
                      : format === 'csv'
                        ? 'locale,review\nen,"Great experience!"'
                        : '[\n  { "locale": "en", "review": "Great experience!" }\n]'
                  }
                  className="w-full font-mono text-xs rounded-lg border border-input bg-background p-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>

              {/* Import Mode Options (Append vs Replace) */}
              <div className="rounded-lg border bg-muted/15 p-4 space-y-3">
                <span className="text-xs font-semibold text-foreground block">
                  Import Destination Option
                </span>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label
                    className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition ${
                      importMode === 'append'
                        ? 'border-indigo-500 bg-indigo-50/20'
                        : 'border-border/60 hover:bg-muted/30'
                    }`}
                  >
                    <input
                      type="radio"
                      name="importMode"
                      value="append"
                      checked={importMode === 'append'}
                      onChange={() => setImportMode('append')}
                      className="mt-0.5 text-indigo-600 focus:ring-indigo-500"
                    />
                    <div className="space-y-0.5">
                      <span className="text-xs font-medium text-foreground block">
                        Append to Existing Reviews
                      </span>
                      <p className="text-[11px] text-muted-foreground">
                        Keep existing ({currentReviews.length}) reviews and add valid new ones.
                        Duplicates will be flagged.
                      </p>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition ${
                      importMode === 'replace'
                        ? 'border-indigo-500 bg-indigo-50/20'
                        : 'border-border/60 hover:bg-muted/30'
                    }`}
                  >
                    <input
                      type="radio"
                      name="importMode"
                      value="replace"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                      className="mt-0.5 text-indigo-600 focus:ring-indigo-500"
                    />
                    <div className="space-y-0.5">
                      <span className="text-xs font-medium text-foreground block">
                        Replace All Existing Reviews
                      </span>
                      <p className="text-[11px] text-muted-foreground">
                        Overwrite all existing reviews with the imported list.
                      </p>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Validation Preview & Action */}
          {step === 'preview' && validationResult && (
            <div className="space-y-4">
              {/* Summary Metric Cards */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border bg-muted/15 p-3 text-center">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block">
                    Total Submitted
                  </span>
                  <span className="text-xl font-bold text-foreground">
                    {validationResult.totalCount}
                  </span>
                </div>

                <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 text-center">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 block">
                    Ready to Save
                  </span>
                  <span className="text-xl font-bold text-emerald-600">
                    {validationResult.validCount}
                  </span>
                </div>

                <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 text-center">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 block">
                    Duplicates
                  </span>
                  <span className="text-xl font-bold text-amber-600">
                    {validationResult.duplicateCount}
                  </span>
                </div>

                <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-center">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-destructive block">
                    Errors
                  </span>
                  <span className="text-xl font-bold text-destructive">
                    {validationResult.invalidCount}
                  </span>
                </div>
              </div>

              {/* Status alerts */}
              {directSaveError && (
                <div className="flex items-start gap-2.5 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Save Error:</span> {directSaveError}
                  </div>
                </div>
              )}

              {directSaveSuccess && (
                <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Success:</span> {directSaveSuccess}
                  </div>
                </div>
              )}

              {/* Filters & Actions Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
                {/* Status tabs */}
                <div className="inline-flex rounded-lg border bg-muted/40 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewFilter('all')
                      setPreviewPage(1)
                    }}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition cursor-pointer ${
                      previewFilter === 'all'
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    All ({validationResult.totalCount})
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPreviewFilter('valid')
                      setPreviewPage(1)
                    }}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition cursor-pointer ${
                      previewFilter === 'valid'
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Valid ({validationResult.validCount})
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPreviewFilter('invalid')
                      setPreviewPage(1)
                    }}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition cursor-pointer ${
                      previewFilter === 'invalid'
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Errors ({validationResult.invalidCount})
                  </button>
                </div>

                {/* Search & Download errors */}
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-48">
                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder="Search preview..."
                      value={previewSearch}
                      onChange={(e) => {
                        setPreviewSearch(e.target.value)
                        setPreviewPage(1)
                      }}
                      className="pl-8 text-xs h-8"
                    />
                  </div>

                  {validationResult.invalidCount > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleDownloadErrors}
                      className="text-xs h-8 gap-1.5 text-destructive hover:text-destructive"
                      title="Download failed rows as CSV"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Export Errors</span>
                    </Button>
                  )}
                </div>
              </div>

              {/* Preview Table / List */}
              <div className="rounded-lg border overflow-hidden">
                <div className="max-h-[340px] overflow-y-auto divide-y divide-border">
                  {displayedRows.length === 0 ? (
                    <div className="p-8 text-center text-xs text-muted-foreground">
                      No review items match your filter criteria.
                    </div>
                  ) : (
                    displayedRows.map((row) => (
                      <div
                        key={row.id}
                        className={`p-3 text-xs flex flex-col sm:flex-row items-stretch sm:items-start justify-between gap-3 ${
                          !row.isValid ? 'bg-destructive/5' : 'hover:bg-muted/10'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          {/* Row number and status badge */}
                          <span className="font-mono text-[11px] text-muted-foreground w-7 shrink-0 pt-0.5">
                            #{row.rowNumber}
                          </span>

                          <div className="space-y-1 min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-mono font-medium text-indigo-700 border border-indigo-200 uppercase">
                                {row.locale}
                              </span>
                              <span className="text-[11px] text-muted-foreground">
                                {getLanguageLabel(row.locale)}
                              </span>

                              {row.isValid ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200">
                                  <Check className="h-3 w-3" />
                                  Valid
                                </span>
                              ) : row.isDuplicate ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 border border-amber-200">
                                  <AlertTriangle className="h-3 w-3" />
                                  Duplicate
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-medium text-destructive border border-destructive/20">
                                  <AlertCircle className="h-3 w-3" />
                                  Invalid
                                </span>
                              )}
                            </div>

                            <p className="text-foreground text-xs leading-relaxed break-words whitespace-pre-wrap">
                              {row.review}
                            </p>

                            {row.error && (
                              <p className="text-[11px] text-destructive font-medium">
                                ⚠ {row.error}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Row actions */}
                        <div className="flex items-center justify-end gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEditRow(row)}
                            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer"
                            title="Edit row"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveRow(row.id)}
                            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive transition cursor-pointer"
                            title="Remove row"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Pagination footer */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between border-t bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground">
                    <span>
                      Page {previewPage} of {totalPages} ({filteredRows.length} items)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={previewPage <= 1}
                        onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                        className="h-7 text-xs px-2.5"
                      >
                        Previous
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={previewPage >= totalPages}
                        onClick={() => setPreviewPage((p) => Math.min(totalPages, p + 1))}
                        className="h-7 text-xs px-2.5"
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="border-t bg-muted/20 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          {step === 'preview' ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setStep('input')
                setDirectSaveError(null)
              }}
              disabled={isSavingDirect}
              className="w-full sm:w-auto text-xs gap-1.5"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Edit Input</span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClose}
              className="w-full sm:w-auto text-xs"
            >
              Cancel
            </Button>
          )}

          <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
            {step === 'input' ? (
              <Button
                type="button"
                size="sm"
                onClick={handleValidate}
                disabled={!rawText.trim()}
                className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-4"
              >
                <span>Validate &amp; Preview</span>
              </Button>
            ) : (
              <>
                {/* Apply to Form state button */}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleApplyToForm}
                  disabled={!validationResult || validationResult.validCount === 0 || isSavingDirect}
                  className="w-full sm:w-auto text-xs gap-1.5"
                  title="Loads valid reviews into the form to be saved with the business"
                >
                  <Check className="h-3.5 w-3.5 text-indigo-600" />
                  <span>
                    Apply to Form ({validationResult ? validationResult.validCount : 0})
                  </span>
                </Button>

                {/* Direct save button (if editing existing business) */}
                {businessId && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleDirectSave}
                    disabled={
                      !validationResult ||
                      validationResult.validCount === 0 ||
                      isSavingDirect ||
                      Boolean(directSaveSuccess)
                    }
                    className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-4 gap-1.5 shadow-2xs"
                    title="Saves valid reviews immediately into the database"
                  >
                    {isSavingDirect ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Saving to Database...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          Save Directly to Database (
                          {validationResult ? validationResult.validCount : 0})
                        </span>
                      </>
                    )}
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Nested Edit Row Modal */}
        {editingRow && (
          <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4 backdrop-blur-2xs">
            <div className="w-full max-w-md rounded-xl border bg-background p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="text-sm font-semibold text-foreground">
                  Edit Review #{editingRow.rowNumber}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingRow(null)}
                  className="rounded p-1 text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Language / Locale</label>
                  <select
                    value={editLocale}
                    onChange={(e) => setEditLocale(e.target.value)}
                    className="w-full rounded-md border border-input bg-background p-2 text-xs text-foreground focus:outline-none"
                  >
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label} ({l.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Review Text</label>
                  <textarea
                    rows={4}
                    value={editReview}
                    onChange={(e) => setEditReview(e.target.value)}
                    className="w-full rounded-md border border-input bg-background p-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingRow(null)}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleSaveEditRow}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs"
                >
                  Update Row
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
