'use client'

import React, { useState, useEffect } from 'react'
import {
  X,
  Building2,
  Globe,
  MapPin,
  Sparkles,
  Plus,
  Trash2,
  Loader2,
  AlertCircle,
  Palette,
  Star,
  ExternalLink,
  CheckCircle2,
  Clock,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getPublicDisplayHost } from '@/lib/site-url'
import {
  getCategoryId,
  serializeCategoryReference,
  toCategoryOption,
  type CategoryOption,
  type CategoryReference,
} from '@/lib/categories'

export interface BusinessFormData {
  id?: string
  name: string
  slug: string
  category?: CategoryReference
  description?: string | null
  status: string
  isVerified?: boolean
  email?: string | null
  phone?: string | null
  website?: string | null
  googleReviewUrl?: string
  address?: {
    street?: string | null
    city?: string | null
    state?: string | null
    postalCode?: string | null
    country?: string | null
  } | null
  settings?: {
    primaryColor?: string | null
    showRatingStars?: boolean | null
    showDescription?: boolean | null
  } | null
  savedReviews?: Array<{
    locale: string
    review: string
    id?: string | null
  }> | null
  stats?: {
    views?: number | null
    googleClicks?: number | null
    qrScans?: number | null
    internalReviews?: number | null
    lastVisitedAt?: string | null
  } | null
  logo?: string | { id: string; url?: string } | null
  logoUrl?: string | null
  banner?: string | { id: string; url?: string } | null
  bannerUrl?: string | null
  updatedAt?: string
}

export interface BusinessFormModalProps {
  isOpen: boolean
  onClose: () => void
  onSaved: (business: BusinessFormData) => void
  initialData?: BusinessFormData | null
  categories?: CategoryOption[]
  isAdmin?: boolean
  canVerify?: boolean
}

