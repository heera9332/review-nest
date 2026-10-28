"use client"

import * as React from "react"
import Link from "next/link"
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
} from "lucide-react"

export interface SidebarBusinessItem {
  id: string
  name: string
  slug: string
  status?: string
}

export function NavBusinesses({
  businesses = [],
}: {
  businesses: SidebarBusinessItem[]
}) {
  const { isMobile } = useSidebar()
  const [copiedSlug, setCopiedSlug] = React.useState<string | null>(null)

  const handleCopy = (slug: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    navigator.clipboard?.writeText?.(`https://reviewnest.com/${slug}`)
    setCopiedSlug(slug)
    setTimeout(() => setCopiedSlug(null), 2000)
  }

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <div className="flex items-center justify-between px-2">
        <SidebarGroupLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Businesses ({businesses.length})
        </SidebarGroupLabel>
        <SidebarGroupAction
          title="Add Business"
          render={
            <Link href="/admin/collections/businesses/create">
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
              render={<Link href="/admin/collections/businesses/create" />}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5 text-indigo-600" />
              <span>Add your first business</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ) : (
          businesses.map((business) => (
            <SidebarMenuItem key={business.id}>
              <SidebarMenuButton
                render={<Link href={`/dashboard?business=${business.slug}`} />}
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
                      <a
                        href={`https://reviewnest.com/${business.slug}`}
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

                  <DropdownMenuSeparator />

                  <DropdownMenuItem
                    render={
                      <Link href={`/admin/collections/businesses/${business.id}`} />
                    }
                  >
                    <Edit2 className="mr-2 h-4 w-4 text-muted-foreground" />
                    <span>Edit in CMS</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          ))
        )}

        <SidebarMenuItem>
          <SidebarMenuButton
            render={<Link href="/admin/collections/businesses/create" />}
            className="text-xs text-muted-foreground hover:text-foreground border border-dashed border-border/70 mt-1"
          >
            <Plus className="h-3.5 w-3.5 text-indigo-600" />
            <span>Create New Business</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
  )
}
