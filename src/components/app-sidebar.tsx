"use client"

import * as React from "react"
import {
  LayoutDashboard,
  Globe,
  QrCode,
  Code2,
  Store,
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
  // Clean, focused navigation for vendor users without unnecessary nested accordions or duplicate menus
  const navMain = [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: <LayoutDashboard className="size-4" />,
      isActive: true,
    },
    {
      title: "Review Pages",
      url: "/dashboard#pages",
      icon: <Globe className="size-4" />,
    },
    {
      title: "QR Codes",
      url: "/dashboard#qr-codes",
      icon: <QrCode className="size-4" />,
    },
    {
      title: "Embed Widgets",
      url: "/dashboard#embeds",
      icon: <Code2 className="size-4" />,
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
        {/* Essential Navigation Links */}
        <NavMain items={navMain} />

        {/* Dynamic Businesses List & Add Action */}
        <NavBusinesses businesses={businesses} />
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  )
}
