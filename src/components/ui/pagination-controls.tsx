'use client'

import React from 'react'
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'
import { cn } from 'cn'

export interface PaginationInfo {
  page: number
  totalPages: number
  totalDocs: number
  limit: number
  hasPrevPage: boolean
  hasNextPage: boolean
}

export interface PaginationControlsProps {
  pagination: PaginationInfo
  onPageChange: (newPage: number) => void
  onLimitChange?: (newLimit: number) => void
  limitOptions?: number[]
  itemLabel?: string
  disabled?: boolean
  className?: string
}

export function getPaginationRange(
  currentPage: number,
  totalPages: number
): (number | 'ellipsis')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  const range: (number | 'ellipsis')[] = []

  if (currentPage <= 4) {
    for (let i = 1; i <= 5; i++) range.push(i)
    range.push('ellipsis')
    range.push(totalPages)
  } else if (currentPage >= totalPages - 3) {
    range.push(1)
    range.push('ellipsis')
    for (let i = totalPages - 4; i <= totalPages; i++) range.push(i)
  } else {
    range.push(1)
    range.push('ellipsis')
    range.push(currentPage - 1)
    range.push(currentPage)
    range.push(currentPage + 1)
    range.push('ellipsis')
    range.push(totalPages)
  }

  return range
}

export function PaginationControls({
  pagination,
  onPageChange,
  onLimitChange,
  limitOptions = [5, 10, 20],
  itemLabel = 'businesses',
  disabled = false,
  className,
}: PaginationControlsProps) {
  const { page, totalPages, totalDocs, limit, hasPrevPage, hasNextPage } = pagination

  if (totalDocs === 0) {
    return null
  }

  const startItem = Math.min((page - 1) * limit + 1, totalDocs)
  const endItem = Math.min(page * limit, totalDocs)
  const pageRange = getPaginationRange(page, totalPages)

  return (
    <div
      className={cn(
        'flex flex-col gap-2.5 py-2.5 px-3 sm:px-4 border-t bg-muted/20 sm:flex-row sm:items-center sm:justify-between text-xs',
        className
      )}
    >
      {/* Left: Summary text & Limit selector */}
      <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2 sm:gap-3 text-muted-foreground">
        <span className="text-[11px] sm:text-xs">
          Showing{' '}
          <strong className="font-semibold text-foreground">{startItem}</strong>
          {' to '}
          <strong className="font-semibold text-foreground">{endItem}</strong>
          {' of '}
          <strong className="font-semibold text-foreground">{totalDocs}</strong>
          {' '}
          {itemLabel}
        </span>

        {onLimitChange && limitOptions.length > 0 && (
          <div className="flex items-center gap-1.5 pl-2 border-l border-border/60">
            <span className="text-[11px]">Per page:</span>
            <select
              aria-label="Items per page"
              value={limit}
              disabled={disabled}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="h-7 rounded-md border border-input bg-background px-2 text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
            >
              {limitOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Right: Page Navigation Buttons */}
      <div className="flex items-center justify-center sm:justify-end gap-1 self-stretch sm:self-auto">
        {/* First page button */}
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={disabled || !hasPrevPage || page === 1}
          aria-label="First page"
          title="First page"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border bg-background text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40 transition"
        >
          <ChevronsLeft className="h-3.5 w-3.5" />
        </button>

        {/* Previous page button */}
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={disabled || !hasPrevPage}
          aria-label="Previous page"
          title="Previous page"
          className="inline-flex h-7 items-center gap-1 rounded-md border bg-background px-2 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40 transition"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {/* Mobile Page Indicator */}
        <span className="px-2 text-xs font-medium text-foreground sm:hidden select-none whitespace-nowrap">
          {page} / {totalPages}
        </span>

        {/* Numbered page buttons with smart ellipsis (Desktop/Tablet) */}
        <div className="hidden sm:flex items-center gap-1 mx-1">
          {pageRange.map((item, idx) => {
            if (item === 'ellipsis') {
              return (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-1 text-xs text-muted-foreground select-none"
                >
                  &hellip;
                </span>
              )
            }

            const isCurrent = item === page
            return (
              <button
                key={`page-${item}`}
                type="button"
                onClick={() => onPageChange(item)}
                disabled={disabled || isCurrent}
                aria-label={`Page ${item}`}
                aria-current={isCurrent ? 'page' : undefined}
                className={cn(
                  'inline-flex h-7 min-w-7 items-center justify-center rounded-md px-2 text-xs font-medium transition',
                  isCurrent
                    ? 'bg-primary text-primary-foreground shadow-2xs font-semibold'
                    : 'border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                {item}
              </button>
            )
          })}
        </div>

        {/* Next page button */}
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={disabled || !hasNextPage}
          aria-label="Next page"
          title="Next page"
          className="inline-flex h-7 items-center gap-1 rounded-md border bg-background px-2 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40 transition"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>

        {/* Last page button */}
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={disabled || !hasNextPage || page === totalPages}
          aria-label="Last page"
          title="Last page"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border bg-background text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40 transition"
        >
          <ChevronsRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
