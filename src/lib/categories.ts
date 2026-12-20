export interface DefaultCategoryDefinition {
  name: string
  slug: string
  order: number
  legacyValues?: readonly string[]
}

export interface CategoryOption {
  id: string
  name: string
  slug: string
}

export type CategoryReference =
  | string
  | {
      id?: string | number | null
      name?: string | null
      slug?: string | null
    }
  | null
  | undefined

export const DEFAULT_BUSINESS_CATEGORIES: readonly DefaultCategoryDefinition[] = [
  {
    name: 'Healthcare & Medical',
    slug: 'healthcare-medical',
    order: 1,
    legacyValues: ['healthcare'],
  },
  {
    name: 'Education & Training',
    slug: 'education-training',
    order: 2,
    legacyValues: ['education'],
  },
  {
    name: 'Restaurants & Food',
    slug: 'restaurants-food',
    order: 3,
    legacyValues: ['restaurant'],
  },
  {
    name: 'Hotels & Accommodation',
    slug: 'hotels-accommodation',
    order: 4,
  },
  {
    name: 'Shopping & Retail',
    slug: 'shopping-retail',
    order: 5,
    legacyValues: ['retail'],
  },
  {
    name: 'Automobile & Transport',
    slug: 'automobile-transport',
    order: 6,
  },
  {
    name: 'Real Estate & Property',
    slug: 'real-estate-property',
    order: 7,
  },
  {
    name: 'Construction & Contractors',
    slug: 'construction-contractors',
    order: 8,
  },
  {
    name: 'Beauty & Personal Care',
    slug: 'beauty-personal-care',
    order: 9,
  },
  {
    name: 'Fitness & Sports',
    slug: 'fitness-sports',
    order: 10,
  },
  {
    name: 'Professional Services',
    slug: 'professional-services',
    order: 11,
    legacyValues: ['professional-services'],
  },
  {
    name: 'Financial Services',
    slug: 'financial-services',
    order: 12,
  },
  {
    name: 'IT & Technology',
    slug: 'it-technology',
    order: 13,
    legacyValues: ['technology'],
  },
  {
    name: 'Manufacturing & Industrial',
    slug: 'manufacturing-industrial',
    order: 14,
  },
  {
    name: 'Home Services',
    slug: 'home-services',
    order: 15,
  },
  {
    name: 'Travel & Tourism',
    slug: 'travel-tourism',
    order: 16,
  },
  {
    name: 'Entertainment & Events',
    slug: 'entertainment-events',
    order: 17,
  },
  {
    name: 'Agriculture & Farming',
    slug: 'agriculture-farming',
    order: 18,
  },
  {
    name: 'Religious & Community Services',
    slug: 'religious-community-services',
    order: 19,
  },
  {
    name: 'Government & Public Services',
    slug: 'government-public-services',
    order: 20,
  },
  {
    name: 'Logistics & Warehousing',
    slug: 'logistics-warehousing',
    order: 21,
  },
  {
    name: 'Wholesale & Distribution',
    slug: 'wholesale-distribution',
    order: 22,
  },
  {
    name: 'Repair & Maintenance',
    slug: 'repair-maintenance',
    order: 23,
  },
  {
    name: 'Pet & Animal Services',
    slug: 'pet-animal-services',
    order: 24,
  },
  {
    name: 'Other Local Services',
    slug: 'other-local-services',
    order: 25,
    legacyValues: ['other'],
  },
] as const

const LEGACY_VALUE_TO_SLUG = new Map<string, string>()
for (const cat of DEFAULT_BUSINESS_CATEGORIES) {
  LEGACY_VALUE_TO_SLUG.set(cat.slug.toLowerCase(), cat.slug)
  LEGACY_VALUE_TO_SLUG.set(cat.name.toLowerCase(), cat.slug)
  if (cat.legacyValues) {
    for (const legacy of cat.legacyValues) {
      LEGACY_VALUE_TO_SLUG.set(legacy.toLowerCase(), cat.slug)
    }
  }
}

export function slugifyCategoryName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
}

export function resolveLegacyCategorySlug(rawValue: string): string | undefined {
  const normalized = rawValue.trim().toLowerCase()
  if (!normalized) return undefined
  return LEGACY_VALUE_TO_SLUG.get(normalized)
}

export function formatCategoryDisplayName(rawValue: string): string {
  const trimmed = rawValue.trim()
  if (!trimmed) return 'Other Local Services'
  if (/^[a-z0-9-]+$/.test(trimmed)) {
    return trimmed
      .split('-')
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ')
  }
  return trimmed
}

export function getCategoryId(category: CategoryReference): string {
  if (!category) return ''
  if (typeof category === 'string') return category
  if (typeof category === 'object' && category.id !== undefined && category.id !== null) {
    return String(category.id)
  }
  return ''
}

export function getCategoryLabel(category: CategoryReference): string {
  if (!category) return ''
  if (typeof category === 'object') {
    if (category.name) return category.name
    if (category.slug) return formatCategoryDisplayName(category.slug)
    return ''
  }
  return formatCategoryDisplayName(category)
}

export function toCategoryOption(category: unknown): CategoryOption | null {
  if (!category || typeof category !== 'object') return null
  const c = category as { id?: string | number; name?: string | null; slug?: string | null }
  if (c.id === undefined || c.id === null || !c.name) return null
  return {
    id: String(c.id),
    name: c.name,
    slug: c.slug || slugifyCategoryName(c.name),
  }
}

export function serializeCategoryReference(
  category: CategoryReference,
): CategoryOption | string | undefined {
  if (!category) return undefined
  if (typeof category === 'string') return category
  const opt = toCategoryOption(category)
  if (opt) return opt
  const id = getCategoryId(category)
  return id || undefined
}
