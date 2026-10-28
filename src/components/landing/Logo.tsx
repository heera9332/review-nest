import React from 'react'

export function Logo({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className={`relative flex items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs ${className}`}>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4"
        >
          {/* Stylized nest & review badge */}
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <path d="m9 10 2 2 4-4" strokeWidth="2.5" />
        </svg>
      </div>
      <span className="text-[17px] font-semibold tracking-tight text-neutral-900">
        Review<span className="text-indigo-600">Nest</span>
      </span>
    </div>
  )
}