export function BusinessFormModal({
  isOpen,
  onClose,
  onSaved,
  initialData,
  categories: initialCategories = [],
  isAdmin = false,
  canVerify = isAdmin,
}: BusinessFormModalProps) {
  const [activeTab, setActiveTab] = useState<'general' | 'review' | 'contact' | 'prompts'>(
    'general',
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [categories, setCategories] = useState<CategoryOption[]>(initialCategories)

  useEffect(() => {
    if (!isOpen) return
    if (initialCategories.length > 0) {
      setCategories(initialCategories)
      return
    }
    let cancelled = false
    fetch('/api/categories?limit=500&sort=order')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.docs) return
        const mapped = (data.docs as unknown[])
          .map((doc) => toCategoryOption(doc))
          .filter((doc): doc is CategoryOption => doc !== null)
        setCategories(mapped)
      })
      .catch(() => {
        // ignore fetch errors
      })
    return () => {
      cancelled = true
    }
  }, [isOpen, initialCategories])

  // Form Fields
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState('active')
  const [isVerified, setIsVerified] = useState(false)

  // Review & Branding
  const [googleReviewUrl, setGoogleReviewUrl] = useState('')
  const [primaryColor, setPrimaryColor] = useState('#1a73e8')
  const [showRatingStars, setShowRatingStars] = useState(true)
  const [showDescription, setShowDescription] = useState(true)

  // Contact & Address
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [website, setWebsite] = useState('')
  const [street, setStreet] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [country, setCountry] = useState('')

  // Saved Prompts
  const [savedReviews, setSavedReviews] = useState<Array<{ locale: string; review: string }>>([
    {
      locale: 'en',
      review: 'Great service, friendly staff, and very professional experience!',
    },
  ])

  useEffect(() => {
    if (initialData) {
      setName(initialData.name || '')
      setSlug(initialData.slug || '')
      setCategory(getCategoryId(initialData.category))
      setDescription(initialData.description || '')
      setStatus(initialData.status || 'active')
      setIsVerified(Boolean(initialData.isVerified))

      setGoogleReviewUrl(initialData.googleReviewUrl || '')
      setPrimaryColor(initialData.settings?.primaryColor || '#1a73e8')
      setShowRatingStars(initialData.settings?.showRatingStars ?? true)
      setShowDescription(initialData.settings?.showDescription ?? true)

      setEmail(initialData.email || '')
      setPhone(initialData.phone || '')
      setWebsite(initialData.website || '')

      setStreet(initialData.address?.street || '')
      setCity(initialData.address?.city || '')
      setState(initialData.address?.state || '')
      setPostalCode(initialData.address?.postalCode || '')
      setCountry(initialData.address?.country || '')

      if (Array.isArray(initialData.savedReviews) && initialData.savedReviews.length > 0) {
        setSavedReviews(initialData.savedReviews)
      } else {
        setSavedReviews([
          {
            locale: 'en',
            review: 'Great service, friendly staff, and very professional experience!',
          },
        ])
      }
    } else {
      // Reset form for fresh create
      setName('')
      setSlug('')
      setCategory('')
      setDescription('')
      setStatus('active')
      setIsVerified(false)

      setGoogleReviewUrl('')
      setPrimaryColor('#1a73e8')
      setShowRatingStars(true)
      setShowDescription(true)

      setEmail('')
      setPhone('')
      setWebsite('')

      setStreet('')
      setCity('')
      setState('')
      setPostalCode('')
      setCountry('')

      setSavedReviews([
        {
          locale: 'en',
          review: 'Great service, friendly staff, and very professional experience!',
        },
      ])
    }
    setError(null)
    setActiveTab('general')
  }, [initialData, isOpen])

  if (!isOpen) return null

  const handleNameChange = (val: string) => {
    setName(val)
    if (!initialData) {
      const generatedSlug = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '')
      setSlug(generatedSlug)
    }
  }

  const handleAddPrompt = () => {
    setSavedReviews([...savedReviews, { locale: 'en', review: '' }])
  }

  const handleRemovePrompt = (idx: number) => {
    setSavedReviews(savedReviews.filter((_, i) => i !== idx))
  }

  const handleUpdatePrompt = (idx: number, field: 'locale' | 'review', value: string) => {
    const updated = [...savedReviews]
    if (field === 'locale') {
      updated[idx].locale = value
    } else {
      updated[idx].review = value
    }
    setSavedReviews(updated)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!name.trim()) {
      setError('Business Name is required.')
      setActiveTab('general')
      return
    }

    if (!googleReviewUrl.trim()) {
      setError('Google Review URL (or Google Place ID) is required.')
      setActiveTab('review')
      return
    }

    setLoading(true)

    const payloadBody = {
      name: name.trim(),
      slug: slug.trim() || undefined,
      category: category || null,
      description: description.trim(),
      status,
      ...(canVerify ? { isVerified } : {}),
      email: email.trim() || undefined,
      phone: phone.trim() || undefined,
      website: website.trim() || undefined,
      googleReviewUrl: googleReviewUrl.trim(),
      address: {
        street: street.trim(),
        city: city.trim(),
        state: state.trim(),
        postalCode: postalCode.trim(),
        country: country.trim(),
      },
      settings: {
        primaryColor,
        showRatingStars,
        showDescription,
      },
      ...(isAdmin
        ? { savedReviews: savedReviews.filter((r) => r.review.trim().length > 0) }
        : {}),
    }

    try {
      const endpoint = initialData?.id
        ? `/api/businesses/${initialData.id}`
        : '/api/businesses'
      const method = initialData?.id ? 'PATCH' : 'POST'

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadBody),
      })

      const data = await res.json()

      if (!res.ok) {
        const errorMsg =
          data?.errors?.[0]?.message ||
          data?.message ||
          data?.error ||
          'Failed to save business profile.'
        throw new Error(errorMsg)
      }

      const savedDoc: BusinessFormData = {
        id: String(data.doc.id),
        name: data.doc.name,
        slug: data.doc.slug,
        category: serializeCategoryReference(data.doc.category),
        description: data.doc.description,
        status: data.doc.status,
        isVerified: data.doc.isVerified,
        email: data.doc.email,
        phone: data.doc.phone,
        website: data.doc.website,
        googleReviewUrl: data.doc.googleReviewUrl,
        address: data.doc.address,
        settings: data.doc.settings,
        savedReviews: data.doc.savedReviews,
        logo: data.doc.logo,
        logoUrl: typeof data.doc.logo === 'object' ? data.doc.logo?.url : undefined,
        banner: data.doc.banner,
        bannerUrl: typeof data.doc.banner === 'object' ? data.doc.banner?.url : undefined,
        updatedAt: data.doc.updatedAt,
      }

      onSaved(savedDoc)
      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'An unexpected error occurred.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-xl border border-border bg-background shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-8">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600 border border-indigo-100">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">
                {initialData?.id ? 'Edit Business Profile' : 'Add New Business Profile'}
              </h2>
              <p className="text-xs text-muted-foreground">
                Configure all public details, Google review destination, contact, and branding.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b bg-muted/20 px-6 gap-2 text-xs font-medium overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`flex items-center gap-1.5 py-3 border-b-2 px-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'general'
                ? 'border-indigo-600 text-indigo-600 font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>1. General Details</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('review')}
            className={`flex items-center gap-1.5 py-3 border-b-2 px-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'review'
                ? 'border-indigo-600 text-indigo-600 font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Palette className="h-3.5 w-3.5" />
            <span>2. Destination &amp; Branding</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('contact')}
            className={`flex items-center gap-1.5 py-3 border-b-2 px-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'contact'
                ? 'border-indigo-600 text-indigo-600 font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>3. Contact &amp; Location</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('prompts')}
              className={`flex items-center gap-1.5 py-3 border-b-2 px-2 transition whitespace-nowrap cursor-pointer ${
                activeTab === 'prompts'
                  ? 'border-indigo-600 text-indigo-600 font-semibold'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>4. Review Prompts</span>
            </button>
          )}
        </div>

        {/* Form Container */}
        <form onSubmit={handleSubmit}>
          <div className="p-6 max-h-[60vh] overflow-y-auto space-y-4">
            {/* Error Message */}
            {error && (
              <div className="flex items-start gap-2.5 rounded-lg border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <p>{error}</p>
              </div>
            )}

            {/* TAB 1: GENERAL DETAILS */}
            {activeTab === 'general' && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>Business Name *</span>
                      <span className="text-[10px] text-muted-foreground font-normal">
                        Required
                      </span>
                    </label>
                    <Input
                      type="text"
                      required
                      placeholder="e.g. Pine &amp; Oak Dental"
                      value={name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">
                      Category / Industry
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                    >
                      <option value="">Select a category</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Review Page Slug *</span>
                    <span className="text-[10px] text-muted-foreground font-normal">
                      Public URL
                    </span>
                  </label>
                  <div className="flex items-center rounded-md border border-input bg-muted/30 px-3">
                    <span className="text-xs text-muted-foreground font-mono">{getPublicDisplayHost()}/</span>
                    <input
                      type="text"
                      required
                      placeholder="pine-and-oak"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      className="w-full bg-transparent py-2 pl-1 text-xs font-mono text-foreground focus:outline-none"
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    This is the unique URL where your customers submit their reviews.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Business Description &amp; Tagline
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Brief description of what your business offers..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-md border border-input bg-background p-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Account Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    <option value="active">Active (Review page is publicly accessible)</option>
                    <option value="inactive">Inactive (Temporarily unpublished)</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>

                {/* Verification Status */}
                <div className="rounded-lg border border-border/60 bg-muted/20 p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        Verification Status
                        {isVerified ? (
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
                      </span>
                      <p className="text-[11px] text-muted-foreground">
                        {canVerify
                          ? 'Admin verification: only verified businesses are displayed on public pages.'
                          : 'Verification can only be done by admin. Only verified businesses appear publicly.'}
                      </p>
                    </div>

                    {canVerify && (
                      <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-4">
                        <input
                          type="checkbox"
                          checked={isVerified}
                          onChange={(e) => setIsVerified(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-muted peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                      </label>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: REVIEW DESTINATION & BRANDING */}
            {activeTab === 'review' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Google Review Destination URL *</span>
                    <span className="text-[10px] text-muted-foreground font-normal">Required</span>
                  </label>
                  <Input
                    type="text"
                    required
                    placeholder="https://g.page/r/your-place-id/review or Google Place ID"
                    value={googleReviewUrl}
                    onChange={(e) => setGoogleReviewUrl(e.target.value)}
                    className="text-xs font-mono"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Direct Google Place review link or Place ID. Customers are redirected here when
                    clicking &quot;Continue to Google Reviews&quot;.
                  </p>
                </div>

                <div className="rounded-lg border bg-muted/15 p-4 space-y-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Palette className="h-3.5 w-3.5 text-indigo-600" />
                    Review Page Custom Branding
                  </h4>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">
                      Primary Accent Color
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        className="h-8 w-10 cursor-pointer rounded border border-border bg-transparent p-0.5"
                      />
                      <Input
                        type="text"
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        placeholder="#1a73e8"
                        className="w-32 text-xs font-mono uppercase"
                      />
                      <div
                        className="h-8 flex-1 rounded-md border flex items-center justify-center text-[11px] text-white font-medium shadow-2xs"
                        style={{ backgroundColor: primaryColor }}
                      >
                        Accent Preview
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showRatingStars}
                        onChange={(e) => setShowRatingStars(e.target.checked)}
                        className="h-4 w-4 rounded border-border text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="text-xs font-medium text-foreground">
                        Show Interactive Rating Stars on Review Page
                      </span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showDescription}
                        onChange={(e) => setShowDescription(e.target.checked)}
                        className="h-4 w-4 rounded border-border text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="text-xs font-medium text-foreground">
                        Show Business Description on Public Review Page
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: CONTACT & LOCATION */}
            {activeTab === 'contact' && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Contact Email</label>
                    <Input
                      type="email"
                      placeholder="info@business.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">
                      Phone / WhatsApp
                    </label>
                    <Input
                      type="text"
                      placeholder="+1 (555) 000-0000"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Website URL</label>
                    <Input
                      type="url"
                      placeholder="https://business.com"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      className="text-xs"
                    />
                  </div>
                </div>

                <div className="rounded-lg border bg-muted/15 p-4 space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-indigo-600" />
                    Physical Business Address
                  </h4>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Street Address</label>
                    <Input
                      type="text"
                      placeholder="123 Market Street, Suite 400"
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      className="text-xs"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">City</label>
                      <Input
                        type="text"
                        placeholder="San Francisco"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="text-xs"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        State / Province
                      </label>
                      <Input
                        type="text"
                        placeholder="CA"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        Postal / ZIP Code
                      </label>
                      <Input
                        type="text"
                        placeholder="94103"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        className="text-xs"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">Country</label>
                      <Input
                        type="text"
                        placeholder="United States"
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: REVIEW PROMPTS (Admin only) */}
            {isAdmin && activeTab === 'prompts' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-semibold text-foreground">
                      Pre-written Review Starters / Templates
                    </h4>
                    <p className="text-[11px] text-muted-foreground">
                      Suggest sample feedback to help customers write authentic reviews quickly.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddPrompt}
                    className="text-xs h-7 gap-1"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add Review</span>
                  </Button>
                </div>

                <div className="space-y-3">
                  {savedReviews.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2 rounded-lg border bg-muted/20 p-3"
                    >
                      <div className="w-24 shrink-0">
                        <select
                          value={item.locale}
                          onChange={(e) => handleUpdatePrompt(idx, 'locale', e.target.value)}
                          className="w-full rounded border border-input bg-background p-1.5 text-xs text-foreground focus:outline-none"
                        >
                          <option value="en">English</option>
                          <option value="hi">Hindi</option>
                        </select>
                      </div>

                      <div className="flex-1">
                        <textarea
                          rows={2}
                          value={item.review}
                          onChange={(e) => handleUpdatePrompt(idx, 'review', e.target.value)}
                          placeholder="e.g. Prompt text..."
                          className="w-full rounded border border-input bg-background p-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemovePrompt(idx)}
                        disabled={savedReviews.length === 1}
                        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive transition disabled:opacity-30 cursor-pointer"
                        title="Remove prompt"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Modal Footer Actions */}
          <div className="flex items-center justify-between border-t bg-muted/20 px-6 py-4">
            <div className="text-[11px] text-muted-foreground">
              {activeTab === 'general' && 'Step 1 of 4: Basic Details'}
              {activeTab === 'review' && 'Step 2 of 4: Review Destination'}
              {activeTab === 'contact' && 'Step 3 of 4: Contact & Location'}
              {activeTab === 'prompts' && 'Step 4 of 4: Review Prompts'}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
                className="text-xs"
              >
                Cancel
              </Button>

              {activeTab !== 'prompts' ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    if (activeTab === 'general') setActiveTab('review')
                    else if (activeTab === 'review') setActiveTab('contact')
                    else if (activeTab === 'contact') setActiveTab('prompts')
                  }}
                  className="bg-neutral-800 text-white hover:bg-neutral-900 text-xs"
                >
                  Next Tab
                </Button>
              ) : null}

              <Button
                type="submit"
                size="sm"
                disabled={loading}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-4"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Saving...
                  </>
                ) : initialData?.id ? (
                  'Save All Changes'
                ) : (
                  'Create Business Profile'
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
