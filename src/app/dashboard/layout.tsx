import React from 'react'
import Link from 'next/link'
import { headers as getHeaders } from 'next/headers.js'
import { Inter } from 'next/font/google'
import { getPayload } from 'payload'
import config from '@/payload.config'
import '@/app/(frontend)/styles.css'

import { AppSidebar } from '@/components/app-sidebar'
import { UserNav } from '@/components/user-nav'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Separator } from '@/components/ui/separator'
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ExternalLink, ShieldCheck } from 'lucide-react'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
})

export const metadata = {
  title: 'Admin Dashboard — ReviewNest',
  description: 'Manage review destinations, client businesses, and feedback links.',
}

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const headers = await getHeaders()
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers })

  // Query actual businesses from database
  let businesses: { id: string; name: string; slug: string; status?: string }[] = []
  try {
    const businessesRes = await payload.find({
      collection: 'businesses',
      depth: 0,
      limit: 100,
      overrideAccess: true,
    })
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
            {/* Sidebar with Businesses and without bottom profile */}
            <AppSidebar businesses={businesses} />

            <SidebarInset>
              {/* Sticky Dashboard Header */}
              <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-2 border-b bg-background/95 px-4 backdrop-blur-md transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
                <div className="flex items-center gap-2">
                  <SidebarTrigger className="-ml-1" />
                  <Separator orientation="vertical" className="mr-2 h-4" />
                  <Breadcrumb>
                    <BreadcrumbList>
                      <BreadcrumbItem className="hidden sm:block">
                        <BreadcrumbLink href="/">ReviewNest</BreadcrumbLink>
                      </BreadcrumbItem>
                      <BreadcrumbSeparator className="hidden sm:block" />
                      <BreadcrumbItem className="hidden md:block">
                        <BreadcrumbLink href="/dashboard">Admin Panel</BreadcrumbLink>
                      </BreadcrumbItem>
                      <BreadcrumbSeparator className="hidden md:block" />
                      <BreadcrumbItem>
                        <BreadcrumbPage>Dashboard</BreadcrumbPage>
                      </BreadcrumbItem>
                    </BreadcrumbList>
                  </Breadcrumb>
                </div>

                {/* Right Top Header Actions: Navigation Links + User Profile */}
                <div className="flex items-center gap-3">
                  <Link
                    href="/"
                    target="_blank"
                    className="hidden sm:inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted transition"
                  >
                    <span>View Landing</span>
                    <ExternalLink className="h-3 w-3 text-muted-foreground" />
                  </Link>

                  <Link
                    href="/admin"
                    className="hidden sm:inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-700 transition"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Payload Admin</span>
                  </Link>

                  <Separator orientation="vertical" className="hidden sm:block h-4" />

                  {/* User Profile dropdown placed on the header right side */}
                  <UserNav
                    user={
                      user
                        ? {
                            name: user.email?.split('@')[0],
                            email: user.email,
                          }
                        : null
                    }
                  />
                </div>
              </header>

              {/* Main Content Area */}
              <div className="flex flex-1 flex-col p-4 sm:p-6 lg:p-8">
                {children}
              </div>
            </SidebarInset>
          </SidebarProvider>
        </TooltipProvider>
      </body>
    </html>
  )
}
