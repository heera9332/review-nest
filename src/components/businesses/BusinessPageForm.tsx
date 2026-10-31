'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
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
  Check,
  Eye,
  Store,
  Phone,
  Mail,
  Upload,
  Image as ImageIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import type { BusinessFormData } from './BusinessFormModal'
import { getPublicDisplayHost, getPublicBusinessUrl } from '@/lib/site-url'

export interface BusinessPageFormProps {
  initialData?: BusinessFormData | null
  isEditing?: boolean
  isAdmin?: boolean
}

const CATEGORIES = [
  { label: 'Restaurant & Food', value: 'restaurant' },
  { label: 'Retail & Shopping', value: 'retail' },
  { label: 'Professional Services', value: 'professional-services' },
  { label: 'Healthcare & Wellness', value: 'healthcare' },
  { label: 'Education & Training', value: 'education' },
  { label: 'Technology & SaaS', value: 'technology' },
  { label: 'Other', value: 'other' },
]

export function BusinessPageForm({
  initialData,
  isEditing = false,
  isAdmin = false,
}: BusinessPageFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // 1. General Info
  const [name, setName] = useState(initialData?.name || '')
  const [slug, setSlug] = useState(initialData?.slug || '')
  const [category, setCategory] = useState(initialData?.category || 'other')
  const [description, setDescription] = useState(initialData?.description || '')
  const [status, setStatus] = useState(initialData?.status || 'active')
  const [isVerified, setIsVerified] = useState(Boolean(initialData?.isVerified))

  // 2. Review Destination & Custom Branding
  const [googleReviewUrl, setGoogleReviewUrl] = useState(initialData?.googleReviewUrl || '')
  const [primaryColor, setPrimaryColor] = useState(initialData?.settings?.primaryColor || '#1a73e8')
  const [showRatingStars, setShowRatingStars] = useState(
    initialData?.settings?.showRatingStars ?? true,
  )
  const [showDescription, setShowDescription] = useState(
    initialData?.settings?.showDescription ?? true,
  )

  // 3. Contact & Address
  const [email, setEmail] = useState(initialData?.email || '')
  const [phone, setPhone] = useState(initialData?.phone || '')
  const [website, setWebsite] = useState(initialData?.website || '')
  const [street, setStreet] = useState(initialData?.address?.street || '')
  const [city, setCity] = useState(initialData?.address?.city || '')
  const [state, setState] = useState(initialData?.address?.state || '')
  const [postalCode, setPostalCode] = useState(initialData?.address?.postalCode || '')
  const [country, setCountry] = useState(initialData?.address?.country || '')

  // 4. Media Upload States: Logo & Banner
  const [logoId, setLogoId] = useState<string | null>(
    typeof initialData?.logo === 'string'
      ? initialData.logo
      : (initialData?.logo as { id: string })?.id || null,
  )
  const [logoUrl, setLogoUrl] = useState<string | null>(initialData?.logoUrl || null)
  const [logoUploading, setLogoUploading] = useState(false)

  const [bannerId, setBannerId] = useState<string | null>(
    typeof initialData?.banner === 'string'
      ? initialData.banner
      : (initialData?.banner as { id: string })?.id || null,
  )
  const [bannerUrl, setBannerUrl] = useState<string | null>(initialData?.bannerUrl || null)
  const [bannerUploading, setBannerUploading] = useState(false)

  // 5. Saved Reviews
  const [savedReviews, setSavedReviews] = useState<Array<{ locale: 'en' | 'hi'; review: string }>>(
    Array.isArray(initialData?.savedReviews) && initialData.savedReviews.length > 0
      ? initialData.savedReviews.map((r) => ({ locale: r.locale, review: r.review }))
      : [
          {
            locale: 'en',
            review: 'Great service, friendly staff, and very professional experience!',
          },
        ],
  )

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    type: 'logo' | 'banner',
  ) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (type === 'logo') setLogoUploading(true)
    else setBannerUploading(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('alt', file.name)

      const res = await fetch('/api/media', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()

      if (!res.ok) {
        const errorMsg =
          data?.errors?.[0]?.message || data?.message || data?.error || `Failed to upload ${type}.`
        throw new Error(errorMsg)
      }

      if (type === 'logo') {
        setLogoId(data.doc.id)
        setLogoUrl(data.doc.url)
      } else {
        setBannerId(data.doc.id)
        setBannerUrl(data.doc.url)
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : `Failed to upload ${type}.`
      setError(msg)
    } finally {
      if (type === 'logo') setLogoUploading(false)
      else setBannerUploading(false)
      e.target.value = ''
    }
  }

  const handleRemoveMedia = (type: 'logo' | 'banner') => {
    if (type === 'logo') {
      setLogoId(null)
      setLogoUrl(null)
    } else {
      setBannerId(null)
      setBannerUrl(null)
    }
  }

  const handleNameChange = (val: string) => {
    setName(val)
    if (!isEditing && !initialData) {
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
      updated[idx].locale = value as 'en' | 'hi'
    } else {
      updated[idx].review = value
    }
    setSavedReviews(updated)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (!name.trim()) {
      setError('Business Name is required.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    if (!googleReviewUrl.trim()) {
      setError('Google Review Destination URL (or Place ID) is required.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    setLoading(true)

    const payloadBody = {
      name: name.trim(),
      slug: slug.trim() || undefined,
      category,
      description: description.trim(),
      status,
      ...(isAdmin ? { isVerified } : {}),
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
      savedReviews: savedReviews.filter((r) => r.review.trim().length > 0),
      logo: logoId || null,
      banner: bannerId || null,
    }

    try {
      const endpoint =
        isEditing && initialData?.id ? `/api/businesses/${initialData.id}` : '/api/businesses'
      const method = isEditing && initialData?.id ? 'PATCH' : 'POST'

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

      setSuccess(
        isEditing
          ? 'Business profile updated successfully!'
          : 'New business review page created successfully!',
      )

      setTimeout(() => {
        router.push('/dashboard/businesses')
        router.refresh()
      }, 1000)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'An unexpected error occurred.'
      setError(msg)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full space-y-6">
      {/* Top Navigation & Actions Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-5">
        <div className="space-y-1">
          <Link
            href="/dashboard/businesses"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition mb-1 font-medium"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Businesses</span>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {isEditing
              ? `Edit ${initialData?.name || 'Business'}`
              : 'Create New Business Review Page'}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Configure all business information, review redirection destination, contact details, and
            branding.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.push('/dashboard/businesses')}
            disabled={loading}
            className="flex-1 sm:flex-initial text-xs"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSubmit}
            disabled={loading}
            className="flex-1 sm:flex-initial bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-4"
          >
            {loading ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                {isEditing ? 'Saving...' : 'Creating...'}
              </>
            ) : isEditing ? (
              'Save Changes'
            ) : (
              'Create Business Page'
            )}
          </Button>
        </div>
      </div>

      {/* Status Notifications */}
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Unable to save business</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-emerald-900">Success</p>
            <p className="mt-0.5">{success} Redirecting to businesses list...</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12">
        {/* Left Column (8 cols): Main Form Cards */}
        <div className="space-y-6 lg:col-span-8">
          {/* CARD 1: General Business Details */}
          <Card className="border-border/80 shadow-xs">
            <CardHeader className="border-b bg-muted/10 pb-4">
              <div className="flex items-center gap-2">
                <div className="rounded-md bg-indigo-50 p-1.5 text-indigo-600 border border-indigo-100">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-sm font-semibold text-foreground">
                    1. General Business Details
                  </CardTitle>
                  <CardDescription className="text-xs text-muted-foreground">
                    Set up your business name, category, and customized public URL.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Business Name *</span>
                    <span className="text-[10px] text-muted-foreground font-normal">Required</span>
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
                    {CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Review Page URL Slug *</span>
                  <span className="text-[10px] text-muted-foreground font-normal">Public Link</span>
                </label>
                <div className="flex items-center rounded-md border border-input bg-muted/30 px-3 min-w-0">
                  <span className="text-xs text-muted-foreground font-mono shrink-0 select-none">
                    {getPublicDisplayHost()}/
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="pine-and-oak"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    className="min-w-0 flex-1 bg-transparent py-2 pl-1 text-xs font-mono text-foreground focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  The link your customers visit to write reviews or scan via QR code.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Description &amp; Tagline
                </label>
                <textarea
                  rows={3}
                  placeholder="Tell customers about your business, values, and services..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-md border border-input bg-background p-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <option value="active">Active (Page is public and accepts reviews)</option>
                  <option value="inactive">Inactive (Temporarily unpublished)</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>

              {/* Verification Section */}
              <div className="rounded-lg border border-border/60 bg-muted/20 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      Business Verification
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
                      {isAdmin
                        ? 'Admin control: Toggle verification to make this business page visible to the public.'
                        : 'Verification can only be done by admin. Only verified businesses are displayed on public pages.'}
                    </p>
                  </div>

                  {isAdmin && (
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
            </CardContent>
          </Card>

          {/* CARD 2: Visual Media & Branding (Logo, Banner & Colors) */}
          <Card className="border-border/80 shadow-xs">
            <CardHeader className="border-b bg-muted/10 pb-4">
              <div className="flex items-center gap-2">
                <div className="rounded-md bg-indigo-50 p-1.5 text-indigo-600 border border-indigo-100">
                  <Palette className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-sm font-semibold text-foreground">
                    2. Visual Branding, Logo &amp; Banner
                  </CardTitle>
                  <CardDescription className="text-xs text-muted-foreground">
                    Upload your official business logo and cover banner image.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-5 pt-5">
              {/* Media Upload Grid: Logo & Banner */}
              <div className="grid gap-6 sm:grid-cols-2">
                {/* LOGO UPLOAD */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Business Logo</span>
                    <span className="text-[10px] text-muted-foreground font-normal">
                      1:1 Square
                    </span>
                  </label>

                  <div className="flex items-center gap-4 rounded-lg border border-dashed bg-muted/20 p-4">
                    {/* Thumbnail / Avatar */}
                    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border bg-background overflow-hidden shadow-2xs">
                      {logoUrl ? (
                        <img
                          src={logoUrl}
                          alt="Logo preview"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div
                          className="flex h-full w-full items-center justify-center font-bold text-white text-base"
                          style={{ backgroundColor: primaryColor }}
                        >
                          {name ? name.slice(0, 2).toUpperCase() : 'RN'}
                        </div>
                      )}
                      {logoUploading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white">
                          <Loader2 className="h-4 w-4 animate-spin" />
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer transition shadow-2xs">
                          <Upload className="h-3 w-3 text-muted-foreground" />
                          <span>{logoUrl ? 'Change Logo' : 'Upload Logo'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleFileUpload(e, 'logo')}
                            disabled={logoUploading}
                            className="sr-only"
                          />
                        </label>
                        {logoUrl && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMedia('logo')}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive transition cursor-pointer"
                            title="Remove logo"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="text-[10px] text-muted-foreground">
                        PNG, JPG, SVG, WebP up to 10MB.
                      </p>
                    </div>
                  </div>
                </div>

                {/* BANNER UPLOAD */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Cover Banner</span>
                    <span className="text-[10px] text-muted-foreground font-normal">
                      Header Cover
                    </span>
                  </label>

                  <div className="relative rounded-lg border border-dashed bg-muted/20 p-3 flex flex-col justify-between min-h-[96px] overflow-hidden">
                    {bannerUrl ? (
                      <div className="relative h-16 w-full rounded-md overflow-hidden mb-2 border">
                        <img
                          src={bannerUrl}
                          alt="Banner preview"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveMedia('banner')}
                          className="absolute right-1.5 top-1.5 rounded-md bg-black/60 p-1 text-white hover:bg-destructive transition cursor-pointer"
                          title="Remove banner"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 py-1 text-muted-foreground text-xs">
                        <ImageIcon className="h-5 w-5 text-muted-foreground/60" />
                        <span className="text-[11px]">No cover banner uploaded</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1">
                      <label className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer transition shadow-2xs">
                        <Upload className="h-3 w-3 text-muted-foreground" />
                        <span>{bannerUrl ? 'Change Banner' : 'Upload Banner'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleFileUpload(e, 'banner')}
                          disabled={bannerUploading}
                          className="sr-only"
                        />
                      </label>
                      <span className="text-[10px] text-muted-foreground">
                        Wide banner (e.g. 1200x400)
                      </span>
                    </div>

                    {bannerUploading && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white rounded-lg">
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        <span className="text-xs">Uploading banner...</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <Separator />

              {/* Google Review Destination URL */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Google Review Destination URL (or Place ID) *</span>
                  <span className="text-[10px] text-muted-foreground font-normal">Required</span>
                </label>
                <Input
                  type="text"
                  required
                  placeholder="https://g.page/r/YOUR_ID/review or Place ID"
                  value={googleReviewUrl}
                  onChange={(e) => setGoogleReviewUrl(e.target.value)}
                  className="text-xs font-mono"
                />
                <p className="text-[11px] text-muted-foreground">
                  Customers are redirected to this link when they click &quot;Continue to Google
                  Reviews&quot;.
                </p>
              </div>

              <div className="rounded-lg border bg-muted/15 p-4 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Primary Brand Color
                  </label>
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
                    <div className="flex items-center gap-2.5">
                      <input
                        type="color"
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        className="h-9 w-12 cursor-pointer rounded border border-border bg-transparent p-0.5 shrink-0"
                      />
                      <Input
                        type="text"
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        placeholder="#1a73e8"
                        className="w-28 sm:w-32 text-xs font-mono uppercase"
                      />
                    </div>
                    <div
                      className="h-9 w-full sm:flex-1 rounded-md border flex items-center justify-center text-xs text-white font-medium shadow-2xs"
                      style={{ backgroundColor: primaryColor }}
                    >
                      Brand Button Preview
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
                      Show Interactive Rating Stars (1-5 stars) on Public Review Page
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
            </CardContent>
          </Card>

          {/* CARD 3: Contact Details & Physical Location */}
          <Card className="border-border/80 shadow-xs">
            <CardHeader className="border-b bg-muted/10 pb-4">
              <div className="flex items-center gap-2">
                <div className="rounded-md bg-indigo-50 p-1.5 text-indigo-600 border border-indigo-100">
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-sm font-semibold text-foreground">
                    3. Contact Details &amp; Location
                  </CardTitle>
                  <CardDescription className="text-xs text-muted-foreground">
                    Display direct contact information on your public review page.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Contact Email</label>
                  <Input
                    type="email"
                    placeholder="contact@business.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Phone / WhatsApp</label>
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
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Physical Address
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
            </CardContent>
          </Card>

          {/* CARD 4: Review Prompts & Feedback Starters */}
          <Card className="border-border/80 shadow-xs">
            <CardHeader className="border-b bg-muted/10 pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="rounded-md bg-indigo-50 p-1.5 text-indigo-600 border border-indigo-100">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <CardTitle className="text-sm font-semibold text-foreground">
                      4. Review Prompts &amp; Starters
                    </CardTitle>
                    <CardDescription className="text-xs text-muted-foreground">
                      Provide sample feedback snippets to help customers write genuine reviews
                      easily.
                    </CardDescription>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddPrompt}
                  className="text-xs h-8 gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Review</span>
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-3 pt-5">
              {savedReviews.map((item, idx) => (
                <div
                  key={idx}
                  className="flex flex-col sm:flex-row items-stretch sm:items-start gap-2.5 rounded-lg border bg-muted/20 p-3 sm:p-3.5"
                >
                  <div className="w-full sm:w-28 shrink-0">
                    <select
                      value={item.locale}
                      onChange={(e) => handleUpdatePrompt(idx, 'locale', e.target.value)}
                      className="w-full rounded border border-input bg-background p-2 text-xs text-foreground focus:outline-none"
                    >
                      <option value="en">English (en)</option>
                      <option value="hi">Hindi (hi)</option>
                    </select>
                  </div>

                  <div className="flex-1 min-w-0">
                    <textarea
                      rows={2}
                      value={item.review}
                      onChange={(e) => handleUpdatePrompt(idx, 'review', e.target.value)}
                      placeholder="e.g. Prompt text..."
                      className="w-full rounded border border-input bg-background p-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                  </div>

                  <div className="flex justify-end sm:block shrink-0">
                    <button
                      type="button"
                      onClick={() => handleRemovePrompt(idx)}
                      disabled={savedReviews.length === 1}
                      className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive transition disabled:opacity-30 cursor-pointer"
                      title="Remove prompt"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right Column (4 cols): Live Preview & Tips */}
        <div className="space-y-6 lg:col-span-4">
          {/* Live Mockup Preview Card */}
          <Card className="sticky top-20 border-border/80 shadow-xs">
            <CardHeader className="pb-3 border-b bg-muted/10">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5 text-indigo-600" />
                  Live Review Page Preview
                </CardTitle>
                <span className="font-mono text-[10px] text-muted-foreground">
                  /{slug || 'my-business'}
                </span>
              </div>
            </CardHeader>

            <CardContent className="pt-4 space-y-4">
              {/* Mockup Preview Shell */}
              <div className="rounded-xl border bg-white overflow-hidden shadow-xs">
                {/* Banner in preview */}
                {bannerUrl ? (
                  <div
                    className="h-24 w-full bg-cover bg-center"
                    style={{ backgroundImage: `url(${bannerUrl})` }}
                  />
                ) : (
                  <div
                    className="h-16 w-full opacity-90"
                    style={{
                      background: `linear-gradient(135deg, ${primaryColor} 0%, #1e1b4b 100%)`,
                    }}
                  />
                )}

                <div className="p-4 pt-0 text-center">
                  {/* Header Avatar / Logo */}
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={name || 'Logo preview'}
                      className="mx-auto h-14 w-14 rounded-xl object-cover shadow-xs border-2 border-white -mt-7 relative z-10 bg-white"
                    />
                  ) : (
                    <div
                      className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl text-white font-bold text-base shadow-xs border-2 border-white -mt-7 relative z-10"
                      style={{ backgroundColor: primaryColor }}
                    >
                      {name ? name.slice(0, 2).toUpperCase() : 'RN'}
                    </div>
                  )}

                  <h3 className="mt-2.5 text-sm font-bold text-neutral-900">
                    {name || 'Your Business Name'}
                  </h3>
                  <span className="inline-block rounded bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-600 capitalize mt-1">
                    {category || 'General Business'}
                  </span>

                  {showDescription && (
                    <p className="mt-2 text-xs text-neutral-500 line-clamp-2">
                      {description || 'Customer satisfaction is our highest priority.'}
                    </p>
                  )}

                  {/* Rating Stars Mockup */}
                  {showRatingStars && (
                    <div className="my-3 flex items-center justify-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className="h-4 w-4 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                  )}

                  {/* Prompt Mockup */}
                  {savedReviews.length > 0 && savedReviews[0].review && (
                    <div className="my-3 rounded-md bg-neutral-50 p-2.5 text-left border border-neutral-100 text-[11px] text-neutral-600 italic">
                      &quot;{savedReviews[0].review}&quot;
                    </div>
                  )}

                  {/* CTA Button */}
                  <button
                    type="button"
                    className="mt-2 w-full rounded-lg py-2 text-xs font-semibold text-white shadow-xs transition"
                    style={{ backgroundColor: primaryColor }}
                  >
                    Continue to Google Reviews
                  </button>
                </div>
              </div>

              {/* URL Preview */}
              <div className="rounded-lg bg-muted/40 p-3 text-xs space-y-1.5 border">
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
                  Public Page Destination
                </span>
                <p className="font-mono text-[11px] text-foreground truncate">
                  {getPublicBusinessUrl(slug || 'my-business')}
                </p>
              </div>

              {/* Bottom Actions inside Preview */}
              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs py-2 h-9"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Saving...
                    </>
                  ) : isEditing ? (
                    'Save Changes'
                  ) : (
                    'Create Business Page'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  )
}
