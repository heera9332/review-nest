"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupAction,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import {
  Building2,
  MoreHorizontal,
  ExternalLink,
  Edit2,
  Copy,
  Check,
  Plus,
  ArrowRight,
} from "lucide-react"
import { getPublicBusinessUrl } from "@/lib/site-url"

export interface SidebarBusinessItem {
  id: string
  name: string
  slug: string
  status?: string
}

export function NavBusinesses({
  businesses = [],
  totalCount,
}: {
  businesses: SidebarBusinessItem[]
  totalCount?: number
}) {
  const pathname = usePathname()
  const { isMobile, setOpenMobile } = useSidebar()
  const [copiedSlug, setCopiedSlug] = React.useState<string | null>(null)

  const handleLinkClick = () => {
    if (isMobile) {
      setOpenMobile(false)
    }
  }

  const handleCopy = (slug: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    navigator.clipboard?.writeText?.(getPublicBusinessUrl(slug))
    setCopiedSlug(slug)
    setTimeout(() => setCopiedSlug(null), 2000)
  }

  const displayCount = totalCount !== undefined ? totalCount : businesses.length

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <div className="flex items-center justify-between px-2">
        <SidebarGroupLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          <Link href="/dashboard/businesses" onClick={handleLinkClick} className="hover:text-foreground transition">
            Businesses ({displayCount})
          </Link>
        </SidebarGroupLabel>
        <SidebarGroupAction
          title="Add Business"
          render={
            <Link href="/dashboard/businesses/new" onClick={handleLinkClick}>
              <Plus className="h-3.5 w-3.5" />
              <span className="sr-only">Add Business</span>
            </Link>
          }
        />
      </div>

      <SidebarMenu>
        {businesses.length === 0 ? (
          <SidebarMenuItem>
            <SidebarMenuButton
              render={<Link href="/dashboard/businesses/new" onClick={handleLinkClick} />}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5 text-indigo-600" />
              <span>Add your first business</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ) : (
          <>
            {businesses.map((business) => {
              const isCurrent =
                pathname === `/dashboard/businesses/${business.id}/edit` ||
                pathname === `/dashboard/businesses/${business.id}`

              return (
                <SidebarMenuItem key={business.id}>
                  <SidebarMenuButton
                    isActive={isCurrent}
                    render={<Link href={`/dashboard/businesses/${business.id}/edit`} onClick={handleLinkClick} />}
                    tooltip={business.name}
                  >
                    <Building2 className="h-4 w-4 text-indigo-600" />
                    <span className="truncate">{business.name}</span>
                    {business.status && (
                      <span
                        className={`ml-auto h-1.5 w-1.5 rounded-full ${
                          business.status === 'active' ? 'bg-emerald-500' : 'bg-muted-foreground'
                        }`}
                      />
                    )}
                  </SidebarMenuButton>

                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <SidebarMenuAction
                          showOnHover
                          className="aria-expanded:bg-muted"
                          title="Business options"
                        />
                      }
                    >
                      <MoreHorizontal className="h-3.5 w-3.5" />
                      <span className="sr-only">More</span>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      className="w-48"
                      side={isMobile ? "bottom" : "right"}
                      align={isMobile ? "end" : "start"}
                    >
                      <DropdownMenuItem
                        render={
                          <Link href={`/dashboard/businesses/${business.id}/edit`} onClick={handleLinkClick} />
                        }
                      >
                        <Edit2 className="mr-2 h-4 w-4 text-muted-foreground" />
                        <span>Edit Details</span>
                      </DropdownMenuItem>

                      <DropdownMenuItem
                        render={
                          <a
                            href={getPublicBusinessUrl(business.slug)}
                            target="_blank"
                            rel="noreferrer"
                          />
                        }
                      >
                        <ExternalLink className="mr-2 h-4 w-4 text-muted-foreground" />
                        <span>View Review Page</span>
                      </DropdownMenuItem>

                      <DropdownMenuItem
                        onClick={(e) => handleCopy(business.slug, e)}
                      >
                        {copiedSlug === business.slug ? (
                          <>
                            <Check className="mr-2 h-4 w-4 text-emerald-600" />
                            <span className="text-emerald-600 font-medium">Copied Link</span>
                          </>
                        ) : (
                          <>
                            <Copy className="mr-2 h-4 w-4 text-muted-foreground" />
                            <span>Copy Public Link</span>
                          </>
                        )}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </SidebarMenuItem>
              )
            })}

            {displayCount > businesses.length && (
              <SidebarMenuItem>
                <SidebarMenuButton
                  render={<Link href="/dashboard/businesses" onClick={handleLinkClick} />}
                  className="text-xs text-indigo-600 hover:text-indigo-700 font-medium"
                >
                  <span className="truncate">View all {displayCount} profiles</span>
                  <ArrowRight className="ml-auto h-3.5 w-3.5 text-indigo-600" />
                </SidebarMenuButton>
              </SidebarMenuItem>
            )}
          </>
        )}
      </SidebarMenu>
    </SidebarGroup>
  )
}
