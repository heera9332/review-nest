"use client"

import * as React from "react"
import {
  LayoutDashboard,
  Building2,
  Globe,
  MessageSquareText,
  Settings2,
  ShieldCheck,
  Store,
  Compass,
  HeartPulse,
  Layers,
} from "lucide-react"

import { NavMain } from "@/components/nav-main"
import { NavProjects } from "@/components/nav-projects"
import { NavUser } from "@/components/nav-user"
import { TeamSwitcher } from "@/components/team-switcher"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar"

// ReviewNest Admin Panel Data
const data = {
  user: {
    name: "Platform Admin",
    email: "admin@reviewnest.com",
    avatar: "",
  },
  teams: [
    {
      name: "ReviewNest HQ",
      logo: <ShieldCheck className="size-4" />,
      plan: "Platform Admin",
    },
    {
      name: "Acme Brands LLC",
      logo: <Building2 className="size-4" />,
      plan: "Multi-Tenant Pro",
    },
    {
      name: "Apex Healthcare",
      logo: <HeartPulse className="size-4" />,
      plan: "Business Tier",
    },
  ],
  navMain: [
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
          title: "Analytics & Views",
          url: "/dashboard#analytics",
        },
        {
          title: "Recent Activity",
          url: "/dashboard#activity",
        },
      ],
    },
    {
      title: "Businesses",
      url: "/dashboard#businesses",
      icon: <Building2 className="size-4" />,
      items: [
        {
          title: "All Businesses",
          url: "/dashboard#businesses",
        },
        {
          title: "Create Profile",
          url: "/dashboard#create",
        },
        {
          title: "Categories",
          url: "/dashboard#categories",
        },
      ],
    },
    {
      title: "Review Pages",
      url: "/dashboard#pages",
      icon: <Globe className="size-4" />,
      items: [
        {
          title: "Active Public Pages",
          url: "/dashboard#pages",
        },
        {
          title: "QR Code Generator",
          url: "/dashboard#qr-codes",
        },
        {
          title: "Embed Snippets",
          url: "/dashboard#embeds",
        },
      ],
    },
    {
      title: "Feedback Logs",
      url: "/dashboard#feedback",
      icon: <MessageSquareText className="size-4" />,
      items: [
        {
          title: "Customer Notes",
          url: "/dashboard#feedback",
        },
        {
          title: "Google Redirects",
          url: "/dashboard#redirects",
        },
      ],
    },
    {
      title: "Settings",
      url: "/admin",
      icon: <Settings2 className="size-4" />,
      items: [
        {
          title: "Workspace Profile",
          url: "/dashboard#settings",
        },
        {
          title: "Payload CMS Admin",
          url: "/admin",
        },
        {
          title: "API & Integrations",
          url: "/dashboard#api",
        },
      ],
    },
  ],
  projects: [
    {
      name: "Apex Physio & Wellness",
      url: "/dashboard?business=apex-physio",
      icon: <HeartPulse className="size-4" />,
    },
    {
      name: "Blue Harbour Coffee",
      url: "/dashboard?business=blue-harbour",
      icon: <Store className="size-4" />,
    },
    {
      name: "Kestrel Architectural",
      url: "/dashboard?business=kestrel-studio",
      icon: <Compass className="size-4" />,
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={data.teams} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavProjects projects={data.projects} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
