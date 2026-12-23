import { cookies as getCookies } from 'next/headers.js'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { getContactSettings } from '@/lib/contact'
import type { PublicBusinessData, SupportContactData } from '@/components/public-review/PublicReviewView'
import { getCategoryLabel } from '@/lib/categories'
import { isStaffUser } from '@/lib/roles'

/**
 * Fetches a business by slug and maps it into PublicBusinessData along with
 * non-repeating session prompt index and verification/ownership metadata.
 */
export async function getPublicBusinessPageData(slug: string, currentUser?: { id: string; role?: string } | null) {
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })

  let businessDoc: any = null
  try {
    const res = await payload.find({
      collection: 'businesses',
      where: {
        slug: { equals: slug },
      },
      depth: 1,
      limit: 1,
      overrideAccess: true,
    })
    businessDoc = res.docs[0] || null
  } catch (err) {
    console.error('Error fetching business by slug:', err)
  }

  if (!businessDoc) {
    return null
  }

  const isVerified = Boolean(businessDoc.isVerified)
  const isOwner = Boolean(
    currentUser &&
      (typeof businessDoc.owner === 'object' && businessDoc.owner !== null
        ? String((businessDoc.owner as { id: string }).id) === String(currentUser.id)
        : String(businessDoc.owner) === String(currentUser.id)),
  )
  const isStaff = isStaffUser(currentUser)
  const canPreview = Boolean(isOwner || isStaff)

  let logoUrl: string | undefined
  if (businessDoc.logo && typeof businessDoc.logo === 'object' && 'url' in businessDoc.logo) {
    logoUrl = (businessDoc.logo as { url?: string }).url || undefined
  }

  let bannerUrl: string | undefined
  if (businessDoc.banner && typeof businessDoc.banner === 'object' && 'url' in businessDoc.banner) {
    bannerUrl = (businessDoc.banner as { url?: string }).url || undefined
  }

  const businessData: PublicBusinessData = {
    id: String(businessDoc.id),
    name: businessDoc.name,
    slug: businessDoc.slug,
    isVerified,
    category: getCategoryLabel(businessDoc.category) || undefined,
    description: businessDoc.description || undefined,
    status: businessDoc.status || 'active',
    email: businessDoc.email || undefined,
    phone: businessDoc.phone || undefined,
    website: businessDoc.website || undefined,
    address: businessDoc.address || undefined,
    googleReviewUrl: businessDoc.googleReviewUrl,
    settings: businessDoc.settings || undefined,
    savedReviews: businessDoc.savedReviews || undefined,
    logoUrl,
    bannerUrl,
  }

  // Saved reviews random selection per session without repetition
  const allSavedReviews: Array<{ locale: string; review: string; id?: string | null }> =
    businessDoc.savedReviews || []
  const availableLocales = Array.from(new Set(allSavedReviews.map((r) => r.locale).filter(Boolean)))
  const defaultLocale = availableLocales.length > 0 ? availableLocales[0] : 'en'
  const filteredPrompts = allSavedReviews.filter((r) =>
    availableLocales.length > 0 ? r.locale === defaultLocale : true,
  )

  let initialPromptIndex = 0
  if (filteredPrompts.length > 0) {
    let seenIdentifiers: string[] = []
    try {
      const cookieStore = await getCookies()
      const sessionCookieKey = `rn_seen_prompts_${businessDoc.id}_${defaultLocale}`
      const storedCookie = cookieStore.get(sessionCookieKey)?.value
      if (storedCookie) {
        seenIdentifiers = JSON.parse(decodeURIComponent(storedCookie))
      }
    } catch {
      // ignore cookie read errors in restricted contexts
    }

    const unseenPrompts = filteredPrompts
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => !seenIdentifiers.includes(item.id || item.review))

    if (unseenPrompts.length > 0) {
      const randomCandidate = unseenPrompts[Math.floor(Math.random() * unseenPrompts.length)]
      initialPromptIndex = randomCandidate.index
    } else {
      initialPromptIndex = Math.floor(Math.random() * filteredPrompts.length)
    }
  }

  let supportContact: SupportContactData | undefined
  if (allSavedReviews.length === 0) {
    const contactSettings = await getContactSettings()
    if (contactSettings) {
      supportContact = {
        email: contactSettings.email,
        phone: contactSettings.phone,
        whatsapp: contactSettings.whatsapp,
        whatsappOrderNumber: contactSettings.whatsappOrderNumber,
      }
    }
  }

  return {
    businessDoc,
    businessData,
    isVerified,
    canPreview,
    initialPromptIndex,
    supportContact,
  }
}
