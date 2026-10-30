'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  Building2,
  Plus,
  Search,
  ExternalLink,
  Copy,
  Check,
  MoreVertical,
  Edit2,
  CheckCircle2,
  ChevronDown,
  Layers,
  ArrowUpRight,
} from 'lucide-react'
import { SAMPLE_BUSINESSES, BusinessItem } from './data'
import { getPublicBusinessUrl } from '@/lib/site-url'

export function ProductPreview() {
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const handleCopy = (id: string, slug: string) => {
    navigator.clipboard?.writeText?.(getPublicBusinessUrl(slug))
    setCopiedId(id)
    setTimeout(() => {
      setCopiedId(null)
    }, 2000)
  }

  const filteredBusinesses = SAMPLE_BUSINESSES.filter(
    (b) =>
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.slug.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  return (
    <section
      id="product-preview"
      className="scroll-mt-16 py-20 md:py-28 bg-white border-t border-neutral-200/70"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-medium text-neutral-700">
            Client &amp; Multi-Tenant Dashboard
          </span>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
            Clean, Distraction-Free Management
          </h2>
          <p className="mt-3 text-base text-neutral-600">
            Manage single or multi-location review destinations from a minimalist, high-productivity
            control center.
          </p>
        </div>

        {/* Dashboard Shell Mockup */}
        <div className="mt-14 overflow-hidden rounded-xl border border-neutral-200/90 bg-white shadow-xl shadow-neutral-900/5">
          {/* SaaS Frame Top Header */}
          <div className="flex flex-wrap items-center justify-between border-b border-neutral-200 bg-neutral-900 px-4 py-3 text-white sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600 text-white font-bold text-xs">
                RN
              </div>
              <span className="text-sm font-semibold tracking-tight text-white">
                ReviewNest App
              </span>
              <span className="hidden sm:inline-block text-neutral-600">/</span>
              <div className="hidden sm:flex items-center gap-1 text-xs text-neutral-300">
                <span className="font-medium text-neutral-200">Acme Group Holdings</span>
                <ChevronDown className="h-3 w-3 text-neutral-400" />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-800 px-2.5 py-1 text-[11px] font-medium text-neutral-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live Cluster
              </span>
              <div className="h-7 w-7 rounded-full bg-neutral-800 text-xs font-medium flex items-center justify-center text-neutral-300 border border-neutral-700">
                HS
              </div>
            </div>
          </div>

          {/* Sub Navigation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200/80 bg-neutral-50/60 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-1 sm:gap-2 text-xs font-medium overflow-x-auto max-w-full pb-0.5 sm:pb-0">
              <button
                type="button"
                className="shrink-0 whitespace-nowrap rounded-md bg-white border border-neutral-200 px-3 py-1.5 text-neutral-900 shadow-2xs font-semibold"
              >
                Businesses ({SAMPLE_BUSINESSES.length})
              </button>
              <button
                type="button"
                className="shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-neutral-600 hover:text-neutral-900"
              >
                Review Links
              </button>
              <button
                type="button"
                className="shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-neutral-600 hover:text-neutral-900"
              >
                Embed Snippets
              </button>
              <button
                type="button"
                className="shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-neutral-600 hover:text-neutral-900"
              >
                Settings
              </button>
            </div>

            {/* Quick action button: Create Business */}
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Business
            </Link>
          </div>

          {/* Table Controls (Search & Filters) */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6 sm:py-3.5 border-b border-neutral-100">
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                placeholder="Search business or slug..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-md border border-neutral-200 bg-white py-1.5 pl-8 pr-3 text-xs text-neutral-800 placeholder-neutral-400 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              />
            </div>
            <div className="text-xs text-neutral-500">
              Showing{' '}
              <span className="font-medium text-neutral-800">{filteredBusinesses.length}</span>{' '}
              profiles
            </div>
          </div>

          {/* Businesses Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50/50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  <th scope="col" className="py-3 pl-4 pr-3 sm:pl-6">
                    Business Name
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Status
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Review Page URL
                  </th>
                  <th scope="col" className="hidden sm:table-cell px-3 py-3">
                    Google Link
                  </th>
                  <th scope="col" className="px-3 py-3 text-right pr-4 sm:pr-6">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-xs">
                {filteredBusinesses.map((item) => (
                  <tr key={item.id} className="hover:bg-neutral-50/70 transition-colors">
                    {/* Business Name */}
                    <td className="py-3.5 pl-4 pr-3 sm:pl-6">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 font-bold text-indigo-700 text-xs">
                          {item.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium text-neutral-900">{item.name}</div>
                          <div className="text-[11px] text-neutral-500">{item.category}</div>
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-3 py-3.5">
                      {item.status === 'Active' ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 border border-emerald-200/60">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 border border-amber-200/60">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          Draft
                        </span>
                      )}
                    </td>

                    {/* Review Page URL */}
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-2 font-mono text-[11px] text-neutral-600">
                        <span className="rounded bg-neutral-100 px-1.5 py-0.5">/{item.slug}</span>
                        <a
                          href={getPublicBusinessUrl(item.slug)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-neutral-400 hover:text-indigo-600"
                          title="Open public page"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </td>

                    {/* Google Destination */}
                    <td className="hidden sm:table-cell px-3 py-3.5">
                      {item.googleConnected ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-neutral-700 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          Connected
                        </span>
                      ) : (
                        <span className="text-[11px] text-neutral-400 italic">Not set</span>
                      )}
                    </td>

                    {/* Actions: Edit Business & Copy Link */}
                    <td className="px-3 py-3.5 text-right pr-4 sm:pr-6">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopy(item.id, item.slug)}
                          className="inline-flex items-center gap-1 rounded border border-neutral-200 bg-white px-2 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50 shadow-2xs transition"
                          title="Copy public link"
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              <span className="text-emerald-600 font-medium">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3 text-neutral-400" />
                              <span>Copy Link</span>
                            </>
                          )}
                        </button>

                        <Link
                          href="/admin"
                          className="inline-flex items-center gap-1 rounded border border-neutral-200 bg-white px-2 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50 shadow-2xs transition"
                          title="Edit business configuration"
                        >
                          <Edit2 className="h-3 w-3 text-neutral-400" />
                          <span>Edit</span>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer of the Table Frame */}
          <div className="flex items-center justify-between border-t border-neutral-200 bg-neutral-50/70 px-4 py-3 text-xs text-neutral-500 sm:px-6">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span>Multi-tenant permissions active</span>
            </div>
            <Link
              href="/admin"
              className="font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
            >
              Open Full Admin Panel
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
