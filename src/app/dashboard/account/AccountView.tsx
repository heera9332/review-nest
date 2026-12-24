'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  KeyRound,
  ShieldCheck,
  User,
  Mail,
  Building2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Copy,
  Check,
  Loader2,
  Lock,
  Calendar,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { GoogleMark } from '@/components/auth/GoogleAuthButton'
import { GOOGLE_AUTH_MESSAGES } from '@/lib/google-auth'

export interface GoogleConnectionInfo {
  configured: boolean
  connected: boolean
  email: string | null
  connectedAt: string | null
}

export interface AccountViewProps {
  user: {
    id: string
    email: string
    name?: string | null
    role: string
    createdAt?: string
    updatedAt?: string
  }
  businessCount: number
  googleConnection?: GoogleConnectionInfo
}

export function AccountView({ user, businessCount, googleConnection }: AccountViewProps) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<'security' | 'profile'>('security')

  // Connected Google account states
  const [googleState, setGoogleState] = useState<GoogleConnectionInfo>(
    googleConnection ?? {
      configured: false,
      connected: false,
      email: null,
      connectedAt: null,
    },
  )
  const [googleLoading, setGoogleLoading] = useState(false)
  const [googleBanner, setGoogleBanner] = useState<{
    type: 'error' | 'success'
    text: string
  } | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const statusParam = params.get('googleStatus')
    const errorParam = params.get('googleError')
    if (!statusParam && !errorParam) return

    const nextBanner =
      statusParam && GOOGLE_AUTH_MESSAGES[statusParam]
        ? GOOGLE_AUTH_MESSAGES[statusParam]
        : errorParam
          ? GOOGLE_AUTH_MESSAGES[errorParam] || {
              type: 'error' as const,
              text: 'Could not connect Google account. Please try again.',
            }
          : null

    params.delete('googleStatus')
    params.delete('googleError')
    const nextSearch = params.toString()
    const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`
    window.history.replaceState({}, '', cleanUrl)

    if (nextBanner) {
      setGoogleBanner(nextBanner)
    }
  }, [])

  const handleGoogleDisconnect = async () => {
    setGoogleLoading(true)
    setGoogleBanner(null)
    try {
      const res = await fetch('/api/users/oauth/google/disconnect', {
        method: 'DELETE',
        credentials: 'include',
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        setGoogleBanner({
          type: 'error',
          text: data.error || 'Failed to disconnect Google account.',
        })
        return
      }
      setGoogleState((prev) => ({
        ...prev,
        connected: false,
        email: null,
        connectedAt: null,
      }))
      setGoogleBanner({
        type: 'success',
        text: 'Google account disconnected. You can still sign in with your email and password.',
      })
      router.refresh()
    } catch {
      setGoogleBanner({
        type: 'error',
        text: 'Network error while disconnecting Google account.',
      })
    } finally {
      setGoogleLoading(false)
    }
  }

  // Password update form states
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [passwordLoading, setPasswordLoading] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null)

  // Profile update form states
  const [name, setName] = useState(user.name || '')
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null)

  // Copy ID state
  const [copiedId, setCopiedId] = useState(false)

  const displayName = name || user.name || user.email.split('@')[0]
  const initials =
    displayName
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'VD'

  const formattedDate = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Recently'

  // Validation helpers
  const isLengthValid = newPassword.length >= 6
  const isMatchValid = newPassword.length > 0 && newPassword === confirmPassword
  const isDifferentFromCurrent =
    currentPassword.length > 0 && newPassword.length > 0 && currentPassword !== newPassword

  const handleCopyId = () => {
    navigator.clipboard.writeText(user.id)
    setCopiedId(true)
    setTimeout(() => setCopiedId(false), 2000)
  }

  // Password Update Handler
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordError(null)
    setPasswordSuccess(null)

    if (!currentPassword) {
      setPasswordError('Please provide your current password.')
      return
    }

    if (!isLengthValid) {
      setPasswordError('New password must be at least 6 characters long.')
      return
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.')
      return
    }

    if (currentPassword === newPassword) {
      setPasswordError('Your new password must be different from your current password.')
      return
    }

    setPasswordLoading(true)

    try {
      // 1. Verify current credentials using Payload's native auth login
      const verifyRes = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user.email,
          password: currentPassword,
        }),
      })

      const verifyData = await verifyRes.json()

      if (!verifyRes.ok) {
        const errorMsg =
          verifyData?.errors?.[0]?.message ||
          verifyData?.message ||
          'Current password is incorrect. Please check and try again.'
        throw new Error(errorMsg)
      }

      // 2. Update password using Payload's native users update endpoint
      const updateRes = await fetch(`/api/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: newPassword,
        }),
      })

      const updateData = await updateRes.json()

      if (!updateRes.ok) {
        const errorMsg =
          updateData?.errors?.[0]?.message ||
          updateData?.message ||
          updateData?.error ||
          'Failed to update password. Please try again.'
        throw new Error(errorMsg)
      }

      // 3. Re-login with new password to ensure session cookie is updated
      await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user.email,
          password: newPassword,
        }),
      })

      setPasswordSuccess('Password updated successfully. Your new credentials are now active.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'An error occurred while updating password.'
      setPasswordError(msg)
    } finally {
      setPasswordLoading(false)
    }
  }

  // Profile Update Handler
  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setProfileError(null)
    setProfileSuccess(null)
    setProfileLoading(true)

    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      })

      const data = await res.json()

      if (!res.ok) {
        const errorMsg =
          data?.errors?.[0]?.message || data?.message || data?.error || 'Failed to update profile.'
        throw new Error(errorMsg)
      }

      setProfileSuccess('Profile information saved successfully.')
      router.refresh()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'An error occurred while updating profile.'
      setProfileError(msg)
    } finally {
      setProfileLoading(false)
    }
  }

  return (
    <div className="w-full space-y-6">
      {/* Top Page Header */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            My Account
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your credentials, update your password, and review account security.
          </p>
        </div>

        {/* Navigation Tabs Pill */}
        <div className="w-full grid grid-cols-2 sm:w-auto sm:inline-flex items-center rounded-lg border border-border bg-muted/40 p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 transition cursor-pointer ${
              activeTab === 'security'
                ? 'bg-background text-foreground shadow-sm font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Password & Security</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 transition cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-background text-foreground shadow-sm font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>Profile Details</span>
          </button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        {/* Left Column: Account Overview Sidebar Card */}
        <div className="space-y-6 md:col-span-4">
          <Card className="border-border/80 shadow-sm">
            <CardHeader className="pb-4 text-center">
              <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-indigo-50 border border-indigo-100 ring-4 ring-indigo-50/50">
                <Avatar className="h-18 w-18">
                  <AvatarFallback className="bg-indigo-600 text-xl font-bold text-white">
                    {initials}
                  </AvatarFallback>
                </Avatar>
              </div>

              <CardTitle className="text-lg font-semibold text-foreground">{displayName}</CardTitle>
              <CardDescription className="text-xs text-muted-foreground truncate">
                {user.email}
              </CardDescription>

              <div className="mt-3 flex items-center justify-center gap-2">
                <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 capitalize border border-indigo-200/60">
                  {user.role} Account
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200/60">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Active
                </span>
              </div>
            </CardHeader>

            <Separator />

            <CardContent className="space-y-4 pt-4 text-xs">
              <div className="flex items-center justify-between py-1">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground/70" />
                  Email
                </span>
                <span className="font-medium text-foreground truncate max-w-[170px]">
                  {user.email}
                </span>
              </div>

              <div className="flex items-center justify-between py-1">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground/70" />
                  Businesses
                </span>
                <span className="font-semibold text-foreground">
                  {businessCount} {businessCount === 1 ? 'Profile' : 'Profiles'}
                </span>
              </div>

              <div className="flex items-center justify-between py-1">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground/70" />
                  Member Since
                </span>
                <span className="font-medium text-foreground">{formattedDate}</span>
              </div>

              <Separator />

              <div>
                <span className="text-[11px] text-muted-foreground block mb-1">User ID</span>
                <div className="flex items-center justify-between gap-2 rounded-md bg-muted/60 p-1.5 font-mono text-[11px] text-muted-foreground border">
                  <span className="truncate min-w-0 flex-1">{user.id}</span>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="p-1 hover:text-foreground transition cursor-pointer shrink-0"
                    title="Copy User ID"
                  >
                    {copiedId ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Security Checklist Card */}
          <Card className="border-border/80 bg-muted/20 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-indigo-600" />
                Security Standards
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>Encrypted bcrypt / argon password hashing</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>Protected HttpOnly session tokens</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>Isolation between vendor workspaces</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Active Tab Content */}
        <div className="space-y-6 md:col-span-8">
          {activeTab === 'security' && (
            <>
              {/* Connected Accounts Card */}
              <Card className="border-border/80 shadow-sm">
                <CardHeader className="border-b bg-muted/10 pb-4">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background">
                      <GoogleMark />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-base font-semibold text-foreground">
                          Google Account
                        </CardTitle>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            googleState.connected
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                              : 'bg-muted text-muted-foreground border border-border'
                          }`}
                        >
                          {googleState.connected ? 'Connected' : 'Not connected'}
                        </span>
                      </div>
                      <CardDescription className="text-xs text-muted-foreground mt-0.5">
                        Sign in faster using your Google account alongside email and password.
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-5 space-y-4">
                  {googleBanner && (
                    <div
                      className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs ${
                        googleBanner.type === 'success'
                          ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                          : 'border-destructive/20 bg-destructive/10 text-destructive'
                      }`}
                    >
                      {googleBanner.type === 'success' ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      )}
                      <span>{googleBanner.text}</span>
                    </div>
                  )}

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-xs text-muted-foreground">
                      {googleState.connected ? (
                        <>
                          Linked to{' '}
                          <span className="font-semibold text-foreground">{googleState.email}</span>
                          {googleState.connectedAt && (
                            <>
                              {' '}
                              · Connected{' '}
                              {new Date(googleState.connectedAt).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </>
                          )}
                        </>
                      ) : googleState.configured ? (
                        'Connect your Google account to enable one-click sign-in.'
                      ) : (
                        'Google Sign-In is not currently configured on the server.'
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {googleState.configured && (
                        <a
                          href="/api/users/oauth/google/authorize?mode=connect&redirect=%2Fdashboard%2Faccount"
                          className="inline-flex h-8 items-center justify-center gap-2 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground shadow-xs transition-colors hover:bg-muted/60"
                        >
                          <GoogleMark className="h-4 w-4" />
                          <span>
                            {googleState.connected ? 'Change Account' : 'Connect Google'}
                          </span>
                        </a>
                      )}

                      {googleState.connected && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={googleLoading}
                          onClick={() => void handleGoogleDisconnect()}
                          className="text-xs text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                        >
                          {googleLoading ? (
                            <>
                              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                              Disconnecting...
                            </>
                          ) : (
                            'Disconnect'
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/80 shadow-sm">
              <CardHeader className="border-b bg-muted/10 pb-4">
                <div className="flex items-center gap-2">
                  <div className="rounded-md bg-indigo-50 p-2 text-indigo-600 border border-indigo-100">
                    <Lock className="h-4 w-4" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-semibold text-foreground">
                      Change Account Password
                    </CardTitle>
                    <CardDescription className="text-xs text-muted-foreground mt-0.5">
                      Ensure your account remains safe with a strong, distinct password.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-6">
                {/* Status Banners */}
                {passwordSuccess && (
                  <div className="mb-6 flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-emerald-900">Success</p>
                      <p className="mt-0.5">{passwordSuccess}</p>
                    </div>
                  </div>
                )}

                {passwordError && (
                  <div className="mb-6 flex items-start gap-3 rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-xs text-destructive">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Unable to update password</p>
                      <p className="mt-0.5">{passwordError}</p>
                    </div>
                  </div>
                )}

                <form onSubmit={handlePasswordSubmit} className="space-y-5">
                  {/* Current Password Field */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="currentPassword"
                      className="text-xs font-semibold text-foreground flex items-center justify-between"
                    >
                      <span>Current Password</span>
                      <span className="text-[11px] font-normal text-muted-foreground">
                        Required
                      </span>
                    </label>
                    <div className="relative">
                      <Input
                        id="currentPassword"
                        type={showCurrentPassword ? 'text' : 'password'}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter current password"
                        required
                        className="pr-10 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 cursor-pointer"
                        aria-label={showCurrentPassword ? 'Hide password' : 'Show password'}
                      >
                        {showCurrentPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      To confirm this action, please provide your current login password.
                    </p>
                  </div>

                  <Separator />

                  {/* New Password Field */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="newPassword"
                      className="text-xs font-semibold text-foreground flex items-center justify-between"
                    >
                      <span>New Password</span>
                      <span className="text-[11px] font-normal text-muted-foreground">
                        Min. 6 characters
                      </span>
                    </label>
                    <div className="relative">
                      <Input
                        id="newPassword"
                        type={showNewPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter new strong password"
                        required
                        className="pr-10 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 cursor-pointer"
                        aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                      >
                        {showNewPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    {/* Interactive Password Requirements Helper */}
                    {newPassword.length > 0 && (
                      <div className="mt-2 space-y-1 rounded-md bg-muted/40 p-2.5 text-[11px] border">
                        <div className="flex items-center gap-1.5">
                          {isLengthValid ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <div className="h-3.5 w-3.5 rounded-full border border-muted-foreground/40" />
                          )}
                          <span
                            className={
                              isLengthValid
                                ? 'text-emerald-700 font-medium'
                                : 'text-muted-foreground'
                            }
                          >
                            At least 6 characters
                          </span>
                        </div>

                        {currentPassword && (
                          <div className="flex items-center gap-1.5">
                            {isDifferentFromCurrent ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <div className="h-3.5 w-3.5 rounded-full border border-muted-foreground/40" />
                            )}
                            <span
                              className={
                                isDifferentFromCurrent
                                  ? 'text-emerald-700 font-medium'
                                  : 'text-muted-foreground'
                              }
                            >
                              Different from current password
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Confirm New Password Field */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="confirmPassword"
                      className="text-xs font-semibold text-foreground flex items-center justify-between"
                    >
                      <span>Confirm New Password</span>
                      {confirmPassword.length > 0 && (
                        <span
                          className={`text-[11px] font-medium ${
                            isMatchValid ? 'text-emerald-600' : 'text-destructive'
                          }`}
                        >
                          {isMatchValid ? 'Passwords match' : 'Passwords do not match'}
                        </span>
                      )}
                    </label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your new password"
                        required
                        className="pr-10 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 cursor-pointer"
                        aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Form Actions */}
                  <div className="flex items-center justify-end gap-3 pt-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setCurrentPassword('')
                        setNewPassword('')
                        setConfirmPassword('')
                        setPasswordError(null)
                        setPasswordSuccess(null)
                      }}
                      className="text-xs"
                    >
                      Reset
                    </Button>
                    <Button
                      type="submit"
                      disabled={
                        passwordLoading || !currentPassword || !newPassword || !confirmPassword
                      }
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-4"
                    >
                      {passwordLoading ? (
                        <>
                          <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                          Updating Password...
                        </>
                      ) : (
                        'Save New Password'
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
            </>
          )}

          {activeTab === 'profile' && (
            <Card className="border-border/80 shadow-sm">
              <CardHeader className="border-b bg-muted/10 pb-4">
                <div className="flex items-center gap-2">
                  <div className="rounded-md bg-indigo-50 p-2 text-indigo-600 border border-indigo-100">
                    <User className="h-4 w-4" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-semibold text-foreground">
                      Personal Profile Details
                    </CardTitle>
                    <CardDescription className="text-xs text-muted-foreground mt-0.5">
                      Update your display name and review account assignment details.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-6">
                {profileSuccess && (
                  <div className="mb-6 flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-emerald-900">Updated</p>
                      <p className="mt-0.5">{profileSuccess}</p>
                    </div>
                  </div>
                )}

                {profileError && (
                  <div className="mb-6 flex items-start gap-3 rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-xs text-destructive">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Unable to update profile</p>
                      <p className="mt-0.5">{profileError}</p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleProfileSubmit} className="space-y-5">
                  <div className="space-y-1.5">
                    <label htmlFor="displayName" className="text-xs font-semibold text-foreground">
                      Display Name
                    </label>
                    <Input
                      id="displayName"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Alex Morgan"
                      className="text-xs"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      This name is shown on your dashboard and business management actions.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="userEmail" className="text-xs font-semibold text-foreground">
                      Email Address
                    </label>
                    <Input
                      id="userEmail"
                      type="email"
                      value={user.email}
                      disabled
                      className="bg-muted text-muted-foreground text-xs cursor-not-allowed"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Your primary email address is used for authentication and account
                      notifications.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Workspace Role</label>
                    <div className="flex items-center gap-2">
                      <Input
                        value={user.role.toUpperCase()}
                        disabled
                        className="bg-muted text-muted-foreground text-xs cursor-not-allowed max-w-[200px]"
                      />
                      <span className="text-xs text-muted-foreground">
                        Vendor permissions enabled
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-3">
                    <Button
                      type="submit"
                      disabled={profileLoading}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-4"
                    >
                      {profileLoading ? (
                        <>
                          <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        'Save Profile Changes'
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
