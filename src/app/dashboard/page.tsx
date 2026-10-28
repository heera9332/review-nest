import React from 'react'
import Link from 'next/link'

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-md rounded-xl border border-neutral-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-semibold text-neutral-900">ReviewNest Dashboard</h1>
        <p className="mt-2 text-sm text-neutral-600">
          The dashboard is currently under preparation. Return to the homepage or sign in to the admin panel.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/"
            className="rounded-lg border border-neutral-200 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 transition"
          >
            Back Home
          </Link>
          <Link
            href="/admin"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition"
          >
            Admin Panel
          </Link>
        </div>
      </div>
    </div>
  )
}
