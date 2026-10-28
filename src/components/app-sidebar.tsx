"use client"

import * as React from "react"
import {
  LayoutDashboard,
  Building2,
  Globe,
  Settings2,
  ShieldCheck,
  BarChart3,
} from "lucide-react"

import { NavMain } from "@/components/nav-main"
import { NavBusinesses, SidebarBusinessItem } from "@/components/nav-businesses"
import { TeamSwitcher } from "@/components/team-switcher"
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar"

export interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  businesses?: SidebarBusinessItem[]
}

export function AppSidebar({ businesses = [], ...props }: AppSidebarProps) {
  const navMain = [
    {
      title: "Overview",
      url: "/dashboard",
      icon: <LayoutDashboard className="size-4" />,
      isActive: true,
      items: [
        {
          title: "Dashboard Home",
          url: "/dashboard",
        },
        {
          title: "Public Review Pages",
          url: "/dashboard#pages",
        },
        {
          title: "Website Embeds",
          url: "/dashboard#embeds",
        },
      ],
    },
    {
      title: "Businesses",
      url: "/dashboard#businesses",
      icon: <Building2 className="size-4" />,
      isActive: true,
      items: [
        {
          title: "All Businesses",
          url: "/dashboard#businesses",
        },
        {
          title: "Create Business",
          url: "/admin/collections/businesses/create",
        },
        {
          title: "Manage in CMS",
          url: "/admin/collections/businesses",
        },
      ],
    },
    {
      title: "Platform Admin",
      url: "/admin",
      icon: <Settings2 className="size-4" />,
      items: [
        {
          title: "Payload Collections",
          url: "/admin",
        },
        {
          title: "Users & Roles",
          url: "/admin/collections/users",
        },
        {
          title: "Media Library",
          url: "/admin/collections/media",
        },
      ],
    },
  ]

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher
          teams={[
            {
              name: "ReviewNest",
              logo: <ShieldCheck className="size-4" />,
              plan: "Admin Panel",
            },
          ]}
        />
      </SidebarHeader>

      <SidebarContent>
        {/* Core Navigation */}
        <NavMain items={navMain} />

        {/* Dynamic Real Businesses in Sidebar */}
        <NavBusinesses businesses={businesses} />
      </SidebarContent>

      {/* User profile was removed from sidebar bottom as requested and moved to the header right side */}
      <SidebarRail />
    </Sidebar>
  )
}
