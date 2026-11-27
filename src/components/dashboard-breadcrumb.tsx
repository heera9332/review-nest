'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'

export function DashboardBreadcrumb() {
  const pathname = usePathname()
  const isDashboardHome = pathname === '/dashboard'
  const isBusinesses = pathname.startsWith('/dashboard/businesses')
  const isNewBusiness = pathname === '/dashboard/businesses/new'
  const isEditBusiness = pathname.startsWith('/dashboard/businesses/') && pathname.endsWith('/edit')
  const isReviews = pathname.startsWith('/dashboard/reviews')
  const isAccount = pathname.startsWith('/dashboard/account')

  return (
    <Breadcrumb className="flex items-center min-w-0">
      <BreadcrumbList className="flex items-center gap-1 sm:gap-1.5 min-w-0 text-xs sm:text-sm">
        {isDashboardHome ? (
          <BreadcrumbItem>
            <BreadcrumbPage className="truncate">Dashboard</BreadcrumbPage>
          </BreadcrumbItem>
        ) : (
          <>
            <BreadcrumbItem className="hidden sm:inline-flex">
              <BreadcrumbLink render={<Link href="/dashboard" />}>Dashboard</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden sm:inline-flex" />

            {isNewBusiness ? (
              <>
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link href="/dashboard/businesses" />}>Businesses</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage className="truncate max-w-[120px] sm:max-w-none">New Business</BreadcrumbPage>
                </BreadcrumbItem>
              </>
            ) : isEditBusiness ? (
              <>
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link href="/dashboard/businesses" />}>Businesses</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage className="truncate max-w-[120px] sm:max-w-none">Edit Business</BreadcrumbPage>
                </BreadcrumbItem>
              </>
            ) : isBusinesses ? (
              <BreadcrumbItem>
                <BreadcrumbPage className="truncate">Businesses</BreadcrumbPage>
              </BreadcrumbItem>
            ) : isReviews ? (
              <BreadcrumbItem>
                <BreadcrumbPage className="truncate">Customer Feedback</BreadcrumbPage>
              </BreadcrumbItem>
            ) : isAccount ? (
              <BreadcrumbItem>
                <BreadcrumbPage className="truncate">My Account</BreadcrumbPage>
              </BreadcrumbItem>
            ) : (
              <BreadcrumbItem>
                <BreadcrumbPage className="truncate">Dashboard</BreadcrumbPage>
              </BreadcrumbItem>
            )}
          </>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
