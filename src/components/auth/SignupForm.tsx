'use client'

import React, { useState } from 'react'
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
import { Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'
import { GoogleAuthButton } from '@/components/auth/GoogleAuthButton'
import { getGoogleErrorMessage } from '@/lib/google-auth'

export interface SignupFormProps extends React.ComponentProps<'div'> {
  googleEnabled?: boolean
}

export function SignupForm({ className, googleEnabled = false, ...props }: SignupFormProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectParam = searchParams.get('redirect')
  const googleErrorParam = searchParams.get('googleError')

  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(() => getGoogleErrorMessage(googleErrorParam))
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      setLoading(false)
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: displayName,
          displayName,
          email,
          password,
          role: 'vendor',
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(
          data?.errors?.[0]?.message || 'Registration failed. Please try a different email.',
        )
      }

      setSuccess(true)
      setTimeout(() => {
        router.push('/login?registered=true')
      }, 1500)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Registration failed. Please try again.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={cn('flex flex-col gap-6', className)} {...props}>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl font-bold tracking-tight">Create your account</CardTitle>
          <CardDescription>
            Join ReviewNest to create and manage branded review pages
          </CardDescription>
        </CardHeader>

        <CardContent>
          {success ? (
            <div className="flex flex-col items-center justify-center p-6 text-center space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h3 className="text-base font-semibold text-foreground">
                Account created successfully!
              </h3>
              <p className="text-xs text-muted-foreground">
                Redirecting you to sign in with your credentials...
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <FieldGroup>
                {googleEnabled && (
                  <>
                    <GoogleAuthButton
                      mode="signup"
                      redirectTo={redirectParam || '/dashboard'}
                      label="Sign up with Google"
                    />
                    <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card text-xs">
                      or register with email
                    </FieldSeparator>
                  </>
                )}

                {!googleEnabled && (
                  <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card text-xs">
                    Register with email
                  </FieldSeparator>
                )}

                {/* Error Banner */}
                {error && (
                  <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-xs text-destructive border border-destructive/20">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Full Name */}
                <Field>
                  <FieldLabel htmlFor="displayName">Your Name</FieldLabel>
                  <Input
                    id="displayName"
                    type="text"
                    placeholder="Jane Doe"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    autoComplete="name"
                  />
                </Field>

                {/* Email */}
                <Field>
                  <FieldLabel htmlFor="email">Work Email</FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    placeholder="jane@company.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                  />
                </Field>

                {/* Password */}
                <Field>
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                  <Input
                    id="password"
                    type="password"
                    placeholder="At least 6 characters"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                </Field>

                {/* Confirm Password */}
                <Field>
                  <FieldLabel htmlFor="confirmPassword">Confirm Password</FieldLabel>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Repeat password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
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
                    Create Account
                  </Button>

                  <FieldDescription className="text-center text-xs mt-2">
                    Already have an account?{' '}
                    <Link href="/login" className="font-semibold text-indigo-600 hover:underline">
                      Log in
                    </Link>
                  </FieldDescription>
                </Field>
              </FieldGroup>
            </form>
          )}
        </CardContent>
      </Card>

      <FieldDescription className="px-6 text-center text-xs text-muted-foreground">
        By creating an account, you agree to our{' '}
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
