'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Loader2, AlertCircle } from 'lucide-react'
import { GoogleAuthButton } from '@/components/auth/GoogleAuthButton'
import { getGoogleErrorMessage } from '@/lib/google-auth'

export interface LoginFormProps extends React.ComponentProps<'div'> {
  googleEnabled?: boolean
}

export function LoginForm({ className, googleEnabled = false, ...props }: LoginFormProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectParam = searchParams.get('redirect')
  const googleErrorParam = searchParams.get('googleError')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)
  const [error, setError] = useState<string | null>(() => getGoogleErrorMessage(googleErrorParam))

  // Synchronize with active Payload session on client:
  // If user is already authenticated (e.g. logged into Payload admin),
  // automatically redirect without forcing them to re-enter credentials.
  useEffect(() => {
    let active = true
    fetch('/api/users/me')
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.user) {
          const destination = redirectParam || '/dashboard'
          router.replace(destination)
        } else if (active) {
          setCheckingSession(false)
        }
      })
      .catch(() => {
        if (active) setCheckingSession(false)
      })

    return () => {
      active = false
    }
  }, [redirectParam, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data?.errors?.[0]?.message || 'Invalid email or password.')
      }

      // Successful login -> Navigate to target destination
      const destination = redirectParam || '/dashboard'
      router.push(destination)
      router.refresh()
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Unable to sign in. Please verify your credentials.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  if (checkingSession) {
    return (
      <div className={cn('flex flex-col items-center justify-center p-8', className)} {...props}>
        <Loader2 className="h-6 w-6 animate-spin text-indigo-600 mb-2" />
        <p className="text-xs text-muted-foreground">Checking authentication session...</p>
      </div>
    )
  }

  return (
    <div className={cn('flex flex-col gap-6', className)} {...props}>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl font-bold tracking-tight">Welcome back</CardTitle>
          <CardDescription>Enter your credentials to access your vendor dashboard</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit}>
            <FieldGroup>
              {googleEnabled && (
                <>
                  <GoogleAuthButton
                    mode="login"
                    redirectTo={redirectParam || '/dashboard'}
                    label="Continue with Google"
                  />
                  <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card text-xs">
                    or continue with email
                  </FieldSeparator>
                </>
              )}

              {!googleEnabled && (
                <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card text-xs">
                  continue with email
                </FieldSeparator>
              )}

              {/* Error banner */}
              {error && (
                <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-xs text-destructive border border-destructive/20">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Email */}
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@business.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </Field>

              {/* Password */}
              <Field>
                <div className="flex items-center justify-between">
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-muted-foreground hover:text-indigo-600 underline-offset-4 hover:underline"
                  >
                    Forgot your password?
                  </Link>
                </div>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </Field>

              {/* Submit */}
              <Field>
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Sign In
                </Button>

                <FieldDescription className="text-center text-xs mt-2">
                  Don&apos;t have an account?{' '}
                  <Link href="/signup" className="font-semibold text-indigo-600 hover:underline">
                    Sign up
                  </Link>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>

      <FieldDescription className="px-6 text-center text-xs text-muted-foreground">
        By clicking sign in, you agree to our{' '}
        <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">
          Terms of Service
        </Link>{' '}
        and{' '}
        <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">
          Privacy Policy
        </Link>
        .
      </FieldDescription>
    </div>
  )
}
