import React from 'react'
import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { headers as getHeaders } from 'next/headers.js'
import { Inter } from 'next/font/google'
import { getPayload, type Where } from 'payload'
import config from '@/payload.config'
import '@/app/(frontend)/styles.css'

import { AppSidebar } from '@/components/app-sidebar'
import { UserNav } from '@/components/user-nav'
import { DashboardBreadcrumb } from '@/components/dashboard-breadcrumb'
import { Separator } from '@/components/ui/separator'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { FloatingWhatsAppSupport } from '@/components/landing/FloatingWhatsAppSupport'
import { getContactSettings } from '@/lib/contact'
import { isStaffUser } from '@/lib/roles'
import { ExternalLink } from 'lucide-react'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
})

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export const metadata: Metadata = {
  title: 'Vendor Dashboard — ReviewNest',
  description: 'Manage review destinations, business profiles, and customer feedback links.',
}

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const headers = await getHeaders()
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers })

  if (!user) {
    redirect('/login?redirect=/dashboard')
  }

  // Query vendor's businesses for sidebar and global contact settings
  let businesses: { id: string; name: string; slug: string; status?: string }[] = []
  let totalCount = 0
  let contactSettings: Awaited<ReturnType<typeof getContactSettings>> = null

  try {
    const where: Where | undefined =
      isStaffUser(user) ? undefined : { owner: { equals: user.id } }

    const [countRes, businessesRes, fetchedContactSettings] = await Promise.all([
      payload.count({
        collection: 'businesses',
        where,
        overrideAccess: true,
      }),
      payload.find({
        collection: 'businesses',
        where,
        depth: 0,
        limit: 8,
        sort: '-updatedAt',
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
        },
        overrideAccess: true,
      }),
      getContactSettings(),
    ])

    contactSettings = fetchedContactSettings
    totalCount = countRes.totalDocs
    businesses = businessesRes.docs.map((b) => ({
      id: String(b.id),
      name: b.name,
      slug: b.slug,
      status: b.status || 'active',
    }))
  } catch (err) {
    console.error('Failed to query businesses for sidebar:', err)
  }

  return (
    <html lang="en" className={inter.className}>
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-indigo-600 selection:text-white">
        <TooltipProvider>
          <SidebarProvider>
            {/* Sidebar with Businesses and total count indicator */}
            <AppSidebar
              businesses={businesses}
              totalBusinessesCount={totalCount}
              isAdmin={isStaffUser(user)}
            />

            <SidebarInset>
              {/* Sticky Dashboard Header */}
              <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center justify-between gap-2 border-b bg-background/95 px-3 sm:px-6 lg:px-8 backdrop-blur-md transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                  <SidebarTrigger className="-ml-1" />
                  <Separator orientation="vertical" className="mr-1.5 sm:mr-2 h-4 self-center" />
                  <DashboardBreadcrumb />
                </div>

                {/* Right Top Header Actions: View Landing + Vendor Profile */}
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                  <Link
                    href="/"
                    target="_blank"
                    title="View Public Site"
                    className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2 sm:px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted transition"
                  >
                    <span className="hidden sm:inline">View Public Site</span>
                    <ExternalLink className="h-3 w-3 text-muted-foreground" />
                  </Link>

                  <Separator orientation="vertical" className="h-4 self-center" />

                  {/* Vendor Profile menu on the header right side */}
                  <UserNav
                    user={
                      user
                        ? {
                            name:
                              (user as { name?: string | null }).name || user.email?.split('@')[0],
                            email: user.email,
                          }
                        : null
                    }
                  />
                </div>
              </header>

              {/* Main Content Area */}
              <div className="flex flex-1 flex-col p-3.5 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
                {children}
              </div>
            </SidebarInset>
          </SidebarProvider>
        </TooltipProvider>

        {/* Floating WhatsApp Support */}
        <FloatingWhatsAppSupport contactSettings={contactSettings} />
      </body>
    </html>
  )
}
