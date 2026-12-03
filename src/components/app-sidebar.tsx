'use client'

import * as React from 'react'
import {
  LayoutDashboard,
  Building2,
  UserCog,
  Store,
  Layers,
  ShieldCheck,
  MessageSquareHeart,
} from 'lucide-react'

import { NavMain } from '@/components/nav-main'
import { NavBusinesses, SidebarBusinessItem } from '@/components/nav-businesses'
import { TeamSwitcher } from '@/components/team-switcher'
import { Sidebar, SidebarContent, SidebarHeader, SidebarRail } from '@/components/ui/sidebar'

export interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  businesses?: SidebarBusinessItem[]
  totalBusinessesCount?: number
  isAdmin?: boolean
}

export function AppSidebar({
  businesses = [],
  totalBusinessesCount,
  isAdmin = false,
  ...props
}: AppSidebarProps) {
  // Navigation for vendor users linking directly to pages
  const navMain = [
    {
      title: 'Dashboard',
      url: '/dashboard',
      icon: <LayoutDashboard className="size-4" />,
    },
    {
      title: 'Businesses',
      url: '/dashboard/businesses',
      icon: <Building2 className="size-4" />,
    },
    ...(isAdmin
      ? [
          {
            title: 'Bulk Reviews',
            url: '/dashboard/bulk-reviews',
            icon: <Layers className="size-4" />,
          },
        ]
      : []),
    {
      title: 'Customer Feedback',
      url: '/dashboard/reviews',
      icon: <MessageSquareHeart className="size-4" />,
    },
    {
      title: 'My Account',
      url: '/dashboard/account',
      icon: <UserCog className="size-4" />,
    },
    ...(isAdmin
      ? [
          {
            title: 'Admin Panel',
            url: '/admin',
            icon: <ShieldCheck className="size-4 text-purple-600" />,
          },
        ]
      : []),
  ]

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher
          teams={[
            {
              name: 'ReviewNest',
              logo: <Store className="size-4" />,
              plan: 'Vendor Workspace',
            },
          ]}
        />
      </SidebarHeader>

      <SidebarContent>
        {/* Essential Navigation Links */}
        <NavMain items={navMain} />

        {/* Dynamic Businesses List & Add Action */}
        <NavBusinesses businesses={businesses} totalCount={totalBusinessesCount} />
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  )
}
