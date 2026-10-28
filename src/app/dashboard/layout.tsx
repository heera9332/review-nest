import React from 'react'
import Link from 'next/link'
import { Inter } from 'next/font/google'
import '@/app/(frontend)/styles.css'

import { AppSidebar } from '@/components/app-sidebar'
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

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.className}>
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-indigo-600 selection:text-white">
        <TooltipProvider>
          <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
              {/* Sticky Dashboard Header with SidebarTrigger & Breadcrumbs */}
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
                        <BreadcrumbPage>Dashboard Overview</BreadcrumbPage>
                      </BreadcrumbItem>
                    </BreadcrumbList>
                  </Breadcrumb>
                </div>

                {/* Right Top Header Actions */}
                <div className="flex items-center gap-2.5">
                  <div className="hidden sm:flex items-center gap-1.5 rounded-full border bg-muted/50 px-2.5 py-1 text-xs text-muted-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Multi-Tenant Active</span>
                  </div>
                  <Link
                    href="/"
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded-md border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted transition"
                  >
                    <span>View Landing</span>
                    <ExternalLink className="h-3 w-3 text-muted-foreground" />
                  </Link>
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Payload Admin</span>
                  </Link>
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
