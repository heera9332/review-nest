import React from 'react'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { PublicReviewView } from '@/components/public-review/PublicReviewView'
import { getPublicBusinessPageData } from '@/lib/public-business'

interface PageProps {
  params: Promise<{
    slug: string
  }>
}

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params

  try {
    const data = await getPublicBusinessPageData(slug)
    const business = data?.businessData
    if (!business || !data?.isVerified || (business.status && business.status !== 'active')) {
      return {
        title: 'Review Widget — ReviewNest',
      }
    }

    return {
      title: `Review ${business.name} — ReviewNest Widget`,
      robots: 'noindex, follow',
    }
  } catch {
    return {
      title: 'Review Widget — ReviewNest',
    }
  }
}

export default async function EmbedBusinessPage({ params }: PageProps) {
  const { slug } = await params
  const data = await getPublicBusinessPageData(slug)

  if (!data) {
    notFound()
  }

  const { businessDoc, businessData, initialPromptIndex, supportContact } = data

  if (businessDoc.status && businessDoc.status !== 'active') {
    return (
      <div className="flex h-full min-h-[300px] flex-col items-center justify-center p-4 text-center">
        <p className="text-xs text-neutral-500">This review widget is currently inactive.</p>
      </div>
    )
  }

  // Only verified businesses are shown in the public embed widget
  if (!businessDoc.isVerified) {
    return (
      <div className="flex h-full min-h-[300px] flex-col items-center justify-center p-4 text-center">
        <p className="text-xs text-neutral-500 font-medium">
          This review widget is currently pending admin verification.
        </p>
      </div>
    )
  }

  return (
    <div className="p-2 bg-transparent">
      <PublicReviewView
        business={businessData}
        supportContact={supportContact}
        isEmbed={true}
        initialPromptIndex={initialPromptIndex}
      />
    </div>
  )
}
