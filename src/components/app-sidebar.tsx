"use client"

import * as React from "react"
import {
  LayoutDashboard,
  Building2,
  Globe,
  Settings,
  Store,
  QrCode,
  Share2,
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
          title: "QR Codes",
          url: "/dashboard#qr-codes",
        },
      ],
    },
    {
      title: "Settings",
      url: "/dashboard#settings",
      icon: <Settings className="size-4" />,
      items: [
        {
          title: "Workspace Profile",
          url: "/dashboard#settings",
        },
        {
          title: "Review Sharing",
          url: "/dashboard#pages",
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
              logo: <Store className="size-4" />,
              plan: "Vendor Workspace",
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

      <SidebarRail />
    </Sidebar>
  )
}
