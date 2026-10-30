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
  const isAccount = pathname.startsWith('/dashboard/account')

  return (
    <Breadcrumb className="flex items-center">
      <BreadcrumbList className="flex items-center gap-1.5">
        {isDashboardHome ? (
          <BreadcrumbItem>
            <BreadcrumbPage>Dashboard</BreadcrumbPage>
          </BreadcrumbItem>
        ) : (
          <>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/dashboard" />}>Dashboard</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />

            {isNewBusiness ? (
              <>
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link href="/dashboard/businesses" />}>Businesses</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>New Business</BreadcrumbPage>
                </BreadcrumbItem>
              </>
            ) : isEditBusiness ? (
              <>
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link href="/dashboard/businesses" />}>Businesses</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Edit Business</BreadcrumbPage>
                </BreadcrumbItem>
              </>
            ) : isBusinesses ? (
              <BreadcrumbItem>
                <BreadcrumbPage>Businesses</BreadcrumbPage>
              </BreadcrumbItem>
            ) : isAccount ? (
              <BreadcrumbItem>
                <BreadcrumbPage>My Account</BreadcrumbPage>
              </BreadcrumbItem>
            ) : (
              <BreadcrumbItem>
                <BreadcrumbPage>Dashboard</BreadcrumbPage>
              </BreadcrumbItem>
            )}
          </>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
