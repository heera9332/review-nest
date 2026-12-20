import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-mongodb'
import {
  DEFAULT_BUSINESS_CATEGORIES,
  formatCategoryDisplayName,
  resolveLegacyCategorySlug,
  slugifyCategoryName,
} from '../lib/categories'

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export async function up({ payload, session }: MigrateUpArgs): Promise<void> {
  const db = payload.db.connection?.db
  const ObjectId = payload.db.connection?.base?.Types?.ObjectId

  if (!db || !ObjectId) {
    throw new Error('MongoDB database connection is not available for migration.')
  }

  const opts = session ? { session } : undefined
  const categoriesCol = db.collection('categories')
  const businessesCol = db.collection('businesses')
  const now = new Date()

  let seededCount = 0
  let existingCount = 0

  // 1. Seed all default categories idempotently (never overwrite existing customized records)
  for (const def of DEFAULT_BUSINESS_CATEGORIES) {
    const existing = await categoriesCol.findOne(
      {
        $or: [
          { slug: def.slug },
          { name: { $regex: `^${escapeRegex(def.name)}$`, $options: 'i' } },
        ],
      },
      opts,
    )

    if (existing) {
      existingCount += 1
      const patch: Record<string, unknown> = {}
      if (!existing.slug) patch.slug = def.slug
      if (typeof existing.order !== 'number') patch.order = def.order
      if (typeof existing.generateSlug !== 'boolean') patch.generateSlug = false

      if (Object.keys(patch).length > 0) {
        patch.updatedAt = now
        await categoriesCol.updateOne({ _id: existing._id }, { $set: patch }, opts)
      }
      continue
    }

    await categoriesCol.insertOne(
      {
        name: def.name,
        slug: def.slug,
        generateSlug: false,
        order: def.order,
        createdAt: now,
        updatedAt: now,
      },
      opts,
    )
    seededCount += 1
  }

  // 2. Build lookup maps from all categories currently in the database
  const allCategories = await categoriesCol.find({}, opts).toArray()
  const idMap = new Map<string, typeof ObjectId.prototype>()
  const slugToId = new Map<string, typeof ObjectId.prototype>()
  const nameToId = new Map<string, typeof ObjectId.prototype>()
  let nextOrder = DEFAULT_BUSINESS_CATEGORIES.length + 1

  for (const cat of allCategories) {
    idMap.set(String(cat._id), cat._id)
    if (typeof cat.slug === 'string' && cat.slug.trim()) {
      slugToId.set(cat.slug.trim().toLowerCase(), cat._id)
    }
    if (typeof cat.name === 'string' && cat.name.trim()) {
      nameToId.set(cat.name.trim().toLowerCase(), cat._id)
    }
    if (typeof cat.order === 'number' && cat.order >= nextOrder) {
      nextOrder = cat.order + 1
    }
  }

  const getUniqueSlug = (base: string): string => {
    const cleanBase = base || 'category'
    if (!slugToId.has(cleanBase)) return cleanBase
    let i = 2
    while (slugToId.has(`${cleanBase}-${i}`)) {
      i += 1
    }
    return `${cleanBase}-${i}`
  }

  // 3. Migrate existing businesses whose `category` is stored as a string
  const stringCategoryBusinesses = await businessesCol
    .find({ category: { $type: 'string' } }, opts)
    .toArray()

  let migratedCount = 0
  let customCategoriesCreated = 0
  let unsetEmptyCount = 0

  for (const business of stringCategoryBusinesses) {
    const rawVal = typeof business.category === 'string' ? business.category.trim() : ''

    if (!rawVal) {
      await businessesCol.updateOne({ _id: business._id }, { $unset: { category: '' } }, opts)
      unsetEmptyCount += 1
      continue
    }

    // Already stores a valid category ObjectId string
    if (ObjectId.isValid(rawVal) && idMap.has(rawVal)) {
      await businessesCol.updateOne(
        { _id: business._id },
        { $set: { category: idMap.get(rawVal) } },
        opts,
      )
      migratedCount += 1
      continue
    }

    const lower = rawVal.toLowerCase()
    const mappedLegacySlug = resolveLegacyCategorySlug(rawVal)
    const slugCandidate = slugifyCategoryName(rawVal)

    let targetId =
      (mappedLegacySlug ? slugToId.get(mappedLegacySlug) : undefined) ||
      slugToId.get(lower) ||
      slugToId.get(slugCandidate) ||
      nameToId.get(lower)

    // Preserve any unexpected custom category already saved in the database
    if (!targetId) {
      const displayName = formatCategoryDisplayName(rawVal)
      const uniqueSlug = getUniqueSlug(slugCandidate)
      const insertRes = await categoriesCol.insertOne(
        {
          name: displayName,
          slug: uniqueSlug,
          generateSlug: false,
          order: nextOrder++,
          createdAt: now,
          updatedAt: now,
        },
        opts,
      )
      targetId = insertRes.insertedId
      idMap.set(String(targetId), targetId)
      slugToId.set(uniqueSlug, targetId)
      nameToId.set(displayName.toLowerCase(), targetId)
      nameToId.set(lower, targetId)
      customCategoriesCreated += 1
    }

    await businessesCol.updateOne(
      { _id: business._id },
      {
        $set: {
          category: targetId,
          legacyCategory: rawVal,
        },
      },
      opts,
    )
    migratedCount += 1
  }

  payload.logger.info(
    `[Migration] Categories synced (seeded: ${seededCount}, existing: ${existingCount}, custom created: ${customCategoriesCreated}). Businesses migrated: ${migratedCount}, empty unset: ${unsetEmptyCount}.`,
  )
}

export async function down({ payload, session }: MigrateDownArgs): Promise<void> {
  const db = payload.db.connection?.db
  if (!db) {
    throw new Error('MongoDB database connection is not available for migration rollback.')
  }

  const opts = session ? { session } : undefined
  const businessesCol = db.collection('businesses')

  // Restore exact original category strings saved during `up()`
  const migratedBusinesses = await businessesCol
    .find({ legacyCategory: { $type: 'string' } }, opts)
    .toArray()

  let restoredCount = 0
  for (const business of migratedBusinesses) {
    await businessesCol.updateOne(
      { _id: business._id },
      {
        $set: { category: business.legacyCategory },
        $unset: { legacyCategory: '' },
      },
      opts,
    )
    restoredCount += 1
  }

  payload.logger.info(
    `[Migration Down] Restored legacy string category on ${restoredCount} businesses. Categories collection records were kept to avoid data loss.`,
  )
}
