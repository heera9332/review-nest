'use client'

import React from 'react'
import Link from 'next/link'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ExternalLink, LogOut, Building2, LayoutDashboard, Settings, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { isAdminRole, isEmployeeRole, isStaffRole } from '@/lib/roles'

export interface UserNavProps {
  user?: {
    name?: string | null
    email?: string | null
    avatar?: string | null
    role?: string | null
  } | null
}

export function UserNav({ user }: UserNavProps) {
  const isStaff = isStaffRole(user?.role)
  const displayName =
    user?.name ||
    user?.email?.split('@')[0] ||
    (isAdminRole(user?.role) ? 'Administrator' : isEmployeeRole(user?.role) ? 'Employee' : 'Vendor')
  const email = user?.email || 'vendor@reviewnest.com'
  const initials =
    displayName
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || (isAdminRole(user?.role) ? 'AD' : isEmployeeRole(user?.role) ? 'EM' : 'VD')

  const handleLogout = async () => {
    try {
      await fetch('/api/users/logout', { method: 'POST' })
    } catch {
      // continue to redirect
    }
    window.location.href = '/'
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 cursor-pointer"
        aria-label="User account menu"
      >
        <Avatar className="h-8 w-8">
          {user?.avatar && <AvatarImage src={user.avatar} alt={displayName} />}
          <AvatarFallback className="bg-indigo-600 text-[11px] font-semibold text-white">
            {initials}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="w-56" align="end" sideOffset={6}>
        <DropdownMenuGroup>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold leading-none text-foreground">{displayName}</p>
                <span
                  className={cn(
                    'rounded px-1.5 py-0.5 text-[10px] font-medium capitalize',
                    isStaff
                      ? 'bg-purple-100 text-purple-800'
                      : 'bg-indigo-50 text-indigo-700',
                  )}
                >
                  {user?.role || 'Vendor'}
                </span>
              </div>
              <p className="text-[11px] leading-none text-muted-foreground truncate">{email}</p>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          {isStaff && (
            <DropdownMenuItem render={<Link href="/admin" />}>
              <ShieldCheck className="mr-2 h-4 w-4 text-purple-600" />
              <span>Payload Admin Panel</span>
            </DropdownMenuItem>
          )}

          <DropdownMenuItem render={<Link href="/dashboard" />}>
            <LayoutDashboard className="mr-2 h-4 w-4 text-muted-foreground" />
            <span>Dashboard</span>
          </DropdownMenuItem>

          <DropdownMenuItem render={<Link href="/dashboard/account" />}>
            <Settings className="mr-2 h-4 w-4 text-muted-foreground" />
            <span>My Account</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={handleLogout}
          className="text-destructive focus:text-destructive cursor-pointer"
        >
          <LogOut className="mr-2 h-4 w-4" />
          <span>Sign Out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
